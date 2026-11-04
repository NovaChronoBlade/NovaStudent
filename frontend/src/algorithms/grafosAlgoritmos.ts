/**
 * Algoritmos de grafos dirigidos ponderados — lógica pura (sin UI, sin DOM, sin D3).
 *
 * Portado y CORREGIDO desde el prototipo `camilo/grafos/algoritmos/*.js`.
 *
 * Modelo de datos (independiente de la visualización):
 *   - Grafo dirigido: `{ vertices: string[], aristas: AristaDir[] }`.
 *   - `AristaDir = { inicio, fin, peso }` interpretada SIEMPRE como dirigida (inicio -> fin).
 *
 * Correcciones respecto al prototipo:
 *   - Función Ordinal: orden topológico de Kahn con desempate DETERMINISTA por
 *     orden de inserción + id (ya no depende de coordenadas x/y del DOM).
 *   - Bellman y Dijkstra: fuente y destino son PARÁMETROS EXPLÍCITOS (opcionales),
 *     ya no se derivan del ordinal (lo que daba resultados sin sentido con ciclos).
 *   - Floyd: ahora reconstruye los CAMINOS mínimos (matriz `next`), no solo distancias.
 *   - Bellman: implementación real de Bellman-Ford con detección de ciclo negativo,
 *     conservando además el etiquetado λ por vértice que mostraba el prototipo.
 */

// ---------------------------------------------------------------------------
// Tipos
// ---------------------------------------------------------------------------
export interface AristaDir {
  inicio: string
  fin: string
  peso: number
}

export interface GrafoDir {
  vertices: string[]
  aristas: AristaDir[]
}

export function grafoDirVacio(): GrafoDir {
  return { vertices: [], aristas: [] }
}

export function clonarGrafoDir(g: GrafoDir): GrafoDir {
  return { vertices: [...g.vertices], aristas: g.aristas.map((a) => ({ ...a })) }
}

const INF = Number.POSITIVE_INFINITY

// ---------------------------------------------------------------------------
// Utilidades base
// ---------------------------------------------------------------------------
export function norm(v: string | undefined | null): string {
  return (v ?? '').toString().trim()
}

export function claveDir(a: string, b: string): string {
  return `${norm(a)}->${norm(b)}`
}

export function existeVerticeDir(g: GrafoDir, v: string): boolean {
  return g.vertices.includes(v)
}

export function existeAristaDir(g: GrafoDir, inicio: string, fin: string): boolean {
  const k = claveDir(inicio, fin)
  return g.aristas.some((e) => claveDir(e.inicio, e.fin) === k)
}

/** Siguiente nombre de vértice libre: A, B, … Z, A1, B1, … */
export function siguienteVerticeDir(g: GrafoDir): string {
  const usados = new Set(g.vertices)
  let ciclo = 0
  for (;;) {
    for (let i = 0; i < 26; i += 1) {
      const letra = String.fromCharCode(65 + i)
      const nombre = ciclo === 0 ? letra : `${letra}${ciclo}`
      if (!usados.has(nombre)) return nombre
    }
    ciclo += 1
  }
}

// ---------------------------------------------------------------------------
// Edición (mutan un clon en la UI)
// ---------------------------------------------------------------------------
export function agregarVerticeDir(g: GrafoDir, nombre?: string): string {
  const n = norm(nombre) || siguienteVerticeDir(g)
  if (existeVerticeDir(g, n)) throw new Error('El vértice ya existe.')
  g.vertices.push(n)
  return n
}

export function eliminarVerticeDir(g: GrafoDir, nombre: string): void {
  const n = norm(nombre)
  if (!n) throw new Error('Ingrese el vértice a eliminar.')
  if (!existeVerticeDir(g, n)) throw new Error('El vértice no existe.')
  g.vertices = g.vertices.filter((v) => v !== n)
  g.aristas = g.aristas.filter((a) => a.inicio !== n && a.fin !== n)
}

export function agregarAristaDir(g: GrafoDir, inicio: string, fin: string, peso: number): void {
  const u = norm(inicio)
  const v = norm(fin)
  if (!u || !v) throw new Error('Seleccione los vértices de inicio y fin.')
  if (!existeVerticeDir(g, u) || !existeVerticeDir(g, v)) throw new Error('Los vértices de la arista deben existir.')
  if (u === v) throw new Error('No se permiten lazos en esta simulación.')
  if (!Number.isFinite(peso) || peso <= 0) throw new Error('El peso debe ser numérico y positivo.')
  if (existeAristaDir(g, u, v)) throw new Error('La arista dirigida ya existe.')
  g.aristas.push({ inicio: u, fin: v, peso })
}

export function eliminarAristaDir(g: GrafoDir, inicio: string, fin: string): void {
  const k = claveDir(inicio, fin)
  const antes = g.aristas.length
  g.aristas = g.aristas.filter((e) => claveDir(e.inicio, e.fin) !== k)
  if (antes === g.aristas.length) throw new Error('La arista dirigida no existe.')
}

// ---------------------------------------------------------------------------
// Conectividad (débil) e incidencias
// ---------------------------------------------------------------------------
export function esDebilmenteConexo(g: GrafoDir): boolean {
  if (!g.vertices.length) return false
  const adj = new Map<string, string[]>()
  g.vertices.forEach((v) => adj.set(v, []))
  g.aristas.forEach((e) => {
    adj.get(e.inicio)?.push(e.fin)
    adj.get(e.fin)?.push(e.inicio)
  })
  const visto = new Set<string>()
  const pila = [g.vertices[0]]
  while (pila.length) {
    const u = pila.pop() as string
    if (visto.has(u)) continue
    visto.add(u)
    ;(adj.get(u) ?? []).forEach((w) => {
      if (!visto.has(w)) pila.push(w)
    })
  }
  return visto.size === g.vertices.length
}

function salientes(g: GrafoDir, id: string): AristaDir[] {
  return g.aristas.filter((e) => e.inicio === id)
}

// ---------------------------------------------------------------------------
// 1) Función Ordinal — orden topológico de Kahn (determinista)
// ---------------------------------------------------------------------------
export interface ResultadoOrdinal {
  /** true si el grafo tiene al menos un circuito (no se pudo ordenar del todo). */
  tieneCiclo: boolean
  /** Orden topológico: lista de vértices en orden de nivel. */
  orden: string[]
  /** Mapa vértice -> número ordinal (1-indexado). */
  mapa: Record<string, number>
}

/**
 * Orden topológico de Kahn con desempate determinista por ORDEN DE INSERCIÓN
 * del vértice y luego por id. Si quedan vértices sin asignar, hay un circuito
 * y los restantes se anexan en su orden de inserción (etiquetado parcial).
 */
export function funcionOrdinal(g: GrafoDir): ResultadoOrdinal {
  const posicion = new Map<string, number>()
  g.vertices.forEach((v, i) => posicion.set(v, i))

  const inDeg = new Map<string, number>()
  const adj = new Map<string, string[]>()
  g.vertices.forEach((v) => {
    inDeg.set(v, 0)
    adj.set(v, [])
  })
  g.aristas.forEach((e) => {
    if (!inDeg.has(e.inicio) || !inDeg.has(e.fin)) return
    inDeg.set(e.fin, (inDeg.get(e.fin) as number) + 1)
    adj.get(e.inicio)?.push(e.fin)
  })

  const porInsercion = (a: string, b: string) => {
    const pa = posicion.get(a) ?? 0
    const pb = posicion.get(b) ?? 0
    if (pa !== pb) return pa - pb
    return a.localeCompare(b)
  }

  const pendientes = g.vertices.filter((v) => (inDeg.get(v) as number) === 0)
  const asignados = new Set<string>()
  const orden: string[] = []

  while (pendientes.length) {
    pendientes.sort(porInsercion)
    const u = pendientes.shift() as string
    if (asignados.has(u)) continue
    asignados.add(u)
    orden.push(u)
    ;(adj.get(u) ?? []).forEach((v) => {
      if (asignados.has(v)) return
      inDeg.set(v, (inDeg.get(v) as number) - 1)
      if ((inDeg.get(v) as number) === 0 && pendientes.indexOf(v) === -1) pendientes.push(v)
    })
  }

  const tieneCiclo = orden.length !== g.vertices.length
  // Anexar los vértices atrapados en circuitos (orden de inserción) para etiquetar todos.
  if (tieneCiclo) {
    g.vertices.filter((v) => !asignados.has(v)).forEach((v) => orden.push(v))
  }

  const mapa: Record<string, number> = {}
  orden.forEach((id, i) => {
    mapa[id] = i + 1
  })
  return { tieneCiclo, orden, mapa }
}

// ---------------------------------------------------------------------------
// Fuente / destino por defecto a partir del ordinal
// ---------------------------------------------------------------------------
function resolverFuenteDestino(
  g: GrafoDir,
  ord: ResultadoOrdinal,
  fuente?: string,
  destino?: string,
): { fuente: string; destino: string } {
  const f = norm(fuente) || ord.orden[0]
  const d = norm(destino) || ord.orden[ord.orden.length - 1]
  if (!f || !existeVerticeDir(g, f)) throw new Error('La fuente no es un vértice válido.')
  if (!d || !existeVerticeDir(g, d)) throw new Error('El destino no es un vértice válido.')
  return { fuente: f, destino: d }
}

function reconstruirCamino(
  pred: Record<string, string | null>,
  fuente: string,
  destino: string,
): { nodos: string[]; aristas: Array<{ inicio: string; fin: string }> } | null {
  const nodos: string[] = [destino]
  const aristas: Array<{ inicio: string; fin: string }> = []
  let cursor = destino
  let guard = 0
  while (cursor !== fuente) {
    const padre = pred[cursor]
    if (padre == null) return null
    aristas.unshift({ inicio: padre, fin: cursor })
    nodos.unshift(padre)
    cursor = padre
    if (++guard > Object.keys(pred).length + 1) return null
  }
  return { nodos, aristas }
}

// ---------------------------------------------------------------------------
// 2) Bellman-Ford — mínimo camino desde una fuente (detecta ciclo negativo)
// ---------------------------------------------------------------------------
export interface ResultadoBellman {
  fuente: string
  destino: string
  ordinal: ResultadoOrdinal
  /** Distancia mínima (λ) desde la fuente a cada vértice. */
  dist: Record<string, number>
  /** Predecesor de cada vértice en el árbol de caminos mínimos. */
  pred: Record<string, string | null>
  /** Nodos y aristas del camino fuente -> destino (null si inalcanzable). */
  camino: { nodos: string[]; aristas: Array<{ inicio: string; fin: string }> } | null
  tieneCicloNegativo: boolean
}

/**
 * Bellman-Ford clásico: relaja todas las aristas |V|-1 veces y detecta ciclos
 * negativos con una pasada extra. Los pesos de esta simulación son positivos,
 * pero el algoritmo queda correcto en el caso general.
 */
export function bellman(g: GrafoDir, fuente?: string, destino?: string): ResultadoBellman {
  const ord = funcionOrdinal(g)
  const { fuente: f, destino: d } = resolverFuenteDestino(g, ord, fuente, destino)

  const dist: Record<string, number> = {}
  const pred: Record<string, string | null> = {}
  g.vertices.forEach((v) => {
    dist[v] = INF
    pred[v] = null
  })
  dist[f] = 0

  for (let iter = 0; iter < g.vertices.length - 1; iter += 1) {
    let cambio = false
    for (const e of g.aristas) {
      if (!Number.isFinite(dist[e.inicio])) continue
      const cand = dist[e.inicio] + e.peso
      if (cand < dist[e.fin]) {
        dist[e.fin] = cand
        pred[e.fin] = e.inicio
        cambio = true
      }
    }
    if (!cambio) break
  }

  let tieneCicloNegativo = false
  for (const e of g.aristas) {
    if (Number.isFinite(dist[e.inicio]) && dist[e.inicio] + e.peso < dist[e.fin]) {
      tieneCicloNegativo = true
      break
    }
  }

  const camino = tieneCicloNegativo ? null : reconstruirCamino(pred, f, d)
  return { fuente: f, destino: d, ordinal: ord, dist, pred, camino, tieneCicloNegativo }
}

// ---------------------------------------------------------------------------
// 3) Dijkstra — mínimo camino con etiquetas temporales / permanentes
// ---------------------------------------------------------------------------
export interface EtiquetaDijkstra {
  /** Valor de distancia candidato registrado. */
  valor: number
  /** Predecesor (por ordinal o id) que generó la etiqueta. */
  desde: string
}

export interface ResultadoDijkstra {
  fuente: string
  destino: string
  ordinal: ResultadoOrdinal
  dist: Record<string, number>
  pred: Record<string, string | null>
  /** true cuando la etiqueta de un vértice quedó fija (definitiva). */
  fijo: Record<string, boolean>
  /** Historial de etiquetas temporales por vértice (para mostrar el proceso). */
  etiquetas: Record<string, EtiquetaDijkstra[]>
  camino: { nodos: string[]; aristas: Array<{ inicio: string; fin: string }> } | null
}

/**
 * Dijkstra con selección del mínimo no fijado. Requiere pesos no negativos
 * (garantizado por `agregarAristaDir`). Registra las etiquetas temporales de
 * cada vértice para poder animar/mostrar el proceso en la UI.
 */
export function dijkstra(g: GrafoDir, fuente?: string, destino?: string): ResultadoDijkstra {
  const ord = funcionOrdinal(g)
  const { fuente: f, destino: d } = resolverFuenteDestino(g, ord, fuente, destino)

  const dist: Record<string, number> = {}
  const pred: Record<string, string | null> = {}
  const fijo: Record<string, boolean> = {}
  const etiquetas: Record<string, EtiquetaDijkstra[]> = {}
  g.vertices.forEach((v) => {
    dist[v] = INF
    pred[v] = null
    fijo[v] = false
    etiquetas[v] = []
  })
  dist[f] = 0
  fijo[f] = true

  let activo: string | null = f
  while (activo) {
    const cur: string = activo
    salientes(g, cur).forEach((e) => {
      if (fijo[e.fin]) return
      const cand = dist[cur] + e.peso
      etiquetas[e.fin].push({ valor: cand, desde: cur })
      if (cand < dist[e.fin]) {
        dist[e.fin] = cand
        pred[e.fin] = cur
      }
    })

    let next: string | null = null
    g.vertices.forEach((v) => {
      if (fijo[v] || !Number.isFinite(dist[v])) return
      if (next === null || dist[v] < dist[next] || (dist[v] === dist[next] && v.localeCompare(next) < 0)) {
        next = v
      }
    })
    if (next === null) break
    fijo[next] = true
    activo = next
  }

  const camino = reconstruirCamino(pred, f, d)
  return { fuente: f, destino: d, ordinal: ord, dist, pred, fijo, etiquetas, camino }
}

// ---------------------------------------------------------------------------
// 4) Floyd-Warshall — todos los pares (con reconstrucción de caminos)
// ---------------------------------------------------------------------------
export interface SnapshotFloyd {
  /** Nombre del paso: "Matriz inicial", "J=1", "J=2", … */
  nombre: string
  /** Copia de la matriz de distancias en ese paso (INF = sin camino). */
  valores: number[][]
}

export interface ResultadoFloyd {
  /** Vértices en el orden usado para filas/columnas (orden ordinal). */
  ids: string[]
  /** Etiquetas de fila/columna (ordinal de cada vértice). */
  etiquetas: string[]
  /** Matriz de distancias final. */
  dist: number[][]
  /** Instantáneas de la matriz tras cada pivote J. */
  pasos: SnapshotFloyd[]
  ordinal: ResultadoOrdinal
  /** Reconstruye el camino mínimo entre dos vértices (por id). */
  camino: (origen: string, fin: string) => string[] | null
}

function clonarMatriz(m: number[][]): number[][] {
  return m.map((fila) => fila.slice())
}

export function floyd(g: GrafoDir): ResultadoFloyd {
  const ord = funcionOrdinal(g)
  const ids = ord.orden.length === g.vertices.length ? ord.orden : [...g.vertices]
  const idx = new Map<string, number>()
  ids.forEach((id, i) => idx.set(id, i))
  const n = ids.length

  const d: number[][] = []
  const next: Array<Array<number | null>> = []
  for (let i = 0; i < n; i += 1) {
    d[i] = []
    next[i] = []
    for (let k = 0; k < n; k += 1) {
      d[i][k] = i === k ? 0 : INF
      next[i][k] = i === k ? i : null
    }
  }
  g.aristas.forEach((e) => {
    const i = idx.get(e.inicio)
    const k = idx.get(e.fin)
    if (i === undefined || k === undefined) return
    if (e.peso < d[i][k]) {
      d[i][k] = e.peso
      next[i][k] = k
    }
  })

  const pasos: SnapshotFloyd[] = [{ nombre: 'Matriz inicial', valores: clonarMatriz(d) }]
  for (let j = 0; j < n; j += 1) {
    for (let i = 0; i < n; i += 1) {
      for (let k = 0; k < n; k += 1) {
        if (!Number.isFinite(d[i][j]) || !Number.isFinite(d[j][k])) continue
        const cand = d[i][j] + d[j][k]
        if (cand < d[i][k]) {
          d[i][k] = cand
          next[i][k] = next[i][j]
        }
      }
    }
    pasos.push({ nombre: `J=${j + 1}`, valores: clonarMatriz(d) })
  }

  const camino = (origen: string, fin: string): string[] | null => {
    const i = idx.get(origen)
    const k = idx.get(fin)
    if (i === undefined || k === undefined || next[i][k] === null) return null
    const ruta = [ids[i]]
    let u = i
    let guard = 0
    while (u !== k) {
      const sig = next[u][k]
      if (sig === null) return null
      u = sig
      ruta.push(ids[u])
      if (++guard > n + 1) return null
    }
    return ruta
  }

  const etiquetas = ids.map((id) => String(ord.mapa[id] ?? '?'))
  return { ids, etiquetas, dist: d, pasos, ordinal: ord, camino }
}
