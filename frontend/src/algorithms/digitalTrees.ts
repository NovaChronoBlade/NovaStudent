// Lógica para Árbol Digital (Binario) y Árbol de Residuo Múltiple (Radix 4)
import type { PasoArbol } from './types'

export interface DigitalNode {
  id: string
  key: number
  binaryStr: string
  left: string | null
  right: string | null
}

export interface RadixNode {
  id: string
  key: number
  binaryStr: string
  children: (string | null)[] // [00, 01, 10, 11]
}

export function to8Bit(num: number): string {
  return num.toString(2).padStart(8, '0')
}

// -- Árbol Digital (Binario) --
export function buildDigitalTree(keys: number[]): { rootId: string | null; allNodes: DigitalNode[] } {
  const nodes = new Map<string, DigitalNode>()
  let rootId: string | null = null

  let nextId = 1
  const newNode = (key: number): DigitalNode => {
    const node: DigitalNode = { id: `d-${nextId++}`, key, binaryStr: to8Bit(key), left: null, right: null }
    nodes.set(node.id, node)
    return node
  }

  for (const k of keys) {
    if (k < 0 || k > 255) continue // Only 8-bit allowed
    if (!rootId) {
      rootId = newNode(k).id
      continue
    }

    let curr = nodes.get(rootId)!
    let depth = 0

    while (depth < 8) {
      if (curr.key === k) {
        break
      }
      const kBit = to8Bit(k)[depth]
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
export function buildRadixTree(keys: number[]): { rootId: string | null; allNodes: RadixNode[] } {
  const nodes = new Map<string, RadixNode>()
  let rootId: string | null = null

  let nextId = 1
  const newNode = (key: number): RadixNode => {
    const node: RadixNode = { id: `r-${nextId++}`, key, binaryStr: to8Bit(key), children: [null, null, null, null] }
    nodes.set(node.id, node)
    return node
  }

  for (const k of keys) {
    if (k < 0 || k > 255) continue // Only 8-bit allowed
    if (!rootId) {
      rootId = newNode(k).id
      continue
    }

    let curr = nodes.get(rootId)!
    let depth = 0

    while (depth < 4) { // 4 levels for 8 bits (2 bits per level)
      if (curr.key === k) {
        break
      }
      const bits = to8Bit(k).substr(depth * 2, 2)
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
export function busquedaArbolDigital(keys: number[], target: number): PasoArbol[] {
  const { rootId, allNodes } = buildDigitalTree(keys)
  const nodesMap = new Map(allNodes.map(n => [n.id, n]))
  const pasos: PasoArbol[] = []

  pasos.push({ nodoActualId: null, mensaje: 'Iniciando búsqueda en Árbol Digital', lineaPseudocodigo: 1, fase: 'busqueda' })

  let currId = rootId
  let depth = 0
  const targetBin = to8Bit(target)

  while (currId && depth < 8) {
    const curr = nodesMap.get(currId)!
    pasos.push({ nodoActualId: currId, mensaje: `Evaluando nodo actual. Clave: ${curr.key}`, lineaPseudocodigo: 2, fase: 'busqueda' })
    
    if (curr.key === target) {
      pasos.push({ nodoActualId: currId, encontrado: true, mensaje: `¡Valor ${target} encontrado!`, lineaPseudocodigo: 3, fase: 'coincidencia' })
      return pasos
    }

    const bit = targetBin[depth]
    currId = bit === '0' ? curr.left : curr.right
    depth++
    pasos.push({ nodoActualId: currId || null, mensaje: `Bit ${depth-1} de la clave buscada es '${bit}'. Avanzando a la rama ${bit === '0' ? 'izquierda (0)' : 'derecha (1)'}.`, lineaPseudocodigo: 5, fase: 'desplazamiento' })
  }

  pasos.push({ nodoActualId: null, encontrado: false, mensaje: `Valor ${target} no se encuentra en el árbol`, lineaPseudocodigo: 7, fase: 'no_encontrado' })
  return pasos
}

export function busquedaArbolResiduo(keys: number[], target: number): PasoArbol[] {
  const { rootId, allNodes } = buildRadixTree(keys)
  const nodesMap = new Map(allNodes.map(n => [n.id, n]))
  const pasos: PasoArbol[] = []

  pasos.push({ nodoActualId: null, mensaje: 'Iniciando búsqueda en Árbol Residuo', lineaPseudocodigo: 1, fase: 'busqueda' })

  let currId = rootId
  let depth = 0
  const targetBin = to8Bit(target)

  while (currId && depth < 4) {
    const curr = nodesMap.get(currId)!
    pasos.push({ nodoActualId: currId, mensaje: `Evaluando nodo actual. Clave: ${curr.key}`, lineaPseudocodigo: 2, fase: 'busqueda' })
    
    if (curr.key === target) {
      pasos.push({ nodoActualId: currId, encontrado: true, mensaje: `¡Valor ${target} encontrado!`, lineaPseudocodigo: 3, fase: 'coincidencia' })
      return pasos
    }

    const bits = targetBin.substr(depth * 2, 2)
    const index = parseInt(bits, 2)
    
    currId = curr.children[index]
    depth++
    pasos.push({ nodoActualId: currId || null, mensaje: `Bits en profundidad ${depth-1} son '${bits}'. Avanzando por la rama ${bits}.`, lineaPseudocodigo: 5, fase: 'desplazamiento' })
  }

  pasos.push({ nodoActualId: null, encontrado: false, mensaje: `Valor ${target} no se encuentra en el árbol`, lineaPseudocodigo: 7, fase: 'no_encontrado' })
  return pasos
}

export function eliminacionArbolDigital(keys: number[], target: number): PasoArbol[] {
  const pasos = busquedaArbolDigital(keys, target)
  const encontrado = pasos.some(p => p.encontrado)
  if (encontrado) {
    pasos.push({ nodoActualId: null, mensaje: `Se elimina el nodo ${target} del árbol.`, lineaPseudocodigo: 3, fase: 'eliminado', tipoOperacion: 'eliminar' })
  }
  return pasos
}

export function eliminacionArbolResiduo(keys: number[], target: number): PasoArbol[] {
  const pasos = busquedaArbolResiduo(keys, target)
  const encontrado = pasos.some(p => p.encontrado)
  if (encontrado) {
    pasos.push({ nodoActualId: null, mensaje: `Se elimina el nodo ${target} del árbol.`, lineaPseudocodigo: 3, fase: 'eliminado', tipoOperacion: 'eliminar' })
  }
  return pasos
}
