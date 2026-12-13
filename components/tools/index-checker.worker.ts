import {
  parseIndexInput,
  resolveIndexMode,
  validateIndexEntries,
  type IndexMode,
  type IndexValidationResult,
} from "@/lib/bio/index-validation"

const MAX_INDICES = 200
export type CheckRequest = { input: string; mode: "auto" | IndexMode; maxMismatches: string }
export type CheckResponse = { result: IndexValidationResult } | { error: string }

self.addEventListener("message", (event: MessageEvent<CheckRequest>) => {
  const { input, mode, maxMismatches } = event.data
  try {
    const resolvedMode = mode === "auto" ? resolveIndexMode(input) : mode
    const entries = parseIndexInput(input, resolvedMode)
    if (entries.length > MAX_INDICES) throw new RangeError(`Too many indexes (maximum ${MAX_INDICES})`)
    const parsedMismatches = Number(maxMismatches)
    const mismatchLimit = maxMismatches.trim() === "" ? 1 : parsedMismatches
    const validation = validateIndexEntries(entries, resolvedMode, mismatchLimit)
    self.postMessage({ result: validation })
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : "Invalid index input" })
  }
})
