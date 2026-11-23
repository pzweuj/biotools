import { analyzeSequenceStats } from "@/lib/bio/sequence-stats"

self.addEventListener("message", (event: MessageEvent<string>) => {
  self.postMessage(analyzeSequenceStats(event.data))
})
