import { countBases, normalizeSequence, parseFasta, shannonEntropy } from "./sequence"
import { findRepeats, type RepeatInfo } from "./repeats"

const DINUCLEOTIDES = ["AA", "AT", "AG", "AC", "TA", "TT", "TG", "TC", "GA", "GT", "GG", "GC", "CA", "CT", "CG", "CC"]
const BASES = ["A", "T", "G", "C", "N", "other"] as const

interface BaseStats {
  A: number
  T: number
  G: number
  C: number
  N: number
  other: number
}

export interface SequenceResult {
  id: number
  name: string
  originalSequence: string
  cleanSequence: string
  length: number
  gcContent: number
  atContent: number
  baseStats: BaseStats
  basePercentages: BaseStats
  complexity: number
  repeats: RepeatInfo[]
  dinucleotideFreq: { [key: string]: number }
}

const calculateDinucleotideFreq = (sequence: string): { [key: string]: number } => {
  const freq: { [key: string]: number } = {}

  DINUCLEOTIDES.forEach(di => {
    freq[di] = 0
  })

  for (let i = 0; i < sequence.length - 1; i++) {
    const dinuc = sequence.substring(i, i + 2)
    if (Object.hasOwn(freq, dinuc)) {
      freq[dinuc]++
    }
  }

  return freq
}

export function analyzeSequenceStats(sequences: string): { results: SequenceResult[]; inputError: string | null } {
  const records = sequences.includes(">")
    ? parseFasta(sequences).map((record, index) => ({ name: record.id || record.description || `Sequence ${index + 1}`, sequence: record.sequence }))
    : sequences.split('\n').map((line, index) => ({ name: `Sequence ${index + 1}`, sequence: line.trim() })).filter((record) => record.sequence.length > 0)

  const newResults: SequenceResult[] = []
  let invalidMessage: string | null = null

  records.forEach((record, index) => {
    const name = record.name || `Sequence ${index + 1}`
    const diagnostics = normalizeSequence(record.sequence, "iupac-dna")
    if (diagnostics.issues.length > 0) {
      const issue = diagnostics.issues[0]
      invalidMessage = `${name}: invalid character "${issue.character}" at sequence position ${issue.position}`
      return
    }
    const cleanSeq = diagnostics.sequence
    if (cleanSeq.length === 0) return

    const length = cleanSeq.length

    // 计算碱基统计
    const { A, T, G, C, N, U, other } = countBases(cleanSeq)
    const baseStats = { A, T, G, C, N, other: other + U }

    // 计算百分比
    const basePercentages: BaseStats = {
      A: Math.round((baseStats.A / length) * 100 * 10) / 10,
      T: Math.round((baseStats.T / length) * 100 * 10) / 10,
      G: Math.round((baseStats.G / length) * 100 * 10) / 10,
      C: Math.round((baseStats.C / length) * 100 * 10) / 10,
      N: Math.round((baseStats.N / length) * 100 * 10) / 10,
      other: Math.round((baseStats.other / length) * 100 * 10) / 10
    }

    const gcContent = Math.round(((baseStats.G + baseStats.C) / length) * 100 * 10) / 10
    const atContent = Math.round(((baseStats.A + baseStats.T) / length) * 100 * 10) / 10
    const complexity = Math.round((shannonEntropy(cleanSeq) / 2) * 100)
    const repeats = findRepeats(cleanSeq)
    const dinucleotideFreq = calculateDinucleotideFreq(cleanSeq)

    newResults.push({
      id: index + 1,
      name,
      originalSequence: record.sequence,
      cleanSequence: cleanSeq,
      length,
      gcContent,
      atContent,
      baseStats,
      basePercentages,
      complexity,
      repeats,
      dinucleotideFreq
    })
  })

  return { results: newResults, inputError: invalidMessage }
}

export function sequenceStatsTableRows(results: SequenceResult[]): Record<string, unknown>[] {
  return results.map((result) => ({
    id: result.id,
    name: result.name,
    originalSequence: result.originalSequence,
    cleanSequence: result.cleanSequence,
    length: result.length,
    gcContent: result.gcContent,
    atContent: result.atContent,
    complexity: result.complexity,
    ...Object.fromEntries(BASES.map((base) => [base + "_count", result.baseStats[base]])),
    ...Object.fromEntries(BASES.map((base) => [base + "_percent", result.basePercentages[base]])),
    ...Object.fromEntries(DINUCLEOTIDES.map((pair) => [pair + "_count", result.dinucleotideFreq[pair]])),
    repeats: JSON.stringify(result.repeats),
  }))
}
