"use client"

import { useCallback, useEffect, useRef, useState } from "react"

/** One active job per tool. Discard messages from superseded or unmounted jobs. */
export function useWorkerTask<Input, Output>(create: () => Worker) {
  const active = useRef<Worker | null>(null)
  const [busy, setBusy] = useState(false)
  const dispose = useCallback(() => {
    active.current?.terminate()
    active.current = null
  }, [])

  useEffect(() => dispose, [dispose])

  function cancel() {
    dispose()
    setBusy(false)
  }

  function run(input: Input, complete: (result: Output) => void, failed: () => void) {
    dispose()
    setBusy(true)
    try {
      const worker = create()
      active.current = worker
      worker.onmessage = (event: MessageEvent<Output>) => {
        if (active.current !== worker) return
        cancel()
        complete(event.data)
      }
      worker.onerror = worker.onmessageerror = () => {
        if (active.current !== worker) return
        cancel()
        failed()
      }
      worker.postMessage(input)
    } catch {
      cancel()
      failed()
    }
  }

  return { busy, run, cancel }
}
