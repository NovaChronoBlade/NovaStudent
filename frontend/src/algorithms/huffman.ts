// ─── Huffman Algorithm ──────────────────────────────────────────────────────
// Pure algorithm logic separated from UI. All functions are deterministic
// and side-effect-free.
//
// Convention: text is normalized to UPPERCASE before processing.
// Reference: 'Ciencias' → 'CIENCIAS' → C=2,I=2,E=1,N=1,A=1,S=1 (total=8)
// Codes: 0=left, 1=right (toggle available in UI)

import type {
  HuffmanSymbol,
  HuffmanNode,
  MergeStep,
  CodeEntry,
  HuffmanResult,
  SimStep,
} from '../huffman/huffmanTypes'

// ─── Helpers ────────────────────────────────────────────────────────────────

function gcd(a: number, b: number): number {
  while (b !== 0) {
    const t = b
    b = a % b
    a = t
  }
  return a
}

/** Sort helper: DESC by prob, then ASC alphabetically (for ties) */
function sortDesc(nodes: HuffmanNode[]): HuffmanNode[] {
  return [...nodes].sort((a, b) => {
    if (Math.abs(b.prob - a.prob) > 1e-12) return b.prob - a.prob
    // For ties: internal nodes (char===null) go after leaves
    const aIsLeaf = a.char !== null ? 0 : 1
    const bIsLeaf = b.char !== null ? 0 : 1
    if (aIsLeaf !== bIsLeaf) return aIsLeaf - bIsLeaf
    if (a.char && b.char) return a.char.localeCompare(b.char)
    return 0
  })
}

/** Sort helper: ASC by prob (for selecting the two smallest) */
function sortAsc(nodes: HuffmanNode[]): HuffmanNode[] {
  return [...nodes].sort((a, b) => {
    if (Math.abs(a.prob - b.prob) > 1e-12) return a.prob - b.prob
    // Stable: prefer leaves first for consistent results
    const aIsLeaf = a.char !== null ? 0 : 1
    const bIsLeaf = b.char !== null ? 0 : 1
    if (aIsLeaf !== bIsLeaf) return aIsLeaf - bIsLeaf
    if (a.char && b.char) return a.char.localeCompare(b.char)
    return 0
  })
}

/** Traverse the tree DFS to assign binary codes */
function assignCodes(
  nodeId: string,
  allNodesMap: Map<string, HuffmanNode>,
  prefix: string,
  result: Map<string, string>,
): void {
  const node = allNodesMap.get(nodeId)
  if (!node) return
  if (node.char !== null) {
    // Leaf node
    result.set(node.char, prefix || '0') // single-node tree gets '0'
    return
  }
  if (node.left) assignCodes(node.left, allNodesMap, prefix + '0', result)
  if (node.right) assignCodes(node.right, allNodesMap, prefix + '1', result)
}

// ─── Main Algorithm ──────────────────────────────────────────────────────────

export function computeHuffman(text: string): HuffmanResult {
  const normalized = text.toUpperCase()
  const totalLen = normalized.length

  // 1. Compute frequency map
  const freqMap = new Map<string, number>()
  for (const ch of normalized) {
    // Only process letters, digits, spaces (filter control chars)
    freqMap.set(ch, (freqMap.get(ch) ?? 0) + 1)
  }

  // 2. Build HuffmanSymbol list sorted DESC
  const symbols: HuffmanSymbol[] = Array.from(freqMap.entries())
    .map(([char, freq]) => {
      const prob = freq / totalLen
      const g = gcd(freq, totalLen)
      return {
        char,
        freq,
        prob,
        numerator: freq / g,
        denominator: totalLen / g,
      }
    })
    .sort((a, b) => {
      if (Math.abs(b.prob - a.prob) > 1e-12) return b.prob - a.prob
      return a.char.localeCompare(b.char)
    })

  // 3. Create initial leaf nodes
  const allNodesMap = new Map<string, HuffmanNode>()

  let forest: HuffmanNode[] = symbols.map((s) => {
    const node: HuffmanNode = {
      id: `leaf-${s.char}`,
      char: s.char,
      prob: s.prob,
      left: null,
      right: null,
    }
    allNodesMap.set(node.id, node)
    return node
  })

  // Edge case: single character
  if (forest.length === 1) {
    const rootNode = forest[0]
    const rootId = rootNode.id
    const allNodes = Array.from(allNodesMap.values())
    const codeMap = new Map<string, string>([[rootNode.char!, '0']])
    const codes: CodeEntry[] = symbols.map((s) => ({
      char: s.char,
      code: codeMap.get(s.char) ?? '0',
      length: 1,
      prob: s.prob,
      piLi: s.prob * 1,
    }))
    const avgLength = codes.reduce((sum, c) => sum + c.piLi, 0)
    const originalBits = totalLen * 8
    const compressedBits = symbols.reduce((sum, s) => sum + s.freq * 1, 0)
    return {
      symbols,
      mergeSteps: [],
      allNodes,
      rootId,
      codes,
      avgLength,
      originalBits,
      compressedBits,
      compressionPct: (1 - compressedBits / originalBits) * 100,
      totalLen,
    }
  }

  // 4. Build merge steps
  const mergeSteps: MergeStep[] = []
  let internalCount = 0

  while (forest.length > 1) {
    const ascSorted = sortAsc(forest)
    const n1 = ascSorted[0] // lowest prob
    const n2 = ascSorted[1] // second lowest

    const beforeList = sortDesc(forest)

    const newProb = n1.prob + n2.prob
    const newId = `internal-${internalCount++}`
    const newNode: HuffmanNode = {
      id: newId,
      char: null,
      prob: newProb,
      left: n1.id,
      right: n2.id,
    }
    allNodesMap.set(newId, newNode)

    // Build label for description
    const n1Label = n1.char ? `${n1.char} (${n1.prob.toFixed(4)})` : `[${n1.prob.toFixed(4)}]`
    const n2Label = n2.char ? `${n2.char} (${n2.prob.toFixed(4)})` : `[${n2.prob.toFixed(4)}]`

    // Remove n1, n2 from forest, add new node
    const remaining = forest.filter((n) => n.id !== n1.id && n.id !== n2.id)
    forest = [...remaining, newNode]

    const afterList = sortDesc(forest)

    mergeSteps.push({
      stepIndex: mergeSteps.length,
      nodeList: beforeList,
      merged: [n1.id, n2.id],
      newNodeId: newId,
      description: `Combinar ${n1Label} + ${n2Label} → ${newProb.toFixed(4)}`,
      resultList: afterList,
    })
  }

  // 5. Root is the last remaining node
  const rootId = forest[0].id
  const allNodes = Array.from(allNodesMap.values())

  // 6. Generate codes via DFS
  const codeMap = new Map<string, string>()
  assignCodes(rootId, allNodesMap, '', codeMap)

  const codes: CodeEntry[] = symbols.map((s) => {
    const code = codeMap.get(s.char) ?? ''
    const length = code.length
    return {
      char: s.char,
      code,
      length,
      prob: s.prob,
      piLi: s.prob * length,
    }
  })

  // 7. Compute metrics
  const avgLength = codes.reduce((sum, c) => sum + c.piLi, 0)
  const originalBits = totalLen * 8
  const compressedBits = symbols.reduce((sum, s) => {
    const entry = codes.find((c) => c.char === s.char)
    return sum + s.freq * (entry?.length ?? 0)
  }, 0)
  const compressionPct = (1 - compressedBits / originalBits) * 100

  return {
    symbols,
    mergeSteps,
    allNodes,
    rootId,
    codes,
    avgLength,
    originalBits,
    compressedBits,
    compressionPct,
    totalLen,
  }
}

// ─── Simulation Steps Builder ────────────────────────────────────────────────

export function buildSimSteps(result: HuffmanResult): SimStep[] {
  const steps: SimStep[] = []

  // All leaf node IDs
  const leafIds = result.allNodes.filter((n) => n.char !== null).map((n) => n.id)

  // Step 0: init – show the frequency table
  steps.push({
    type: 'init',
    mergeStepIndex: -1,
    description: 'Tabla de frecuencias y probabilidades iniciales. ΣPi = 1',
    highlightedIds: [],
    visibleNodeIds: leafIds,
  })

  // Steps 1..N: one per merge step
  result.mergeSteps.forEach((ms, idx) => {
    // Collect visible node IDs: all leaves + all internal nodes created so far (0..idx)
    const internalIds = result.mergeSteps
      .slice(0, idx + 1)
      .map((s) => s.newNodeId)
      .filter((id): id is string => id !== null)

    steps.push({
      type: 'merge',
      mergeStepIndex: idx,
      description: ms.description,
      highlightedIds: [ms.merged![0], ms.merged![1], ms.newNodeId!].filter(Boolean),
      visibleNodeIds: [...leafIds, ...internalIds],
    })
  })

  // Final step: done
  steps.push({
    type: 'done',
    mergeStepIndex: result.mergeSteps.length - 1,
    description: `Árbol completo. L = Σ Pi·Li = ${result.avgLength.toFixed(4)} bits/símbolo`,
    highlightedIds: [result.rootId],
    visibleNodeIds: result.allNodes.map((n) => n.id),
  })

  return steps
}

// ─── Pseudocode Lines ────────────────────────────────────────────────────────

export const HUFFMAN_PSEUDO = [
  { numero: 1, texto: 'Calcular frecuencias de cada símbolo único', sangria: 0 },
  { numero: 2, texto: 'Calcular Pi = freq(si) / longitud total', sangria: 0 },
  { numero: 3, texto: 'Crear un nodo hoja por cada símbolo', sangria: 0 },
  { numero: 4, texto: 'mientras |bosque| > 1 hacer:', sangria: 0 },
  { numero: 5, texto: '  n1 ← nodo con menor probabilidad', sangria: 1 },
  { numero: 6, texto: '  n2 ← siguiente nodo con menor prob', sangria: 1 },
  { numero: 7, texto: '  nuevo ← nodo(prob(n1)+prob(n2))', sangria: 1 },
  { numero: 8, texto: '  nuevo.izq ← n1,  nuevo.der ← n2', sangria: 1 },
  { numero: 9, texto: '  insertar nuevo; reordenar DESC', sangria: 1 },
  { numero: 10, texto: 'Recorrer árbol: 0→izquierda, 1→derecha', sangria: 0 },
  { numero: 11, texto: 'L = Σ Pi·Li  (longitud media)', sangria: 0 },
]
