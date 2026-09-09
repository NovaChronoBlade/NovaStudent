// Lógica para Árbol Digital (Binario) y Árbol de Residuo Múltiple (Radix 4)
import type { PasoArbol } from './types'

export interface DigitalNode {
  id: string
  key: string
  binaryStr: string
  left: string | null
  right: string | null
}

export interface RadixNode {
  id: string
  key: string
  binaryStr: string
  children: (string | null)[] // [00, 01, 10, 11]
}

export function stringToBinary(str: string): string {
  let bin = ''
  for (let i = 0; i < str.length; i++) {
    // Tomar los 5 bits menos significativos (mapea a-z de 1 a 26)
    const val5bit = str.charCodeAt(i) & 0x1F;
    bin += val5bit.toString(2).padStart(5, '0')
  }
  return bin
}

// -- Árbol Digital (Binario) --
export function buildDigitalTree(keys: string[]): { rootId: string | null; allNodes: DigitalNode[] } {
  const nodes = new Map<string, DigitalNode>()
  let rootId: string | null = null

  let nextId = 1
  const newNode = (key: string): DigitalNode => {
    const node: DigitalNode = { id: `d-${nextId++}`, key, binaryStr: stringToBinary(key), left: null, right: null }
    nodes.set(node.id, node)
    return node
  }

  for (const k of keys) {
    if (!rootId) {
      rootId = newNode(k).id
      continue
    }

    let curr = nodes.get(rootId)!
    let depth = 0
    const kBin = stringToBinary(k)

    while (depth < kBin.length) {
      if (curr.key === k) {
        break
      }
      const kBit = kBin[depth]
      if (kBit === '0') {
        if (!curr.left) {
          curr.left = newNode(k).id
          break
        } else {
          curr = nodes.get(curr.left)!
        }
      } else {
        if (!curr.right) {
          curr.right = newNode(k).id
          break
        } else {
          curr = nodes.get(curr.right)!
        }
      }
      depth++
    }
  }

  return { rootId, allNodes: Array.from(nodes.values()) }
}


// -- Árbol de Residuo Múltiple (Radix 4) --
export function buildRadixTree(keys: string[]): { rootId: string | null; allNodes: RadixNode[] } {
  const nodes = new Map<string, RadixNode>()
  let rootId: string | null = null

  let nextId = 1
  const newNode = (key: string): RadixNode => {
    const node: RadixNode = { id: `r-${nextId++}`, key, binaryStr: stringToBinary(key), children: [null, null, null, null] }
    nodes.set(node.id, node)
    return node
  }

  for (const k of keys) {
    if (!rootId) {
      rootId = newNode(k).id
      continue
    }

    let curr = nodes.get(rootId)!
    let depth = 0
    const kBin = stringToBinary(k)

    while (depth * 2 < kBin.length) { // 2 bits per level
      if (curr.key === k) {
        break
      }
      // Pad if length is odd? stringToBinary returns length multiple of 8, so always even.
      const bits = kBin.substring(depth * 2, depth * 2 + 2)
      if (bits.length < 2) break; // Should not happen with multiple of 8
      const index = parseInt(bits, 2)

      if (!curr.children[index]) {
        curr.children[index] = newNode(k).id
        break
      } else {
        curr = nodes.get(curr.children[index])!
      }
      depth++
    }
  }

  return { rootId, allNodes: Array.from(nodes.values()) }
}

// -- Simulación de Búsqueda --
export function busquedaArbolDigital(keys: string[], target: string): PasoArbol[] {
  const { rootId, allNodes } = buildDigitalTree(keys)
  const nodesMap = new Map(allNodes.map(n => [n.id, n]))
  const pasos: PasoArbol[] = []

  pasos.push({ nodoActualId: null, mensaje: 'Iniciando búsqueda en Árbol Digital', lineaPseudocodigo: 1, fase: 'busqueda' })

  let currId = rootId
  let depth = 0
  const targetBin = stringToBinary(target)

  while (currId && depth <= targetBin.length) {
    const curr = nodesMap.get(currId)!
    pasos.push({ nodoActualId: currId, mensaje: `Evaluando nodo actual. Clave: ${curr.key}`, lineaPseudocodigo: 2, fase: 'busqueda' })
    
    if (curr.key === target) {
      pasos.push({ nodoActualId: currId, encontrado: true, mensaje: `¡Valor ${target} encontrado!`, lineaPseudocodigo: 3, fase: 'coincidencia' })
      return pasos
    }

    if (depth >= targetBin.length) break

    const bit = targetBin[depth]
    currId = bit === '0' ? curr.left : curr.right
    depth++
    pasos.push({ nodoActualId: currId || null, mensaje: `Bit ${depth-1} de la clave buscada es '${bit}'. Avanzando a la rama ${bit === '0' ? 'izquierda (0)' : 'derecha (1)'}.`, lineaPseudocodigo: 5, fase: 'desplazamiento' })
  }

  pasos.push({ nodoActualId: null, encontrado: false, mensaje: `Valor ${target} no se encuentra en el árbol`, lineaPseudocodigo: 7, fase: 'no_encontrado' })
  return pasos
}

export function busquedaArbolResiduo(keys: string[], target: string): PasoArbol[] {
  const { rootId, allNodes } = buildRadixTree(keys)
  const nodesMap = new Map(allNodes.map(n => [n.id, n]))
  const pasos: PasoArbol[] = []

  pasos.push({ nodoActualId: null, mensaje: 'Iniciando búsqueda en Árbol Residuo', lineaPseudocodigo: 1, fase: 'busqueda' })

  let currId = rootId
  let depth = 0
  const targetBin = stringToBinary(target)

  while (currId && depth * 2 <= targetBin.length) {
    const curr = nodesMap.get(currId)!
    pasos.push({ nodoActualId: currId, mensaje: `Evaluando nodo actual. Clave: ${curr.key}`, lineaPseudocodigo: 2, fase: 'busqueda' })
    
    if (curr.key === target) {
      pasos.push({ nodoActualId: currId, encontrado: true, mensaje: `¡Valor ${target} encontrado!`, lineaPseudocodigo: 3, fase: 'coincidencia' })
      return pasos
    }

    if (depth * 2 >= targetBin.length) break

    const bits = targetBin.substring(depth * 2, depth * 2 + 2)
    if (bits.length < 2) break;
    const index = parseInt(bits, 2)
    
    currId = curr.children[index]
    depth++
    pasos.push({ nodoActualId: currId || null, mensaje: `Bits en profundidad ${depth-1} son '${bits}'. Avanzando por la rama ${bits}.`, lineaPseudocodigo: 5, fase: 'desplazamiento' })
  }

  pasos.push({ nodoActualId: null, encontrado: false, mensaje: `Valor ${target} no se encuentra en el árbol`, lineaPseudocodigo: 7, fase: 'no_encontrado' })
  return pasos
}

export function eliminacionArbolDigital(keys: string[], target: string): PasoArbol[] {
  const pasos = busquedaArbolDigital(keys, target)
  const encontrado = pasos.some(p => p.encontrado)
  if (encontrado) {
    pasos.push({ nodoActualId: null, mensaje: `Se elimina el nodo ${target} del árbol.`, lineaPseudocodigo: 3, fase: 'eliminado', tipoOperacion: 'eliminar' })
  }
  return pasos
}

export function eliminacionArbolResiduo(keys: string[], target: string): PasoArbol[] {
  const pasos = busquedaArbolResiduo(keys, target)
  const encontrado = pasos.some(p => p.encontrado)
  if (encontrado) {
    pasos.push({ nodoActualId: null, mensaje: `Se elimina el nodo ${target} del árbol.`, lineaPseudocodigo: 3, fase: 'eliminado', tipoOperacion: 'eliminar' })
  }
  return pasos
}
