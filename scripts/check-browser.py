"""Run against a local production build with an isolated Chromium profile."""
import json
import os
from pathlib import Path
import shutil
import socket
import subprocess
import tempfile
import time
from urllib.request import urlopen

from websocket import create_connection


def wait_for(check, message, timeout=12):
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        if check():
            return
        time.sleep(0.05)
    raise AssertionError(message)


class Browser:
    def __init__(self, profile, host):
        self.host = host
        self.seq = 0
        port_file = Path(profile) / "DevToolsActivePort"
        wait_for(port_file.exists, "Chromium failed to start")
        port = port_file.read_text().splitlines()[0]
        with urlopen(f"http://127.0.0.1:{port}/json/list") as response:
            target = next(t for t in json.load(response) if t["type"] == "page")
        self.ws = create_connection(target["webSocketDebuggerUrl"], suppress_origin=True, timeout=20)
        self.command("Network.enable")
        self.command("Network.setBlockedURLs", urls=["https://*", "*/api/*", "*/_vercel/*"])
        self.command("Page.enable")

    def command(self, method, **params):
        self.seq += 1
        self.ws.send(json.dumps(dict(id=self.seq, method=method, params=params)))
        while True:
            response = json.loads(self.ws.recv())
            if response.get("id") == self.seq:
                assert "error" not in response, response
                return response["result"]

    def evaluate(self, expression):
        data = self.command("Runtime.evaluate", expression=expression, returnByValue=True, awaitPromise=True)
        assert "exceptionDetails" not in data, str(data)[:500]
        return data["result"].get("value")

    def until(self, expression):
        wait_for(lambda: self.evaluate("Promise.resolve(" + expression + ").then(Boolean)"), expression)

    def viewport(self, width):
        self.command("Emulation.setDeviceMetricsOverride", width=width, height=800,
                     deviceScaleFactor=1, mobile=width < 768)

    def visit(self, route):
        self.command("Page.navigate", url=self.host + route)
        ready = ".tool-page" if "/tools/" in route else "main h1"
        self.until(f'location.pathname === "{route}" && document.readyState === "complete"'
                   f' && document.querySelector("{ready}")')
        self.evaluate("document.fonts.ready.then(() => true)")

    def click(self, selector):
        self.evaluate("document.querySelector(" + json.dumps(selector) + ").click()")

    def key(self, name, code, modifiers=0):
        for event in ["rawKeyDown", "keyUp"]:
            self.command("Input.dispatchKeyEvent", type=event, key=name,
                         windowsVirtualKeyCode=code, modifiers=modifiers)


def interactions(page):
    js, until, click = page.evaluate, page.until, page.click
    page.viewport(320)
    page.visit("/")
    until("navigator.serviceWorker.controller")
    assert js("performance.getEntriesByType('resource').filter(r=>r.name.includes('.woff2')).reduce((s,r)=>s+r.encodedBodySize,0)") <= 200 * 1024
    menu = 'button[aria-controls="mobile-tools"]'
    js("document.querySelector('button[aria-controls=mobile-tools]').focus()")
    click(menu)
    until("document.querySelector('dialog[open]')")
    assert js("document.querySelector('dialog button').getBoundingClientRect().right <= innerWidth")
    page.key("Escape", 27)
    until("!document.querySelector('dialog[open]')")
    until("document.activeElement.getAttribute('aria-controls')==='mobile-tools'")
    click(menu)
    until("document.querySelector('dialog[open] input')")
    click('dialog a[href="/tools/sequence-stats"]')
    until("document.querySelector('#sequences') && !document.querySelector('dialog[open]')")
    until("localStorage.getItem('biotools:recent-tools')?.includes('sequence-stats')")
    js("localStorage.setItem('biotools:favorites',JSON.stringify(['base-complement']))")
    for width, tool in [(320, "sequence-stats"), (2552, "base-complement")]:
        page.viewport(width)
        page.key("k", 75, 2)
        until("document.activeElement.hasAttribute('cmdk-input')")
        assert js("getComputedStyle(document.activeElement).outlineStyle === 'none'")
        assert js("getComputedStyle(document.activeElement.closest('.tool-search')).outlineStyle === 'solid'")
        results = js("document.querySelector('[cmdk-list]').getBoundingClientRect().toJSON()")
        assert 0 < results["left"] < results["right"] < width and results["bottom"] <= 800
        if width == 2552:
            assert results["width"] >= 768
        page.command("Input.insertText", text=tool)
        until("document.querySelectorAll('[cmdk-item]').length===1")
        assert js("document.querySelector('[cmdk-item]').getAttribute('data-value')") == tool
        page.key("Escape", 27)
        until("!document.querySelector('[cmdk-input]')")
    page.viewport(320)

    # Navigate immediately after a native edit, before the 200 ms debounce expires.
    js("document.querySelector('#sequences').focus()")
    page.command("Input.insertText", text="temporary draft")
    click('header a[href="/"]')
    until("location.pathname==='/' && !document.querySelector('#sequences')")
    until("sessionStorage.getItem('biotools:tool:sequence-stats:input')===JSON.stringify('temporary draft')")
    click('main a[href="/tools/sequence-stats"]')
    until("document.querySelector('#sequences')?.value==='temporary draft'")
    click(".tool-page-content > div:nth-child(2) button:last-child")
    until("!sessionStorage.getItem('biotools:tool:sequence-stats:input')")
    js("document.querySelector('#sequences').focus()")
    page.command("Input.insertText", text="\n".join(["ACGT"] * 51))
    click(".tool-page-content > div:nth-child(2) button:first-child")
    until("document.querySelectorAll('main tbody tr').length===50")
    click("main nav button:last-child")
    until("document.querySelectorAll('main tbody tr').length===1")
    click('header button[aria-pressed=false]')
    until("document.documentElement.lang==='en'")
    assert js("document.querySelectorAll('main tbody tr').length") == 1
    click('header button[aria-pressed=false]')
    until("document.documentElement.lang==='zh-CN'")
    page.viewport(1024)
    until("document.querySelector('#desktop-tools').offsetWidth>0")
    click('button[aria-controls="desktop-tools"]')
    until("document.querySelector('#desktop-tools').inert")
    assert js("document.querySelector('#desktop-tools input').focus(); !document.activeElement.closest('#desktop-tools')")
    click('button[aria-controls="desktop-tools"]')
    until("!document.querySelector('#desktop-tools').inert")
    print("Navigation, focus, search, drafts, worker pagination and language switch passed", flush=True)
    # Intercept the in-memory Blob without creating a file or touching the system clipboard.
    js("""window.URL.createObjectURL = blob => {
      blob.text().then(value => { window.exportCount = JSON.parse(value).length })
      return 'blob:test'
    }
    HTMLAnchorElement.prototype.click = function () { if (!this.download) throw Error('unexpected link') }
    const trigger = document.querySelector('main [aria-haspopup=menu]')
    trigger.focus()""")
    page.key("Enter", 13)
    until("document.querySelector('[role=menuitem]')")
    js("Array.from(document.querySelectorAll('[role=menuitem]')).find(el=>el.textContent.includes('JSON')).click()")
    until("window.exportCount===51")
    js("Object.defineProperty(navigator,'clipboard',{value:{writeText:async()=>{throw Error('denied')}}});document.querySelector('main [aria-haspopup=menu]').focus()")
    page.key("Enter", 13)
    until("document.querySelector('[role=menuitem]')")
    js("Array.from(document.querySelectorAll('[role=menuitem]')).at(-1).click()")
    until("document.querySelector('main').innerText.includes('复制失败')")
    page.visit("/tools/index-checker")
    js("document.querySelector('#index-input').focus()")
    page.command("Input.insertText", text="example\tACGT")
    until("document.querySelector('.tool-page-content > div:nth-child(3) button:first-child')?.disabled===false")
    click(".tool-page-content > div:nth-child(3) button:first-child")
    until("document.querySelector('main [role=tablist],main [role=alert]')")
    assert js("!!document.querySelector('main [role=tablist]')"), js("document.querySelector('main').innerText.slice(-200)")
    page.visit("/tools/sequence-stats")
    js("Object.defineProperty(window,'sessionStorage',{get(){throw new Error('unavailable')}});true")
    click(".tool-page-content > div:nth-child(2) button:last-child")
    js("document.querySelector('#sequences').focus()")
    page.command("Input.insertText", text="memory only")
    time.sleep(0.25)
    assert js("document.querySelector('#sequences').value") == "memory only"
    print("All 51 results exported, denied clipboard, index worker and in-memory fallback passed", flush=True)


def layouts(page):
    issues = []
    files = sorted(Path(".next/server/app/tools").glob("*.html"))
    assert len(files) == 37
    widths = [320, 375, 390, 768, 1024, 1440]
    for prefix in ["", "/en"]:
        for path in [""] + ["/tools/" + f.stem for f in files]:
            route = (prefix + path) or "/"
            page.viewport(320)
            page.visit(route)
            problems = page.evaluate("""(() => {
              const main = document.querySelector('main')
              const fields = main.querySelectorAll('input:not([type=hidden]),select:not([aria-hidden=true]),textarea,[role=combobox]')
              const missing = [...fields].filter(e => e.offsetWidth > 4 && !e.labels?.length && !e.getAttribute('aria-labelledby') && !e.getAttribute('aria-label'))
              return [missing.length, main.innerText.match(/(?:tools|common)\\.[\\w.-]+/g), document.querySelectorAll('h1').length !== 1]
            })()""")
            if any(problems):
                issues.append((route, "content", problems))
            for width in widths:
                page.viewport(width)
                excess = page.evaluate("""new Promise(resolve => requestAnimationFrame(() => {
                  const m = document.querySelector('main')
                  resolve(Math.max(document.documentElement.scrollWidth - innerWidth, m.scrollWidth - m.clientWidth))
                }))""")
                if excess > 0:
                    issues.append((route, width, excess))
        print(prefix or "/zh", "layout scan finished", flush=True)
    assert not issues, issues
    print("All 76 pages passed at 6 widths", flush=True)


def offline(page):
    page.visit("/")
    page.visit("/tools/sequence-stats")
    page.until("caches.match('/tools/sequence-stats').then(Boolean)")
    time.sleep(0.6)
    page.command("Network.emulateNetworkConditions", offline=True, latency=0,
                 downloadThroughput=0, uploadThroughput=0)
    page.evaluate("document.body.dataset.old = 1")
    page.command("Page.reload")
    page.until("document.body && !document.body.dataset.old")
    page.until("document.readyState==='complete' && document.querySelector('#sequences')")
    assert page.evaluate("caches.keys().then(async keys => (await Promise.all(keys.filter(k=>k.startsWith('biotools-v')).map(async k=>(await caches.open(k)).keys()))).flat().every(r=>!new URL(r.url).search&&!r.url.includes('/api/')))")
    page.click(".tool-page-content > div:nth-child(2) button:last-child")
    page.evaluate("document.querySelector('#sequences').focus()")
    page.command("Input.insertText", text="ACGT")
    page.until("!document.querySelector('.tool-page-content > div:nth-child(2) button').disabled")
    page.click(".tool-page-content > div:nth-child(2) button:first-child")
    page.until("document.querySelectorAll('main tbody tr').length===1")
    print("Offline reload, worker and cache boundary passed", flush=True)


def run():
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = str(sock.getsockname()[1])
    host = "http://127.0.0.1:" + port
    exe = (os.environ.get("BROWSER_BIN") or shutil.which("google-chrome") or shutil.which("chromium")
           or r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe")

    def ready():
        try:
            with urlopen(host, timeout=2) as response:
                return response.status == 200
        except OSError:
            return False

    with tempfile.TemporaryDirectory(prefix="biotools-ui-", ignore_cleanup_errors=True) as profile:
        server = subprocess.Popen(["node", "node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", port],
                                  env={**os.environ, "NEXT_TELEMETRY_DISABLED": "1"}, stdout=subprocess.DEVNULL)
        browser = None
        try:
            wait_for(ready, "Local server did not start")
            browser = subprocess.Popen([exe, "--headless=new", "--no-first-run", "--disable-gpu",
                                        "--disable-extensions", "--disable-background-networking",
                                        "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1",
                                        "--remote-debugging-port=0", "--user-data-dir=" + profile, "about:blank"],
                                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            page = Browser(profile, host)
            interactions(page)
            layouts(page)
            offline(page)
        finally:
            for process in [browser, server]:
                if process and process.poll() is None:
                    process.terminate()
                    process.wait(timeout=10)


if __name__ == "__main__":
    run()
