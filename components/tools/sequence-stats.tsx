"use client"
import { ToolPage, ToolPageHeader, ToolPageTitle, ToolPageDescription, ToolPageContent } from "@/components/tool-page"

import { useEffect, useMemo, useRef, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useI18n } from "@/lib/i18n"
import { useToolStorage } from "@/hooks/use-tool-storage"
import { TryExample } from "@/components/try-example"
import { ResultActions } from "@/components/result-actions"
import { sequenceStatsTableRows, type SequenceResult, type analyzeSequenceStats } from "@/lib/bio/sequence-stats"

export function SequenceStats() {
  const { t } = useI18n()
  const [sequences, setSequences] = useToolStorage("sequence-stats:input", "")
  const [results, setResults] = useState<SequenceResult[]>([])
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [inputError, setInputError] = useState<string | null>(null)

  const activeWorker = useRef<Worker | null>(null)
  const tableRows = useMemo(() => sequenceStatsTableRows(results), [results])

  useEffect(() => () => activeWorker.current?.terminate(), [])

  const cancelAnalysis = () => {
    activeWorker.current?.terminate()
    activeWorker.current = null
    setIsAnalyzing(false)
  }

  const analyzeSequences = () => {
    if (!sequences.trim()) return
    cancelAnalysis()
    setInputError(null)
    setIsAnalyzing(true)

    try {
      const worker = new Worker(new URL("./sequence-stats.worker.ts", import.meta.url), { type: "module" })
      activeWorker.current = worker
      worker.onmessage = (event: MessageEvent<ReturnType<typeof analyzeSequenceStats>>) => {
        if (activeWorker.current !== worker) return
        setResults(event.data.results)
        setInputError(event.data.inputError)
        cancelAnalysis()
      }
      worker.onerror = () => {
        if (activeWorker.current !== worker) return
        setInputError(t("tools.sequence-stats.analysisFailed"))
        cancelAnalysis()
      }
      worker.postMessage(sequences)
    } catch {
      setInputError(t("tools.sequence-stats.analysisFailed"))
      cancelAnalysis()
    }
  }

  const changeInput = (value: string) => {
    cancelAnalysis()
    setSequences(value)
    setResults([])
    setInputError(null)
  }

  return (
    <ToolPage>
      <ToolPageHeader>
        <ToolPageTitle>
          {t("tools.sequence-stats.name")}
        </ToolPageTitle>
        <ToolPageDescription>
          {t("tools.sequence-stats.description")}
        </ToolPageDescription>
      </ToolPageHeader>
      <ToolPageContent>
        <div className="space-y-2">
          <Label htmlFor="sequences" className="">
            {t("tools.sequence-stats.sequenceLabel")}
          </Label>
          <Textarea
            id="sequences"
            placeholder={t("tools.sequence-stats.sequencePlaceholder")}
            value={sequences}
            onChange={(event) => changeInput(event.target.value)}
            className="terminal-input min-h-[120px] font-mono"
            rows={6}
          />
          <div className="text-xs text-muted-foreground font-mono">
            {t("tools.sequence-stats.formatHint")}
          </div>
          {inputError && <Alert variant="destructive"><AlertDescription>{inputError}</AlertDescription></Alert>}
        </div>

        <div className="flex gap-2">
          <Button
            onClick={analyzeSequences}
            className="flex-1 "
            disabled={isAnalyzing || !sequences.trim()}
          >
            {isAnalyzing ? t("common.loading") : t("tools.sequence-stats.analyze")}
          </Button>
          <TryExample
            example={{ sequences: `>seq1 test\nATCGTACGTTAGCATCGATCGATCGATCGATCGTAGCTAGCTAGCATCG\n>seq2 control\nTAGCTAGCTAGCTAGCTGCTAGCTAGCTAGCTAGCTGCTGCTGCTAGC\n>seq3\nCGTACGATCGTAGCTAGCTACGTACGATCGTAGCTAGCTA` }}
            onApply={(data) => changeInput(String(data.sequences ?? ""))}
          />
          <Button
            onClick={() => changeInput("")}
            variant="outline"
            className=""
            disabled={!sequences.trim() && results.length === 0}
          >
            {t("common.clear")}
          </Button>
        </div>

        {results.length > 0 && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <div className="text-sm font-mono text-muted-foreground">
                {t("tools.sequence-stats.results")} ({results.length} {t("tools.sequence-stats.sequences")})
              </div>
            </div>

            <Tabs defaultValue="overview" className="w-full">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="overview" className="text-xs">
                  {t("tools.sequence-stats.overview")}
                </TabsTrigger>
                <TabsTrigger value="composition" className="text-xs">
                  {t("tools.sequence-stats.composition")}
                </TabsTrigger>
                <TabsTrigger value="repeats" className="text-xs">
                  {t("tools.sequence-stats.repeats")}
                </TabsTrigger>
                <TabsTrigger value="dinucleotide" className="text-xs">
                  {t("tools.sequence-stats.dinucleotide")}
                </TabsTrigger>
              </TabsList>

              <TabsContent value="overview" className="space-y-3">
                <div className="border rounded-lg overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="font-mono font-bold">{t("tools.sequence-stats.sequenceName")}</TableHead>
                        <TableHead className="font-mono font-bold text-center w-20">{t("tools.sequence-stats.length")}</TableHead>
                        <TableHead className="font-mono font-bold text-center w-24">{t("tools.sequence-stats.gcContent")}</TableHead>
                        <TableHead className="font-mono font-bold text-center w-24">{t("tools.sequence-stats.atContent")}</TableHead>
                        <TableHead className="font-mono font-bold text-center w-24">{t("tools.sequence-stats.complexity")}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {results.map((result) => (
                        <TableRow key={result.id} className="hover:bg-muted/50 transition-colors">
                          <TableCell className="font-mono">
                            <div className="font-medium">{result.name}</div>
                            <div className="text-xs text-muted-foreground break-all">
                              {result.cleanSequence.length > 50 
                                ? `${result.cleanSequence.substring(0, 50)}...` 
                                : result.cleanSequence}
                            </div>
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge variant="outline" className="font-mono">
                              {result.length.toLocaleString()}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge 
                              variant="outline" 
                              className={`font-mono ${
                                result.gcContent >= 40 && result.gcContent <= 60 
                                  ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200" 
                                  : ""
                              }`}
                            >
                              {result.gcContent}%
                            </Badge>
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge variant="outline" className="font-mono">
                              {result.atContent}%
                            </Badge>
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge 
                              variant="outline" 
                              className={`font-mono ${
                                result.complexity >= 70 
                                  ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200" 
                                  : result.complexity >= 40
                                  ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                                  : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                              }`}
                            >
                              {result.complexity}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                <p className="text-xs text-muted-foreground font-mono">
                  {t("tools.sequence-stats.denominatorNote", "GC% and AT% use total sequence length as the denominator; unknown/IUPAC bases are reported separately and excluded from Shannon entropy.")}
                </p>
              </TabsContent>

              <TabsContent value="composition" className="space-y-4">
                {results.map((result) => (
                  <Card key={result.id} className="border">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm ">{result.name}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {(['A', 'T', 'G', 'C'] as const).map((base) => (
                          <div key={base} className="space-y-2">
                            <div className="flex justify-between items-center">
                              <span className="font-mono font-bold text-lg">{base}</span>
                              <span className="font-mono text-sm">
                                {result.baseStats[base]} ({result.basePercentages[base]}%)
                              </span>
                            </div>
                            <Progress 
                              value={result.basePercentages[base]} 
                              className="h-2"
                            />
                          </div>
                        ))}
                      </div>
                      {(result.baseStats.N > 0 || result.baseStats.other > 0) && (
                        <div className="pt-2 border-t">
                          <div className="text-xs text-muted-foreground font-mono space-y-1">
                            {result.baseStats.N > 0 && (
                              <div>N: {result.baseStats.N} ({result.basePercentages.N}%)</div>
                            )}
                            {result.baseStats.other > 0 && (
                              <div>{t("tools.sequence-stats.other")}: {result.baseStats.other} ({result.basePercentages.other}%)</div>
                            )}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </TabsContent>

              <TabsContent value="repeats" className="space-y-4">
                {results.map((result) => (
                  <Card key={result.id} className="border">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm ">{result.name}</CardTitle>
                      <CardDescription className="text-xs ">
                        {t("tools.sequence-stats.repeatsFound")}: {result.repeats.length}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      {result.repeats.length > 0 ? (
                        <div className="space-y-2">
                          {result.repeats.map((repeat, index) => (
                            <div key={index} className="flex items-center justify-between p-2 bg-muted/30 rounded">
                              <div className="font-mono">
                                <span className="font-bold">{repeat.sequence}</span>
                                <span className="text-xs text-muted-foreground ml-2">
                                  ({repeat.length}bp)
                                </span>
                              </div>
                              <div className="text-right">
                                <Badge variant="secondary" className="font-mono">
                                  {repeat.count}x
                                </Badge>
                                <div className="text-xs text-muted-foreground mt-1">
                                  {t("tools.sequence-stats.positions")}: {repeat.positions.slice(0, 5).join(', ')}
                                  {repeat.positions.length > 5 && '...'}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center text-muted-foreground font-mono text-sm py-4">
                          {t("tools.sequence-stats.noRepeats")}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </TabsContent>

              <TabsContent value="dinucleotide" className="space-y-4">
                {results.map((result) => (
                  <Card key={result.id} className="border">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm ">{result.name}</CardTitle>
                      <CardDescription className="text-xs ">
                        {t("tools.sequence-stats.dinucleotideFreq")}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-4 gap-2 text-xs">
                        {Object.entries(result.dinucleotideFreq)
                          .sort(([,a], [,b]) => b - a)
                          .map(([dinuc, count]) => (
                          <div key={dinuc} className="flex justify-between items-center p-1 bg-muted/20 rounded font-mono">
                            <span className="font-bold">{dinuc}</span>
                            <span>{count}</span>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </TabsContent>
            </Tabs>

            <ResultActions
              rows={results}
              tableRows={tableRows}
              fasta={results.map((r: SequenceResult) => ({ id: r.name || `seq_${r.id}`, sequence: r.cleanSequence }))}
              filename="sequence-stats-results"
            />
          </div>
        )}
      </ToolPageContent>
    </ToolPage>
  )
}
