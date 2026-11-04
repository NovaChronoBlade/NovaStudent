/**
 * Matrices de grafos — lógica pura (sin UI, sin DOM, sin D3).
 *
 * Portado y CORREGIDO desde `camilo/grafos/matrices/{matrices.js, matricesSinPeso.js}`.
 *
 * Dos familias:
 *   A) Grafos CON peso (matrices de distancia y circuitos):
 *      distancias, circuitos, circuitosFundamentales, cortes, cortesFundamentales.
 *   B) Grafos SIN peso (incidencia y adyacencia): incidencia, adyacencia.
 *
 * Modelo de datos:
 *   - Arista con etiqueta (nombre) obligatoria; es la CLAVE para circuitos/cortes.
 *   - `dirigido` es una propiedad del GRAFO (no de cada arista).
 *
 * Correcciones respecto al prototipo:
 *   - La tabla de distancias ahora incluye el CAMINO MÍNIMO (se reconstruye con `next`).
 *   - Dedupe de aristas coherente con la direccionalidad (dir -> clave dirigida).
 *   - La enumeración de circuitos ya no descarta circuitos simples legítimos:
 *     devuelve todos los circuitos simples canónicos (sin el filtro de "contenidos").
 *   - Las convenciones de signos (±1) de adyacencia dirigida quedan documentadas.
 */

// ===========================================================================
// Tipos y utilidades comunes
// ===========================================================================
export interface AristaPeso {
  inicio: string
  fin: string
  peso: number
  etiqueta: string
}

export interface AristaSimple {
  inicio: string
  fin: string
  etiqueta: string
}

export interface GrafoPeso {
  vertices: string[]
  aristas: AristaPeso[]
  dirigido: boolean
}

export interface GrafoSimple {
  vertices: string[]
  aristas: AristaSimple[]
  dirigido: boolean
}

const INF = Number.POSITIVE_INFINITY

export function norm(v: string | undefined | null): string {
  return (v ?? '').toString().trim()
}

export function claveDir(a: string, b: string): string {
  return `${norm(a)}->${norm(b)}`
}

export function claveUnd(a: string, b: string): string {
  const x = norm(a)
  const y = norm(b)
  return x < y ? `${x}::${y}` : `${y}::${x}`
}

/** Etiqueta automática de arista: a, b, …, z, aa, ab, … evitando colisiones. */
export function indiceAEtiqueta(index: number): string {
  let n = index + 1
  let out = ''
  while (n > 0) {
    n -= 1
    out = String.fromCharCode(97 + (n % 26)) + out
    n = Math.floor(n / 26)
  }
  return out
}

export function siguienteEtiqueta(etiquetasUsadas: string[]): string {
  const usadas = new Set(etiquetasUsadas)
  let i = 0
  while (usadas.has(indiceAEtiqueta(i))) i += 1
  return indiceAEtiqueta(i)
}

function listaAdyacenciaUnd(vertices: string[], aristas: Array<{ inicio: string; fin: string }>): Map<string, string[]> {
  const adj = new Map<string, string[]>()
  vertices.forEach((v) => adj.set(v, []))
  aristas.forEach((e) => {
    adj.get(e.inicio)?.push(e.fin)
    adj.get(e.fin)?.push(e.inicio)
  })
  return adj
}

export function esConexo(vertices: string[], aristas: Array<{ inicio: string; fin: string }>): boolean {
  if (!vertices.length) return false
  const adj = listaAdyacenciaUnd(vertices, aristas)
  const visto = new Set<string>()
  const pila = [vertices[0]]
  while (pila.length) {
    const u = pila.pop() as string
    if (visto.has(u)) continue
    visto.add(u)
    ;(adj.get(u) ?? []).forEach((w) => {
      if (!visto.has(w)) pila.push(w)
    })
  }
  return visto.size === vertices.length
}

function componentesUnd(vertices: string[], aristas: Array<{ inicio: string; fin: string }>): number {
  if (!vertices.length) return 0
  const adj = listaAdyacenciaUnd(vertices, aristas)
  const visto = new Set<string>()
  let c = 0
  vertices.forEach((v) => {
    if (visto.has(v)) return
    c += 1
    const pila = [v]
    while (pila.length) {
      const u = pila.pop() as string
      if (visto.has(u)) continue
      visto.add(u)
      ;(adj.get(u) ?? []).forEach((w) => {
        if (!visto.has(w)) pila.push(w)
      })
    }
  })
  return c
}

// ===========================================================================
// Resultado genérico de matriz (datos puros; la vista renderiza la tabla)
// ===========================================================================
export interface MatrizResultado {
  titulo: string
  filas: string[]
  columnas: string[]
  /** Celdas ya formateadas como texto ("0", "1", "-1", "±1", "∞", "5", …). */
  celdas: string[][]
}

export interface SalidaMatriz {
  /** Texto descriptivo / resumen (listas de circuitos, métricas, etc.). */
  resumen: string[]
  /** Una o varias matrices/tablas resultantes. */
  matrices: MatrizResultado[]
  /** Aristas a resaltar en el grafo resultado (por etiqueta). */
  resaltarAristas?: string[]
  /** Vértices a resaltar (p.ej. el centro). */
  resaltarVertices?: string[]
}

function fmtInf(v: number): string {
  return Number.isFinite(v) ? String(v) : '∞'
}

// ===========================================================================
// A) GRAFOS CON PESO
// ===========================================================================
export type ModoPeso = 'distancias' | 'circuitos' | 'circuitosFundamentales' | 'cortes' | 'cortesFundamentales'

export const DESCRIPCION_PESO: Record<ModoPeso, string> = {
  distancias:
    'Calcula Floyd, la tabla de caminos mínimos y las propiedades métricas (diámetro, radio, centro/bicentro, mediana y cintura).',
  circuitos: 'Enumera los circuitos simples del grafo y construye la matriz binaria de circuitos por arista.',
  circuitosFundamentales:
    'Obtiene un árbol de expansión (Kruskal), sus cuerdas, la nulidad y genera la matriz de circuitos fundamentales.',
  cortes: 'Enumera los conjuntos de corte minimales y construye su matriz binaria.',
  cortesFundamentales:
    'A partir de ramas y cuerdas genera los conjuntos de corte fundamentales y su matriz binaria.',
}

// --- Floyd interno (con next para reconstrucción) ---
function floydConPesos(g: GrafoPeso): { ids: string[]; dist: number[][]; next: Array<Array<number | null>> } {
  const ids = [...g.vertices]
  const idx = new Map<string, number>()
  ids.forEach((id, i) => idx.set(id, i))
  const n = ids.length
  const d: number[][] = []
  const next: Array<Array<number | null>> = []
  for (let i = 0; i < n; i += 1) {
    d[i] = []
    next[i] = []
    for (let j = 0; j < n; j += 1) {
      d[i][j] = i === j ? 0 : INF
      next[i][j] = i === j ? i : null
    }
  }
  g.aristas.forEach((e) => {
    const i = idx.get(e.inicio)
    const j = idx.get(e.fin)
    if (i === undefined || j === undefined) return
    if (e.peso < d[i][j]) {
      d[i][j] = e.peso
      next[i][j] = j
    }
    if (!g.dirigido && e.peso < d[j][i]) {
      d[j][i] = e.peso
      next[j][i] = i
    }
  })
  for (let k = 0; k < n; k += 1) {
    for (let i = 0; i < n; i += 1) {
      for (let j = 0; j < n; j += 1) {
        if (!Number.isFinite(d[i][k]) || !Number.isFinite(d[k][j])) continue
        const cand = d[i][k] + d[k][j]
        if (cand < d[i][j]) {
          d[i][j] = cand
          next[i][j] = next[i][k]
        }
      }
    }
  }
  return { ids, dist: d, next }
}

function reconstruirRuta(i: number, j: number, next: Array<Array<number | null>>, ids: string[]): string[] | null {
  if (next[i][j] === null) return null
  const ruta = [ids[i]]
  let u = i
  let guard = 0
  while (u !== j) {
    const sig = next[u][j]
    if (sig === null) return null
    u = sig
    ruta.push(ids[u])
    if (++guard > ids.length + 1) return null
  }
  return ruta
}

// --- Enumeración de circuitos simples (canónicos) ---
function rotaciones(arr: string[]): string[][] {
  const out: string[][] = []
  for (let i = 0; i < arr.length; i += 1) out.push(arr.slice(i).concat(arr.slice(0, i)))
  return out
}

function circuitoCanonico(labels: string[], dirigido: boolean): string {
  const rotsA = rotaciones(labels)
  if (dirigido) {
    return rotsA.map((x) => x.join('|')).sort()[0]
  }
  const rotsB = rotaciones(labels.slice().reverse())
  return rotsA
    .concat(rotsB)
    .map((x) => x.join('|'))
    .sort()[0]
}

function enumerarCircuitosSimples(g: GrafoPeso): string[][] {
  const adj = new Map<string, Array<{ to: string; edge: AristaPeso }>>()
  g.vertices.forEach((v) => adj.set(v, []))
  g.aristas.forEach((e) => {
    adj.get(e.inicio)?.push({ to: e.fin, edge: e })
    if (!g.dirigido) adj.get(e.fin)?.push({ to: e.inicio, edge: e })
  })

  const porCanon = new Map<string, string[]>()
  g.vertices.forEach((inicio) => {
    const pathV = [inicio]
    const pathE: string[] = []
    const usadas = new Set<string>()

    const dfs = (u: string) => {
      ;(adj.get(u) ?? []).forEach((paso) => {
        const e = paso.edge
        if (usadas.has(e.etiqueta)) return
        if (paso.to === inicio && pathE.length > 1) {
          const labels = pathE.concat([e.etiqueta])
          const k = circuitoCanonico(labels, g.dirigido)
          if (!porCanon.has(k)) porCanon.set(k, labels.slice())
          return
        }
        if (pathV.indexOf(paso.to) !== -1) return
        pathV.push(paso.to)
        pathE.push(e.etiqueta)
        usadas.add(e.etiqueta)
        dfs(paso.to)
        usadas.delete(e.etiqueta)
        pathE.pop()
        pathV.pop()
      })
    }
    dfs(inicio)
  })

  const circuitos = Array.from(porCanon.values())
  circuitos.sort((a, b) => a.length - b.length || a.join('|').localeCompare(b.join('|')))
  return circuitos
}

function longitudCircuitoMasCorto(g: GrafoPeso): number | null {
  const ciclos = enumerarCircuitosSimples(g)
  if (!ciclos.length) return null
  return ciclos.reduce((min, c) => Math.min(min, c.length), INF)
}

// --- Árbol de expansión (Kruskal) ---
interface ArbolExpansion {
  ramas: AristaPeso[]
  cuerdas: AristaPeso[]
  adjArbol: Map<string, Array<{ to: string; edge: AristaPeso }>>
}

function kruskal(g: GrafoPeso): ArbolExpansion {
  const parent = new Map<string, string>()
  const rank = new Map<string, number>()
  g.vertices.forEach((v) => {
    parent.set(v, v)
    rank.set(v, 0)
  })
  const find = (x: string): string => {
    while (parent.get(x) !== x) {
      parent.set(x, parent.get(parent.get(x) as string) as string)
      x = parent.get(x) as string
    }
    return x
  }
  const unir = (a: string, b: string): boolean => {
    const ra = find(a)
    const rb = find(b)
    if (ra === rb) return false
    const rka = rank.get(ra) as number
    const rkb = rank.get(rb) as number
    if (rka < rkb) parent.set(ra, rb)
    else if (rka > rkb) parent.set(rb, ra)
    else {
      parent.set(rb, ra)
      rank.set(ra, rka + 1)
    }
    return true
  }

  const ordenadas = g.aristas
    .slice()
    .sort((a, b) => (a.peso !== b.peso ? a.peso - b.peso : a.etiqueta.localeCompare(b.etiqueta)))
  const ramas: AristaPeso[] = []
  ordenadas.forEach((e) => {
    if (unir(e.inicio, e.fin)) ramas.push(e)
  })
  if (ramas.length !== g.vertices.length - 1) {
    throw new Error('No fue posible construir un árbol de expansión (el grafo debe ser conexo).')
  }
  const etiquetasRama = new Set(ramas.map((e) => e.etiqueta))
  const cuerdas = g.aristas.filter((e) => !etiquetasRama.has(e.etiqueta))
  const adjArbol = new Map<string, Array<{ to: string; edge: AristaPeso }>>()
  g.vertices.forEach((v) => adjArbol.set(v, []))
  ramas.forEach((e) => {
    adjArbol.get(e.inicio)?.push({ to: e.fin, edge: e })
    adjArbol.get(e.fin)?.push({ to: e.inicio, edge: e })
  })
  return { ramas, cuerdas, adjArbol }
}

function caminoEnArbol(adj: Map<string, Array<{ to: string; edge: AristaPeso }>>, a: string, b: string): AristaPeso[] | null {
  const visto = new Set<string>()
  const dfs = (u: string, objetivo: string, camino: AristaPeso[]): AristaPeso[] | null => {
    if (u === objetivo) return camino
    visto.add(u)
    for (const sig of adj.get(u) ?? []) {
      if (visto.has(sig.to)) continue
      const r = dfs(sig.to, objetivo, camino.concat([sig.edge]))
      if (r) return r
    }
    return null
  }
  return dfs(a, b, [])
}

function componentesTrasQuitarRama(g: GrafoPeso, ramas: AristaPeso[], quitar: AristaPeso): Set<string> {
  const adj = new Map<string, string[]>()
  g.vertices.forEach((v) => adj.set(v, []))
  ramas.forEach((e) => {
    if (e.etiqueta === quitar.etiqueta) return
    adj.get(e.inicio)?.push(e.fin)
    adj.get(e.fin)?.push(e.inicio)
  })
  const compA = new Set<string>()
  const pila = [quitar.inicio]
  while (pila.length) {
    const u = pila.pop() as string
    if (compA.has(u)) continue
    compA.add(u)
    ;(adj.get(u) ?? []).forEach((w) => {
      if (!compA.has(w)) pila.push(w)
    })
  }
  return compA
}

// --- Combinaciones (para cortes minimales) ---
function combinaciones<T>(items: T[], k: number): T[][] {
  const out: T[][] = []
  const acc: T[] = []
  const rec = (start: number) => {
    if (acc.length === k) {
      out.push(acc.slice())
      return
    }
    for (let i = start; i < items.length; i += 1) {
      acc.push(items[i])
      rec(i + 1)
      acc.pop()
    }
  }
  rec(0)
  return out
}

function esSubconjunto(a: string[], b: string[]): boolean {
  const sb = new Set(b)
  return a.every((x) => sb.has(x))
}

function enumerarCortesMinimales(g: GrafoPeso): string[][] {
  if (!esConexo(g.vertices, g.aristas)) throw new Error('El grafo debe ser conexo para calcular cortes.')
  if (g.aristas.length > 15) throw new Error('Demasiadas aristas para la búsqueda exhaustiva (máximo 15).')
  const idxs = g.aristas.map((_, i) => i)
  const cortes: string[][] = []
  for (let k = 1; k <= g.aristas.length; k += 1) {
    for (const comb of combinaciones(idxs, k)) {
      const quitadas = new Set(comb)
      const restantes = g.aristas.filter((_, i) => !quitadas.has(i))
      if (componentesUnd(g.vertices, restantes) <= 1) continue
      const labels = comb.map((i) => g.aristas[i].etiqueta).sort()
      if (cortes.some((c) => esSubconjunto(c, labels))) continue
      cortes.push(labels)
    }
  }
  cortes.sort((a, b) => a.length - b.length || a.join('|').localeCompare(b.join('|')))
  return cortes
}

// --- Matriz binaria circuitos/cortes por etiqueta ---
function matrizBinaria(titulo: string, filas: string[][], etiquetas: string[], prefijo: string): MatrizResultado {
  return {
    titulo,
    filas: filas.map((_, i) => `${prefijo}${i + 1}`),
    columnas: etiquetas,
    celdas: filas.map((fila) => {
      const set = new Set(fila)
      return etiquetas.map((l) => (set.has(l) ? '1' : '0'))
    }),
  }
}

// --- Modo: distancias ---
function modoDistancias(g: GrafoPeso): SalidaMatriz {
  const { ids, dist, next } = floydConPesos(g)
  const n = ids.length

  const totals: number[] = []
  const ecc: number[] = []
  for (let i = 0; i < n; i += 1) {
    let sum = 0
    let mx = -1
    for (let j = 0; j < n; j += 1) {
      if (i === j) continue
      const v = dist[i][j]
      if (Number.isFinite(v)) {
        sum += v
        if (v > mx) mx = v
      }
    }
    totals[i] = sum
    ecc[i] = mx < 0 ? INF : mx
  }

  const eccFinitas = ecc.filter(Number.isFinite)
  const diametro = eccFinitas.length ? Math.max(...eccFinitas) : INF
  const radio = eccFinitas.length ? Math.min(...eccFinitas) : INF
  const centro: number[] = []
  ecc.forEach((v, i) => {
    if (v === radio) centro.push(i)
  })
  let medianaIdx = 0
  for (let i = 1; i < totals.length; i += 1) if (totals[i] < totals[medianaIdx]) medianaIdx = i
  const cintura = longitudCircuitoMasCorto(g)
  const centroLabel = centro.length === 2 ? 'Bicentro' : 'Centro'

  // Tabla: distancia + camino mínimo por cada par (i -> j).
  const columnas = ids.map((id) => `→ ${id}`)
  const filas = ids.map((origen) => `${origen}`)
  const celdas: string[][] = ids.map((_, i) =>
    ids.map((_, j) => {
      if (i === j) return '—'
      const v = dist[i][j]
      if (!Number.isFinite(v)) return '∞'
      const ruta = reconstruirRuta(i, j, next, ids)
      return ruta ? `${v}  (${ruta.join('→')})` : String(v)
    }),
  )

  const resumen = [
    `Diámetro: ${fmtInf(diametro)}`,
    `Radio: ${fmtInf(radio)}`,
    `${centroLabel}: {${centro.map((i) => ids[i]).join(', ')}}`,
    `Mediana: ${ids[medianaIdx] ?? '—'}`,
    `Cintura: ${cintura === null ? 'no existe circuito' : `${cintura} aristas`}`,
  ]

  const matrizDist: MatrizResultado = {
    titulo: 'Distancia mínima y camino (origen en filas)',
    filas,
    columnas,
    celdas,
  }

  return {
    resumen,
    matrices: [matrizDist],
    resaltarVertices: centro.map((i) => ids[i]),
  }
}

// --- Modo: circuitos ---
function modoCircuitos(g: GrafoPeso): SalidaMatriz {
  const circuitos = enumerarCircuitosSimples(g)
  const etiquetas = g.aristas.map((e) => e.etiqueta).sort()
  const resumen = circuitos.length
    ? circuitos.map((c, i) => `C${i + 1} = {${c.join(', ')}}`)
    : ['No se encontraron circuitos simples.']
  return {
    resumen,
    matrices: circuitos.length ? [matrizBinaria('Matriz de circuitos', circuitos, etiquetas, 'C')] : [],
  }
}

// --- Modo: circuitos fundamentales ---
function modoCircuitosFundamentales(g: GrafoPeso): SalidaMatriz {
  const t = kruskal(g)
  const etiquetas = g.aristas.map((e) => e.etiqueta).sort()
  const filas = t.cuerdas.map((c) => {
    const camino = caminoEnArbol(t.adjArbol, c.inicio, c.fin) ?? []
    return [c.etiqueta].concat(camino.map((e) => e.etiqueta))
  })
  const resumen = [
    `Cuerdas: {${t.cuerdas.map((e) => e.etiqueta).join(', ')}}`,
    `Nulidad (μ = m − n + 1): ${t.cuerdas.length}`,
    ...filas.map((r, i) => `CF${i + 1} = {${r.join(', ')}}`),
  ]
  return {
    resumen: filas.length ? resumen : ['No existen circuitos fundamentales (el grafo es un árbol).'],
    matrices: filas.length ? [matrizBinaria('Matriz de circuitos fundamentales', filas, etiquetas, 'CF')] : [],
    resaltarAristas: t.cuerdas.map((e) => e.etiqueta),
  }
}

// --- Modo: cortes ---
function modoCortes(g: GrafoPeso): SalidaMatriz {
  const cortes = enumerarCortesMinimales(g)
  const etiquetas = g.aristas.map((e) => e.etiqueta).sort()
  const resumen = cortes.length
    ? cortes.map((c, i) => `CC${i + 1} = {${c.join(', ')}}`)
    : ['No se encontraron conjuntos de corte.']
  return {
    resumen,
    matrices: cortes.length ? [matrizBinaria('Matriz de conjuntos de corte', cortes, etiquetas, 'CC')] : [],
  }
}

// --- Modo: cortes fundamentales ---
function modoCortesFundamentales(g: GrafoPeso): SalidaMatriz {
  const t = kruskal(g)
  const etiquetas = g.aristas.map((e) => e.etiqueta).sort()
  const filas = t.ramas.map((b) => {
    const compA = componentesTrasQuitarRama(g, t.ramas, b)
    const cuerdasCruce = t.cuerdas
      .filter((c) => compA.has(c.inicio) !== compA.has(c.fin))
      .map((c) => c.etiqueta)
    return [b.etiqueta].concat(cuerdasCruce)
  })
  const resumen = [
    `Ramas: {${t.ramas.map((e) => e.etiqueta).join(', ')}}`,
    `Rango (n − 1): ${t.ramas.length}`,
    ...filas.map((r, i) => `CCF${i + 1} = {${r.join(', ')}}`),
  ]
  return {
    resumen: filas.length ? resumen : ['No existen cortes fundamentales.'],
    matrices: filas.length ? [matrizBinaria('Matriz de conjuntos de corte fundamentales', filas, etiquetas, 'CCF')] : [],
    resaltarAristas: t.ramas.map((e) => e.etiqueta),
  }
}

/** Punto de entrada para los modos con peso. Valida conectividad primero. */
export function calcularMatrizPeso(g: GrafoPeso, modo: ModoPeso): SalidaMatriz {
  if (!g.vertices.length || !g.aristas.length) throw new Error('Ingrese vértices y aristas para operar.')
  if (!esConexo(g.vertices, g.aristas)) throw new Error('El grafo debe ser conexo para esta operación.')
  switch (modo) {
    case 'distancias':
      return modoDistancias(g)
    case 'circuitos':
      return modoCircuitos(g)
    case 'circuitosFundamentales':
      return modoCircuitosFundamentales(g)
    case 'cortes':
      return modoCortes(g)
    case 'cortesFundamentales':
      return modoCortesFundamentales(g)
    default:
      throw new Error('Modo no implementado.')
  }
}

// ===========================================================================
// B) GRAFOS SIN PESO
// ===========================================================================
export type ModoSimple = 'incidencia' | 'adyacencia'

export const DESCRIPCION_SIMPLE: Record<ModoSimple, string> = {
  incidencia: 'Relaciona vértices (filas) contra aristas (columnas). En grafos dirigidos usa +1 (sale) y −1 (entra).',
  adyacencia:
    'Genera la matriz de adyacencia de vértices y la matriz de adyacencia de aristas. En dirigidos ±1 indica reciprocidad.',
}

/** Signo de incidencia de la arista sobre el vértice (solo dirigido): +1 sale, −1 entra, 0 no incide. */
function signoIncidencia(e: AristaSimple, v: string): number {
  if (e.inicio === v) return 1
  if (e.fin === v) return -1
  return 0
}

/** Codifica reciprocidad en una sola celda (convención del simulador). */
function codificarSigno(tienePos: boolean, tieneNeg: boolean): string {
  if (tienePos && tieneNeg) return '±1'
  if (tienePos) return '1'
  if (tieneNeg) return '-1'
  return '0'
}

function matrizIncidencia(g: GrafoSimple): MatrizResultado {
  const filas = [...g.vertices]
  const columnas = g.aristas.map((e) => e.etiqueta)
  const celdas = filas.map((v) =>
    g.aristas.map((e) => {
      if (!g.dirigido) return e.inicio === v || e.fin === v ? '1' : '0'
      const s = signoIncidencia(e, v)
      return s === 1 ? '1' : s === -1 ? '-1' : '0'
    }),
  )
  return { titulo: 'Matriz de incidencia', filas, columnas, celdas }
}

function matrizAdyacenciaVertices(g: GrafoSimple): MatrizResultado {
  const filas = [...g.vertices]
  const celdas = filas.map((a, i) =>
    filas.map((b, j) => {
      if (i === j) return '0'
      if (!g.dirigido) {
        const k = claveUnd(a, b)
        return g.aristas.some((e) => claveUnd(e.inicio, e.fin) === k) ? '1' : '0'
      }
      const hasOut = g.aristas.some((e) => e.inicio === a && e.fin === b)
      const hasIn = g.aristas.some((e) => e.inicio === b && e.fin === a)
      return codificarSigno(hasOut, hasIn)
    }),
  )
  return { titulo: 'Matriz de adyacencia de vértices', filas, columnas: filas, celdas }
}

function matrizAdyacenciaAristas(g: GrafoSimple): MatrizResultado {
  const labels = g.aristas.map((e) => e.etiqueta)
  const celdas = g.aristas.map((a, i) =>
    g.aristas.map((b, j) => {
      if (i === j) return '0'
      const compartidos: string[] = []
      if (a.inicio === b.inicio || a.inicio === b.fin) compartidos.push(a.inicio)
      if (a.fin === b.inicio || a.fin === b.fin) compartidos.push(a.fin)
      if (!compartidos.length) return '0'
      if (!g.dirigido) return '1'
      let pos = false
      let neg = false
      let mixto = false
      compartidos.forEach((v) => {
        const sa = signoIncidencia(a, v)
        const sb = signoIncidencia(b, v)
        if (sa === 1 && sb === 1) pos = true
        else if (sa === -1 && sb === -1) neg = true
        else if ((sa === 1 && sb === -1) || (sa === -1 && sb === 1)) mixto = true
      })
      if (mixto) return '±1'
      return codificarSigno(pos, neg)
    }),
  )
  return { titulo: 'Matriz de adyacencia de aristas', filas: labels, columnas: labels, celdas }
}

/** Punto de entrada para los modos sin peso. Valida conectividad primero. */
export function calcularMatrizSimple(g: GrafoSimple, modo: ModoSimple): SalidaMatriz {
  if (!g.vertices.length || !g.aristas.length) throw new Error('Ingrese vértices y aristas para operar.')
  if (!esConexo(g.vertices, g.aristas)) throw new Error('El grafo debe ser conexo para esta operación.')
  if (modo === 'incidencia') {
    return { resumen: [], matrices: [matrizIncidencia(g)] }
  }
  return {
    resumen: [],
    matrices: [matrizAdyacenciaVertices(g), matrizAdyacenciaAristas(g)],
  }
}

// ===========================================================================
// Notación de conjuntos G = (S, A) para la UI
// ===========================================================================
export function notacionPeso(g: GrafoPeso): { s: string; a: string; donde: string } {
  return {
    s: `{${g.vertices.join(', ')}}`,
    a: `{${g.aristas.map((e) => e.etiqueta).join(', ')}}`,
    donde: g.aristas.map((e) => `${e.etiqueta}=${e.peso}`).join(', '),
  }
}

export function notacionSimple(g: GrafoSimple): { s: string; a: string; donde: string } {
  const flecha = g.dirigido ? '→' : '—'
  return {
    s: `{${g.vertices.join(', ')}}`,
    a: `{${g.aristas.map((e) => e.etiqueta).join(', ')}}`,
    donde: g.aristas.map((e) => `${e.etiqueta}: ${e.inicio}${flecha}${e.fin}`).join(', '),
  }
}
