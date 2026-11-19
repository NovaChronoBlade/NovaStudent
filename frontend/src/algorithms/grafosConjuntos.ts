/**
 * Módulo de Conjuntos del Módulo de Grafos — lógica pura (sin UI).
 *
 * Portado y tipado desde los prototipos:
 *   - `camilo/grafos/conjuntos/dominancia.js`
 *   - `camilo/grafos/conjuntos/independencia.js`
 *   - `camilo/grafos/conjuntos/pareamiento.js`
 *
 * Trabaja sobre el modelo de grafo NO dirigido y sin peso compartido con el
 * resto del módulo (`Grafo`/`Arista` de `grafosOperaciones`). La enumeración es
 * exhaustiva (subconjuntos / backtracking), igual que el prototipo: es correcta
 * para los tamaños de grafo propios de la asignatura (exponencial en n/m).
 */
import { claveArista, type Arista, type Grafo } from './grafosOperaciones'

// ---------------------------------------------------------------------------
// Presupuesto de búsqueda (la enumeración es exponencial)
// ---------------------------------------------------------------------------
/**
 * Dominancia enumera TODOS los subconjuntos de vértices (2^n) e independencia /
 * pareamiento hacen backtracking sobre vértices (≈2^n) y aristas (≈2^m). Para
 * no congelar el navegador se impone un límite por entrada. Los valores son
 * acotados a 2^16 subconjuntos de vértices. El límite de aristas también reduce
 * la búsqueda de pareamientos, que descarta ramas con extremos compartidos.
 */
export const LIMITE_VERTICES = 16
export const LIMITE_ARISTAS = 22

export interface ChequeoPresupuesto {
  ok: boolean
  /** Mensaje de advertencia cuando `ok` es false. */
  mensaje?: string
}

/** Comprueba que el grafo esté dentro del presupuesto de enumeración. */
export function verificarPresupuesto(g: Grafo): ChequeoPresupuesto {
  if (g.vertices.length > LIMITE_VERTICES) {
    return {
      ok: false,
      mensaje: `El grafo tiene ${g.vertices.length} vértices; la enumeración exhaustiva solo admite hasta ${LIMITE_VERTICES}.`,
    }
  }
  if (g.aristas.length > LIMITE_ARISTAS) {
    return {
      ok: false,
      mensaje: `El grafo tiene ${g.aristas.length} aristas; la enumeración exhaustiva solo admite hasta ${LIMITE_ARISTAS}.`,
    }
  }
  return { ok: true }
}

// ---------------------------------------------------------------------------
// Adyacencia no dirigida
// ---------------------------------------------------------------------------
/** Lista de adyacencia como vértice -> conjunto de vecinos. */
export function construirAdyacencia(g: Grafo): Map<string, Set<string>> {
  const ady = new Map<string, Set<string>>()
  g.vertices.forEach((v) => ady.set(v, new Set<string>()))
  g.aristas.forEach((e) => {
    if (!ady.has(e.inicio) || !ady.has(e.fin)) return
    ady.get(e.inicio)!.add(e.fin)
    ady.get(e.fin)!.add(e.inicio)
  })
  return ady
}

function vecinos(ady: Map<string, Set<string>>, v: string): Set<string> {
  return ady.get(v) ?? new Set<string>()
}

/** ¿Dos aristas comparten un extremo? (aristas adyacentes). */
export function compartenVertice(a: Arista, b: Arista): boolean {
  return a.inicio === b.inicio || a.inicio === b.fin || a.fin === b.inicio || a.fin === b.fin
}

// ---------------------------------------------------------------------------
// INDEPENDENCIA
// ---------------------------------------------------------------------------
/**
 * Todos los conjuntos independientes de vértices NO vacíos (backtracking).
 * Los vértices se recorren en orden alfabético para una salida estable.
 */
export function conjuntosIndependientesVertices(g: Grafo, ady: Map<string, Set<string>>): string[][] {
  const ids = [...g.vertices].sort()
  const out: string[][] = []
  const actual: string[] = []

  const sePuedeAgregar = (id: string): boolean => actual.every((v) => !vecinos(ady, id).has(v))

  const bt = (idx: number): void => {
    if (idx >= ids.length) {
      if (actual.length > 0) out.push([...actual])
      return
    }
    bt(idx + 1)
    const id = ids[idx]
    if (sePuedeAgregar(id)) {
      actual.push(id)
      bt(idx + 1)
      actual.pop()
    }
  }
  bt(0)
  return out
}

/** Todos los conjuntos independientes de aristas NO vacíos (pareamientos). */
export function conjuntosIndependientesAristas(aristas: Arista[]): Arista[][] {
  const out: Arista[][] = []
  const actual: Arista[] = []

  const sePuedeAgregar = (e: Arista): boolean => actual.every((x) => !compartenVertice(x, e))

  const bt = (idx: number): void => {
    if (idx >= aristas.length) {
      if (actual.length > 0) out.push([...actual])
      return
    }
    bt(idx + 1)
    const e = aristas[idx]
    if (sePuedeAgregar(e)) {
      actual.push(e)
      bt(idx + 1)
      actual.pop()
    }
  }
  bt(0)
  return out
}

/** Un conjunto independiente es MAXIMAL si no admite añadir ningún vértice libre. */
export function esIndependienteMaximal(set: string[], g: Grafo, ady: Map<string, Set<string>>): boolean {
  const enSet = new Set(set)
  for (const v of g.vertices) {
    if (enSet.has(v)) continue
    const adyacenteAlSet = set.some((u) => vecinos(ady, v).has(u))
    if (!adyacenteAlSet) return false // se podría añadir v => no es maximal
  }
  return true
}

/** Un conjunto independiente de aristas es MAXIMAL si no admite añadir otra arista. */
export function esAristaIndependienteMaximal(set: Arista[], aristas: Arista[]): boolean {
  const claves = new Set(set.map((e) => claveArista(e.inicio, e.fin)))
  for (const e of aristas) {
    if (claves.has(claveArista(e.inicio, e.fin))) continue
    const adyacente = set.some((x) => compartenVertice(x, e))
    if (!adyacente) return false
  }
  return true
}

export interface ResultadoIndependencia {
  vertices: {
    todos: string[][]
    numeroIndependencia: number
    maximos: string[][]
    maximales: string[][]
  }
  aristas: {
    todos: Arista[][]
    numeroPareamiento: number
    maximos: Arista[][]
    maximales: Arista[][]
  }
}

export function analizarIndependencia(g: Grafo): ResultadoIndependencia {
  const ady = construirAdyacencia(g)

  const indVert = conjuntosIndependientesVertices(g, ady)
  const maxVert = indVert.reduce((acc, s) => Math.max(acc, s.length), 0)
  const maximosVert = indVert.filter((s) => s.length === maxVert)
  const maximalesVert = indVert.filter((s) => esIndependienteMaximal(s, g, ady))

  const indAr = conjuntosIndependientesAristas(g.aristas)
  const maxAr = indAr.reduce((acc, s) => Math.max(acc, s.length), 0)
  const maximosAr = indAr.filter((s) => s.length === maxAr)
  const maximalesAr = indAr.filter((s) => esAristaIndependienteMaximal(s, g.aristas))

  return {
    vertices: {
      todos: indVert,
      numeroIndependencia: maxVert,
      maximos: maximosVert,
      maximales: maximalesVert,
    },
    aristas: {
      todos: indAr,
      numeroPareamiento: maxAr,
      maximos: maximosAr,
      maximales: maximalesAr,
    },
  }
}

// ---------------------------------------------------------------------------
// DOMINANCIA
// ---------------------------------------------------------------------------
/** Enumera TODOS los subconjuntos de vértices (incluido el vacío), orden estable. */
export function todosLosSubconjuntos(vertices: string[]): string[][] {
  const ids = [...vertices].sort()
  const out: string[][] = []
  const actual: string[] = []
  const bt = (idx: number): void => {
    if (idx >= ids.length) {
      out.push([...actual])
      return
    }
    bt(idx + 1)
    actual.push(ids[idx])
    bt(idx + 1)
    actual.pop()
  }
  bt(0)
  return out
}

/** Un conjunto independiente de vértices (reutiliza la adyacencia). */
export function esIndependiente(set: string[], ady: Map<string, Set<string>>): boolean {
  for (let i = 0; i < set.length; i += 1) {
    for (let j = i + 1; j < set.length; j += 1) {
      if (vecinos(ady, set[i]).has(set[j])) return false
    }
  }
  return true
}

/** ¿`set` domina el grafo? Todo vértice fuera del set es vecino de algún vértice del set. */
export function esDominante(set: string[], g: Grafo, ady: Map<string, Set<string>>): boolean {
  const enSet = new Set(set)
  for (const v of g.vertices) {
    if (enSet.has(v)) continue
    const cubierto = set.some((u) => vecinos(ady, v).has(u))
    if (!cubierto) return false
  }
  return true
}

/** ¿El subconjunto induce un subgrafo conexo? (vacío => false; unitario => true). */
export function esSubconjuntoConexo(set: string[], ady: Map<string, Set<string>>): boolean {
  if (!set.length) return false
  if (set.length === 1) return true
  const enSet = new Set(set)
  const visitados = new Set<string>()
  const pila = [set[0]]
  while (pila.length) {
    const u = pila.pop() as string
    if (visitados.has(u)) continue
    visitados.add(u)
    vecinos(ady, u).forEach((v) => {
      if (enSet.has(v) && !visitados.has(v)) pila.push(v)
    })
  }
  return visitados.size === set.length
}

export interface ResultadoDominancia {
  dominantes: string[][]
  numeroDominacion: number
  minimos: string[][]
  independientes: string[][]
  conexos: string[][]
  maximo: string[]
}

export function analizarDominancia(g: Grafo): ResultadoDominancia {
  const ady = construirAdyacencia(g)
  const subconjuntos = todosLosSubconjuntos(g.vertices)
  const dominantes = subconjuntos.filter((s) => esDominante(s, g, ady))
  const numeroDominacion = dominantes.reduce((acc, s) => Math.min(acc, s.length), Infinity)
  const minimos = dominantes.filter((s) => s.length === numeroDominacion)
  const independientes = dominantes.filter((s) => esIndependiente(s, ady))
  const conexos = dominantes.filter((s) => esSubconjuntoConexo(s, ady))
  const maximo = [...g.vertices].sort()

  return {
    dominantes,
    numeroDominacion: Number.isFinite(numeroDominacion) ? numeroDominacion : 0,
    minimos,
    independientes,
    conexos,
    maximo,
  }
}

// ---------------------------------------------------------------------------
// PAREAMIENTO
// ---------------------------------------------------------------------------
/** Un pareamiento es un conjunto independiente de aristas; se reutiliza el enumerador. */
export function enumerarPareamientos(aristas: Arista[]): Arista[][] {
  return conjuntosIndependientesAristas(aristas)
}

/** Un pareamiento es MAXIMAL si no admite añadir otra arista. */
export function esPareamientoMaximal(set: Arista[], aristas: Arista[]): boolean {
  return esAristaIndependienteMaximal(set, aristas)
}

/** Vértices saturados (cubiertos) por un pareamiento. */
export function verticesSaturados(matching: Arista[]): Set<string> {
  const out = new Set<string>()
  matching.forEach((e) => {
    out.add(e.inicio)
    out.add(e.fin)
  })
  return out
}

export interface ResultadoPareamiento {
  todos: Arista[][]
  tamanoMaximo: number
  maximos: Arista[][]
  maximales: Arista[][]
  perfectos: Arista[][]
  optimo: Arista[]
}

export function analizarPareamiento(g: Grafo): ResultadoPareamiento {
  const todos = enumerarPareamientos(g.aristas)
  const tamanoMaximo = todos.reduce((acc, s) => Math.max(acc, s.length), 0)
  const maximos = todos.filter((s) => s.length === tamanoMaximo)
  const maximales = todos.filter((s) => esPareamientoMaximal(s, g.aristas))
  // Pareamiento perfecto: satura TODOS los vértices (|M| * 2 === |V|).
  const perfectos = maximos.filter((s) => s.length * 2 === g.vertices.length)
  const optimo = maximos.length ? maximos[0] : []

  return { todos, tamanoMaximo, maximos, maximales, perfectos, optimo }
}
