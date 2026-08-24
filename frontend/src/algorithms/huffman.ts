export interface HuffmanNodeData {
  id: string
  char: string | null
  freq: number
  left: string | null
  right: string | null
}

export interface PasoHuffman {
  forest: HuffmanNodeData[]
  allNodes: HuffmanNodeData[]
  evaluados: string[]
  mensaje: string
  lineaPseudocodigo: number
}

export const PSEUDO_HUFFMAN = [
  { numero: 1, texto: 'Calcular frecuencias y crear nodo por caracter', sangria: 0 },
  { numero: 2, texto: 'mientras haya más de 1 nodo en el bosque hacer', sangria: 0 },
  { numero: 3, texto: '  n1 ? extraer nodo con menor freq', sangria: 1 },
  { numero: 4, texto: '  n2 ? extraer sig. nodo con menor freq', sangria: 1 },
  { numero: 5, texto: '  nuevo ? nodo(freq(n1)+freq(n2), hijos n1, n2)', sangria: 1 },
  { numero: 6, texto: '  insertar nuevo al bosque', sangria: 1 },
  { numero: 7, texto: 'retornar nodo raíz', sangria: 0 },
]

export function buildHuffmanSteps(text: string): PasoHuffman[] {
  if (!text) return []

  const freqMap = new Map<string, number>()
  for (const char of text) {
    freqMap.set(char, (freqMap.get(char) || 0) + 1)
  }

  let forest: HuffmanNodeData[] = Array.from(freqMap.entries()).map(([char, freq]) => ({
    id: `leaf-${char}`,
    char,
    freq,
    left: null,
    right: null,
  }))

  forest.sort((a, b) => a.freq - b.freq || (a.char || '').localeCompare(b.char || ''))

  const allNodes = [...forest]
  const pasos: PasoHuffman[] = []
  
  let internalCount = 0

  pasos.push({
    forest: [...forest],
    allNodes: [...allNodes],
    evaluados: [],
    mensaje: `Frecuencias calculadas para "${text}"`,
    lineaPseudocodigo: 1,
  })

  while (forest.length > 1) {
    const n1 = forest[0]
    const n2 = forest[1]

    pasos.push({
      forest: [...forest],
      allNodes: [...allNodes],
      evaluados: [n1.id, n2.id],
      mensaje: `Tomamos nodos menor freq: ${n1.freq} (${n1.char || '*'}) y ${n2.freq} (${n2.char || '*'})`,
      lineaPseudocodigo: 3,
    })

    forest = forest.slice(2)
    const newNode: HuffmanNodeData = {
      id: `internal-${internalCount++}`,
      char: null,
      freq: n1.freq + n2.freq,
      left: n1.id,
      right: n2.id,
    }

    forest.push(newNode)
    allNodes.push(newNode)
    forest.sort((a, b) => a.freq - b.freq)

    pasos.push({
      forest: [...forest],
      allNodes: [...allNodes],
      evaluados: [newNode.id],
      mensaje: `Creado nodo interno con freq ${newNode.freq}`,
      lineaPseudocodigo: 5,
    })
  }

  pasos.push({
    forest: [...forest],
    allNodes: [...allNodes],
    evaluados: [forest[0].id],
    mensaje: `Árbol Huffman completado. La raíz tiene freq ${forest[0].freq}.`,
    lineaPseudocodigo: 7,
  })

  return pasos
}

