// 工具组件懒加载器 — 每个工具单独 chunk，按需下载。
// next/dynamic 在 client component 中使用；首屏 bundle 不包含任何工具实现。

import dynamic from "next/dynamic"
import type { ComponentType } from "react"

import type { ToolId } from "./tools.meta"
import { ToolSkeleton } from "@/components/tool-skeleton"

export const TOOL_LOADERS = {
  // sequence-analysis
  "sequence-stats": dynamic(() => import("@/components/tools/sequence-stats").then((m) => m.SequenceStats), { ssr: false, loading: ToolSkeleton }),
  "base-complement": dynamic(() => import("@/components/tools/base-complement").then((m) => m.BaseComplement), { ssr: false, loading: ToolSkeleton }),
  "sequence-finder": dynamic(() => import("@/components/tools/sequence-finder").then((m) => m.SequenceFinder), { ssr: false, loading: ToolSkeleton }),
  "sequence-translation-orf": dynamic(() => import("@/components/tools/sequence-translation-orf").then((m) => m.SequenceTranslationOrf), { ssr: false, loading: ToolSkeleton }),
  "codon-optimizer": dynamic(() => import("@/components/tools/codon-optimizer").then((m) => m.CodonOptimizer), { ssr: false, loading: ToolSkeleton }),
  "gc-skew-analyzer": dynamic(() => import("@/components/tools/gc-skew-analyzer").then((m) => m.GcSkewAnalyzer), { ssr: false, loading: ToolSkeleton }),

  // molecular-biology
  "molecular-weight-calculator": dynamic(() => import("@/components/tools/molecular-weight-calculator").then((m) => m.MolecularWeightCalculator), { ssr: false, loading: ToolSkeleton }),
  "restriction-enzymes": dynamic(() => import("@/components/tools/restriction-enzymes-tool").then((m) => m.RestrictionEnzymesTool), { ssr: false, loading: ToolSkeleton }),
  "protein-analysis": dynamic(() => import("@/components/tools/protein-analysis-tool").then((m) => m.ProteinAnalysisTool), { ssr: false, loading: ToolSkeleton }),
  "aa-converter": dynamic(() => import("@/components/tools/aa-converter").then((m) => m.AaConverter), { ssr: false, loading: ToolSkeleton }),
  "sgrna-designer": dynamic(() => import("@/components/tools/sgrna-designer").then((m) => m.SgRNADesigner), { ssr: false, loading: ToolSkeleton }),

  // primer-design
  "tm-calculator": dynamic(() => import("@/components/tools/tm-calculator").then((m) => m.TmCalculator), { ssr: false, loading: ToolSkeleton }),
  "primer-dimer-detector": dynamic(() => import("@/components/tools/primer-dimer-detector").then((m) => m.PrimerDimerDetector), { ssr: false, loading: ToolSkeleton }),
  "pcr-product-calculator": dynamic(() => import("@/components/tools/pcr-product-calculator").then((m) => m.PCRProductCalculator), { ssr: false, loading: ToolSkeleton }),
  "pcr-master-mix-calculator": dynamic(() => import("@/components/tools/pcr-master-mix-calculator").then((m) => m.PcrMasterMixCalculator), { ssr: false, loading: ToolSkeleton }),
  "primer-coordinate-calculator": dynamic(() => import("@/components/tools/primer-coordinate-calculator").then((m) => m.PrimerCoordinateCalculator), { ssr: false, loading: ToolSkeleton }),

  // data-processing
  "index-checker": dynamic(() => import("@/components/tools/index-checker").then((m) => m.IndexChecker), { ssr: false, loading: ToolSkeleton }),
  "sequence-format-converter": dynamic(() => import("@/components/tools/sequence-format-converter").then((m) => m.SequenceFormatConverter), { ssr: false, loading: ToolSkeleton }),
  "qpcr-data-analyzer": dynamic(() => import("@/components/tools/qpcr-data-analyzer").then((m) => m.QpcrDataAnalyzer), { ssr: false, loading: ToolSkeleton }),
  "qpcr-fluorescence-channel-tool": dynamic(() => import("@/components/tools/qpcr-fluorescence-channel-tool").then((m) => m.QpcrFluorescenceChannelTool), { ssr: false, loading: ToolSkeleton }),
  "gel-electrophoresis-analyzer": dynamic(() => import("@/components/tools/gel-electrophoresis-analyzer").then((m) => m.GelElectrophoresisAnalyzer), { ssr: false, loading: ToolSkeleton }),
  "sequencing-depth-calculator": dynamic(() => import("@/components/tools/sequencing-depth-calculator").then((m) => m.SequencingDepthCalculator), { ssr: false, loading: ToolSkeleton }),
  "tmb-calculator": dynamic(() => import("@/components/tools/tmb-calculator").then((m) => m.TmbCalculator), { ssr: false, loading: ToolSkeleton }),
  "standard-curve-fitting": dynamic(() => import("@/components/tools/standard-curve-fitting").then((m) => m.StandardCurveFitting), { ssr: false, loading: ToolSkeleton }),

  // laboratory-calculations
  "buffer-calculator": dynamic(() => import("@/components/tools/buffer-calculator").then((m) => m.BufferCalculator), { ssr: false, loading: ToolSkeleton }),
  "cell-culture-calculator": dynamic(() => import("@/components/tools/cell-culture-calculator").then((m) => m.CellCultureCalculator), { ssr: false, loading: ToolSkeleton }),
  "protein-purification-calculator": dynamic(() => import("@/components/tools/protein-purification-calculator").then((m) => m.ProteinPurificationCalculator), { ssr: false, loading: ToolSkeleton }),
  "serial-dilution-calculator": dynamic(() => import("@/components/tools/serial-dilution-calculator").then((m) => m.SerialDilutionCalculator), { ssr: false, loading: ToolSkeleton }),

  // reference-tables
  "amino-acid-table": dynamic(() => import("@/components/tools/amino-acid-table").then((m) => m.AminoAcidTable), { ssr: false, loading: ToolSkeleton }),
  "amino-acid-matrix": dynamic(() => import("@/components/tools/amino-acid-matrix").then((m) => m.AminoAcidMatrix), { ssr: false, loading: ToolSkeleton }),

  // external-tools
  "maneloca": dynamic(() => import("@/components/tools/maneloca").then((m) => m.ManeLoca), { ssr: false, loading: ToolSkeleton }),
  "deephpo": dynamic(() => import("@/components/tools/deephpo").then((m) => m.DeepHpo), { ssr: false, loading: ToolSkeleton }),
  "warfarin": dynamic(() => import("@/components/tools/warfarin-calculator").then((m) => m.WarfarinCalculator), { ssr: false, loading: ToolSkeleton }),
  "mutalyzer": dynamic(() => import("@/components/tools/mutalyzer").then((m) => m.Mutalyzer), { ssr: false, loading: ToolSkeleton }),
  "spliceai": dynamic(() => import("@/components/tools/spliceai").then((m) => m.SpliceAI), { ssr: false, loading: ToolSkeleton }),
  "transvar": dynamic(() => import("@/components/tools/transvar").then((m) => m.TransVar), { ssr: false, loading: ToolSkeleton }),
  "fusiondraw": dynamic(() => import("@/components/tools/fusiondraw").then((m) => m.FusionDraw), { ssr: false, loading: ToolSkeleton }),
} satisfies Record<ToolId, ComponentType>
