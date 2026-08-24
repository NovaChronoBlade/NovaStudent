// ─── Huffman Types ──────────────────────────────────────────────────────────
// All shared types for the Huffman tree visualizer.
// Pure data types with no UI dependencies.

/** A unique symbol entry with its frequency and probability */
export interface HuffmanSymbol {
  char: string
  freq: number
  prob: number      // freq / totalLen (exact decimal)
  numerator: number   // for fraction display
  denominator: number // for fraction display
}

/** A node in the Huffman tree (leaf or internal) */
export interface HuffmanNode {
  id: string
  char: string | null  // null for internal nodes
  prob: number
  left: string | null  // child node id
  right: string | null // child node id
}

/**
 * Snapshot of the node list at one merge iteration.
 * nodeList is sorted DESC by prob for display purposes.
 */
export interface MergeStep {
  stepIndex: number
  /** Sorted DESC by prob – this is the list BEFORE this merge */
  nodeList: HuffmanNode[]
  /** The two node IDs that were merged in this step */
  merged: [string, string] | null
  /** ID of the newly created internal node */
  newNodeId: string | null
  description: string
  /** The new node list AFTER merging and re-sorting DESC */
  resultList: HuffmanNode[]
}

/** A row in the final code table */
export interface CodeEntry {
  char: string
  code: string
  length: number
  prob: number
  piLi: number
}

/** Complete result of the Huffman algorithm */
export interface HuffmanResult {
  symbols: HuffmanSymbol[]
  mergeSteps: MergeStep[]
  allNodes: HuffmanNode[]
  rootId: string
  codes: CodeEntry[]
  avgLength: number
  originalBits: number
  compressedBits: number
  compressionPct: number
  totalLen: number
}

// ─── Simulation Steps ───────────────────────────────────────────────────────

export type SimStepType = 'init' | 'merge' | 'done'

export interface SimStep {
  type: SimStepType
  /** Index into mergeSteps array (for 'merge' steps) */
  mergeStepIndex: number
  description: string
  /** Which node IDs are currently highlighted */
  highlightedIds: string[]
  /** Which node IDs are visible in the partial tree at this step */
  visibleNodeIds: string[]
}
