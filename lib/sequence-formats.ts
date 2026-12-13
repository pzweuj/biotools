export type SequenceRecord = {
  id: string
  description?: string
  sequence: string
  length: number
  format: 'fasta' | 'genbank' | 'embl'
}

// 解析FASTA格式
const parseFASTA = (text: string): SequenceRecord[] => {
  const records: SequenceRecord[] = []
  const lines = text.trim().split('\n')
  let currentRecord: Partial<SequenceRecord> | null = null

  for (const line of lines) {
    if (line.startsWith('>')) {
      if (currentRecord) {
        records.push({
          ...currentRecord,
          sequence: currentRecord.sequence || '',
          length: (currentRecord.sequence || '').length,
          format: 'fasta'
        } as SequenceRecord)
      }
      const header = line.substring(1).trim()
      const spaceIndex = header.indexOf(' ')
      currentRecord = {
        id: spaceIndex > 0 ? header.substring(0, spaceIndex) : header,
        description: spaceIndex > 0 ? header.substring(spaceIndex + 1) : undefined,
        sequence: ''
      }
    } else if (currentRecord && line.trim()) {
      currentRecord.sequence += line.trim().toUpperCase()
    }
  }

  if (currentRecord) {
    records.push({
      ...currentRecord,
      sequence: currentRecord.sequence || '',
      length: (currentRecord.sequence || '').length,
      format: 'fasta'
    } as SequenceRecord)
  }

  return records
}

// 简化的GenBank解析
const parseGenBank = (text: string): SequenceRecord[] => {
  const records: SequenceRecord[] = []
  const entries = text.split('//').filter(entry => entry.trim())

  for (const entry of entries) {
    const lines = entry.trim().split('\n')
    let id = ''
    let description = ''
    let sequence = ''
    let inOrigin = false

    for (const line of lines) {
      if (line.startsWith('LOCUS')) {
        id = line.split(/\s+/)[1] || 'unknown'
      } else if (line.startsWith('DEFINITION')) {
        description = line.substring(10).trim()
      } else if (line.startsWith('ORIGIN')) {
        inOrigin = true
      } else if (inOrigin && line.trim() && !line.startsWith('//')) {
        const seqLine = line.replace(/^\s*\d+\s*/, '').replace(/\s/g, '').toUpperCase()
        sequence += seqLine
      }
    }

    if (id && sequence) {
      records.push({
        id,
        description: description || undefined,
        sequence,
        length: sequence.length,
        format: 'genbank'
      })
    }
  }

  return records
}

// 简化的EMBL解析
const parseEMBL = (text: string): SequenceRecord[] => {
  const records: SequenceRecord[] = []
  const entries = text.split('//').filter(entry => entry.trim())

  for (const entry of entries) {
    const lines = entry.trim().split('\n')
    let id = ''
    let description = ''
    let sequence = ''
    let inSequence = false

    for (const line of lines) {
      if (line.startsWith('ID')) {
        id = line.split(/\s+/)[1] || 'unknown'
      } else if (line.startsWith('DE')) {
        description += line.substring(2).trim() + ' '
      } else if (line.startsWith('SQ')) {
        inSequence = true
      } else if (inSequence && line.trim() && !line.startsWith('//')) {
        const seqLine = line.replace(/^\s*/, '').replace(/\s/g, '').replace(/\d/g, '').toUpperCase()
        sequence += seqLine
      }
    }

    if (id && sequence) {
      records.push({
        id,
        description: description.trim() || undefined,
        sequence,
        length: sequence.length,
        format: 'embl'
      })
    }
  }

  return records
}

// 自动检测格式并解析
export const parseSequences = (text: string): SequenceRecord[] => {
  if (!text.trim()) return []

  // 检测FASTA格式
  if (text.includes('>')) {
    return parseFASTA(text)
  }
  // 检测GenBank格式
  else if (text.includes('LOCUS') && text.includes('ORIGIN')) {
    return parseGenBank(text)
  }
  // 检测EMBL格式
  else if (text.includes('ID   ') && text.includes('SQ   ')) {
    return parseEMBL(text)
  }
  // 默认作为纯序列处理
  else {
    const cleanSeq = text.replace(/[^A-Za-z]/g, '').toUpperCase()
    if (cleanSeq) {
      return [{
        id: 'sequence_1',
        sequence: cleanSeq,
        length: cleanSeq.length,
        format: 'fasta'
      }]
    }
  }

  return []
}

// 格式化输出
export const formatSequences = (records: SequenceRecord[], format: string): string => {
  switch (format) {
    case 'fasta':
      return records.map(record => {
        const header = record.description ? `${record.id} ${record.description}` : record.id
        return `>${header}\n${record.sequence}`
      }).join('\n\n')

    case 'genbank':
      return records.map(record => {
        const lines = [`LOCUS       ${record.id}                     ${record.length} bp    DNA     linear   UNK 01-JAN-1980`]
        if (record.description) {
          lines.push(`DEFINITION  ${record.description}`)
        }
        lines.push('ACCESSION   .')
        lines.push('VERSION     .')
        lines.push('KEYWORDS    .')
        lines.push('SOURCE      .')
        lines.push('  ORGANISM  .')
        lines.push('FEATURES             Location/Qualifiers')
        lines.push('ORIGIN      ')

        // 格式化序列，每行60个字符，每10个字符一组
        const seq = record.sequence
        for (let i = 0; i < seq.length; i += 60) {
          const chunk = seq.substring(i, i + 60)
          const formatted = chunk.match(/.{1,10}/g)?.join(' ') || chunk
          lines.push(`${String(i + 1).padStart(9)} ${formatted}`)
        }
        lines.push('//')
        return lines.join('\n')
      }).join('\n\n')

    case 'embl':
      return records.map(record => {
        const lines = [`ID   ${record.id}; SV 1; linear; genomic DNA; STD; UNK; ${record.length} BP.`]
        lines.push('XX')
        lines.push('AC   .')
        lines.push('XX')
        lines.push('DT   01-JAN-1980 (Rel. 1, Created)')
        lines.push('XX')
        if (record.description) {
          lines.push(`DE   ${record.description}`)
          lines.push('XX')
        }
        lines.push('KW   .')
        lines.push('XX')
        lines.push('OS   .')
        lines.push('OC   .')
        lines.push('XX')
        lines.push('FH   Key             Location/Qualifiers')
        lines.push('FH')
        lines.push(`SQ   Sequence ${record.length} BP; A; C; G; T; other;`)

        // 格式化序列
        const seq = record.sequence
        for (let i = 0; i < seq.length; i += 60) {
          const chunk = seq.substring(i, i + 60)
          const formatted = chunk.match(/.{1,10}/g)?.join(' ') || chunk
          lines.push(`     ${formatted}${' '.repeat(Math.max(0, 66 - formatted.length))}${i + chunk.length}`)
        }
        lines.push('//')
        return lines.join('\n')
      }).join('\n\n')

    default:
      return ''
  }
}
