"use client"
import { useClipboard } from "@/hooks/use-clipboard"
import { CopyNotice } from "@/components/tool-actions"
import { ToolPage, ToolPageContent } from "@/components/tool-page"

import { useDeferredValue, useMemo, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { RefreshCw, FileText, Filter, Copy } from "lucide-react"
import { useI18n } from "@/lib/i18n"

import { parseSequences, formatSequences } from "@/lib/sequence-formats"

export function SequenceFormatConverter() {
  const { t } = useI18n()
  const [inputText, setInputText] = useState("")
  const deferredText = useDeferredValue(inputText)
  const parsedRecords = useMemo(() => parseSequences(deferredText), [deferredText])
  const [outputFormat, setOutputFormat] = useState<'fasta' | 'genbank' | 'embl'>('fasta')
  const [renamePattern, setRenamePattern] = useState("seq_{n}")
  const [minLength, setMinLength] = useState("")
  const [maxLength, setMaxLength] = useState("")
  const [removeDuplicates, setRemoveDuplicates] = useState(false)
  const [processedText, setProcessedText] = useState("")

  // 处理序列
  const processSequences = () => {
    let records = deferredText === inputText ? parsedRecords : parseSequences(inputText)
    
    if (records.length === 0) {
      setProcessedText('')
      return
    }

    // ID重命名
    if (renamePattern.trim()) {
      records = records.map((record, index) => ({
        ...record,
        id: renamePattern.replace('{n}', String(index + 1)).replace('{id}', record.id)
      }))
    }

    // 长度过滤
    const minLen = parseInt(minLength) || 0
    const maxLen = parseInt(maxLength) || Infinity
    records = records.filter(record => record.length >= minLen && record.length <= maxLen)

    // 去重复
    if (removeDuplicates) {
      const seenSequences = new Set<string>()
      records = records.filter(record => {
        if (seenSequences.has(record.sequence)) {
          return false
        }
        seenSequences.add(record.sequence)
        return true
      })
    }

    const output = formatSequences(records, outputFormat)
    setProcessedText(output)
  }


  const { copy, notice } = useClipboard()
  const copyToClipboard = () => copy(processedText)

  const clearAll = () => {
    setInputText('')
    setProcessedText('')
    setRenamePattern('seq_{n}')
    setMinLength('')
    setMaxLength('')
    setRemoveDuplicates(false)
  }

  return (
    <ToolPage>
      <CopyNotice message={notice} />
      <ToolPageContent>
        {/* 输入区域 */}
        <Card className="border-2 border-dashed border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center">
              <FileText className="w-4 h-4 mr-2" />
              {t("tools.sequence-format-converter.input", "Input Sequences")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <Label htmlFor="input-sequences" className="">
                {t("tools.sequence-format-converter.inputLabel", "Paste sequences (FASTA/GenBank/EMBL format)")}
              </Label>
              <Textarea
                id="input-sequences"
                placeholder={t("tools.sequence-format-converter.inputPlaceholder", ">seq1\nATCGATCGATCG\n>seq2\nGCTAGCTAGCTA")}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                className="terminal-input min-h-[150px] font-mono"
                rows={8}
              />
              <div className="flex justify-between items-center text-xs text-muted-foreground font-mono">
                <span>
                  {parsedRecords.length} {t("tools.sequence-format-converter.sequencesDetected", "sequences detected")}
                </span>
                <Button onClick={clearAll} variant="outline" size="sm" className="">
                  {t("common.clear", "Clear")}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 处理选项 */}
        <Card className="border-2 border-dashed border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center">
              <Filter className="w-4 h-4 mr-2" />
              {t("tools.sequence-format-converter.processing", "Processing Options")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* 输出格式 */}
              <div className="space-y-2">
                <Label className="">{t("tools.sequence-format-converter.outputFormat", "Output Format")}</Label>
                <Select value={outputFormat} onValueChange={(value) => setOutputFormat(value as 'fasta' | 'genbank' | 'embl')}>
                  <SelectTrigger aria-label={t("tools.sequence-format-converter.outputFormat", "Output Format")} className="">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="fasta" className="">FASTA</SelectItem>
                    <SelectItem value="genbank" className="">GenBank</SelectItem>
                    <SelectItem value="embl" className="">EMBL</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* ID重命名模式 */}
              <div className="space-y-2">
                <Label className="">{t("tools.sequence-format-converter.renamePattern", "ID Rename Pattern")}</Label>
                <Input aria-label={t("tools.sequence-format-converter.renamePattern", "ID Rename Pattern")}
                  placeholder="seq_{n} or {id}_new"
                  value={renamePattern}
                  onChange={(e) => setRenamePattern(e.target.value)}
                  className="font-mono"
                />
                <div className="text-xs text-muted-foreground font-mono">
                  {t("tools.sequence-format-converter.patternHint", "{n} = number, {id} = original ID")}
                </div>
              </div>

              {/* 长度过滤 */}
              <div className="space-y-2">
                <Label className="">{t("tools.sequence-format-converter.lengthFilter", "Length Filter")}</Label>
                <div className="flex gap-2">
                  <Input aria-label={t("tools.sequence-format-converter.minLength", "Min")}
                    placeholder={t("tools.sequence-format-converter.minLength", "Min")}
                    value={minLength}
                    onChange={(e) => setMinLength(e.target.value)}
                    className="font-mono"
                    type="number"
                  />
                  <Input aria-label={t("tools.sequence-format-converter.maxLength", "Max")}
                    placeholder={t("tools.sequence-format-converter.maxLength", "Max")}
                    value={maxLength}
                    onChange={(e) => setMaxLength(e.target.value)}
                    className="font-mono"
                    type="number"
                  />
                </div>
              </div>

              {/* 去重选项 */}
              <div className="space-y-2">
                <Label className="">{t("tools.sequence-format-converter.deduplication", "Deduplication")}</Label>
                <div className={`p-3 border rounded-lg transition-all ${
                  removeDuplicates 
                    ? 'border-primary bg-primary/5' 
                    : 'border-border bg-muted/20 hover:bg-muted/30'
                }`}>
                  <label className="flex items-center gap-3 font-mono text-sm cursor-pointer">
                    <Checkbox
                      checked={removeDuplicates}
                      onCheckedChange={(checked) => setRemoveDuplicates(Boolean(checked))}
                      className="h-4 w-4"
                    />
                    <div className="flex-1">
                      <div className={`font-medium ${removeDuplicates ? 'text-primary' : 'text-foreground'}`}>
                        {t("tools.sequence-format-converter.removeDuplicates", "Remove duplicate sequences")}
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">
                        {t("tools.sequence-format-converter.deduplicationHint", "Keep only the first occurrence of identical sequences")}
                      </div>
                    </div>
                    <div className={`text-xs px-2 py-1 rounded font-mono ${
                      removeDuplicates 
                        ? 'bg-primary/10 text-primary' 
                        : 'bg-muted text-muted-foreground'
                    }`}>
                      {removeDuplicates 
                        ? t("tools.sequence-format-converter.enabled", "✓ Enabled") 
                        : t("tools.sequence-format-converter.disabled", "○ Disabled")
                      }
                    </div>
                  </label>
                </div>
              </div>
            </div>

            <Button onClick={processSequences} className="w-full " disabled={parsedRecords.length === 0}>
              <RefreshCw className="w-4 h-4 mr-2" />
              {t("tools.sequence-format-converter.process", "Process Sequences")}
            </Button>
          </CardContent>
        </Card>

        {/* 输出区域 */}
        {processedText && (
          <Card className="border-2 border-dashed border-border/50">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center justify-between">
                <span className="flex items-center">
                  <FileText className="w-4 h-4 mr-2" />
                  {t("tools.sequence-format-converter.output", "Processed Output")}
                </span>
                <Button onClick={copyToClipboard} variant="outline" size="sm" className="">
                  <Copy className="w-4 h-4 mr-1" />
                  {t("common.copy", "Copy")}
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Textarea aria-label={t("tools.sequence-format-converter.output")}
                value={processedText}
                readOnly
                className="terminal-input min-h-[200px] font-mono"
                rows={10}
              />
            </CardContent>
          </Card>
        )}

        <Alert>
          <FileText className="h-4 w-4" />
          <AlertDescription className="text-sm">
            {t("tools.sequence-format-converter.note", "Supports automatic format detection. GenBank and EMBL parsing is simplified for basic conversion needs.")}
          </AlertDescription>
        </Alert>
      </ToolPageContent>
    </ToolPage>
  )
}

export default SequenceFormatConverter
