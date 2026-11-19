/**
 * Guardar / Cargar del tema Conjuntos — compatible con el JSON del prototipo
 * `camilo/grafos/conjuntos` (dominancia.js / independencia.js / pareamiento.js).
 *
 * Formato de camilo:
 *   {
 *     "tipo": "conjuntos_grafo",
 *     "vertices": [ { "id": "A", "x": 80, "y": 80 }, ... ],
 *     "aristas":  [ { "nombre": "e1", "inicio": "A", "fin": "B" }, ... ]
 *   }
 *
 * La carga es LENIENTE igual que el prototipo: acepta vértices como strings u
 * objetos (`id|nombre|name|vertice`), aristas con `inicio/fin` o
 * `source/target/from/to/origen/destino/v1/v2`, y payloads anidados en
 * `data` / `grafo` / `g1`. Descarta duplicados y lazos, y conserva posiciones
 * cuando vienen en el archivo.
 */
import { claveArista, type Arista, type Grafo } from './grafosOperaciones'

export type Posiciones = Record<string, { x: number; y: number }>

export interface GrafoConPosiciones {
  grafo: Grafo
  posiciones: Posiciones
}

const FORMATO = 'conjuntos_grafo'

function norm(v: unknown): string {
  return (v ?? '').toString().trim()
}

function nextVertexPosition(index: number): { x: number; y: number } {
  const col = index % 5
  const row = Math.floor(index / 5)
  return { x: 80 + col * 95, y: 80 + row * 78 }
}

// ---------------------------------------------------------------------------
// Guardar
// ---------------------------------------------------------------------------
/** Serializa el grafo (con posiciones) al formato `conjuntos_grafo` de camilo. */
export function crearArchivoConjuntos(grafo: Grafo, posiciones: Posiciones): string {
  const payload = {
    tipo: FORMATO,
    vertices: grafo.vertices.map((id, i) => {
      const p = posiciones[id] ?? nextVertexPosition(i)
      return { id, x: p.x, y: p.y }
    }),
    aristas: grafo.aristas.map((a) => ({ nombre: a.nombre, inicio: a.inicio, fin: a.fin })),
  }
  return JSON.stringify(payload, null, 2)
}

/** Descarga el grafo como archivo .json (Blob + enlace oculto, sin plugins de Tauri). */
export function descargarArchivoConjuntos(grafo: Grafo, posiciones: Posiciones, nombre = 'conjuntos_grafo.json'): void {
  const blob = new Blob([crearArchivoConjuntos(grafo, posiciones)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nombre
  a.click()
  URL.revokeObjectURL(url)
}

// ---------------------------------------------------------------------------
// Cargar (lenient, igual que el prototipo)
// ---------------------------------------------------------------------------
type Raw = Record<string, unknown>

function esObjeto(v: unknown): v is Raw {
  return typeof v === 'object' && v !== null
}

function parseVertice(raw: unknown): { id: string; x: number; y: number } {
  if (typeof raw === 'string') return { id: norm(raw), x: NaN, y: NaN }
  if (!esObjeto(raw)) return { id: '', x: NaN, y: NaN }
  return {
    id: norm(raw.id ?? raw.nombre ?? raw.name ?? raw.vertice),
    x: Number(raw.x),
    y: Number(raw.y),
  }
}

function parseArista(raw: unknown): Arista | null {
  if (!esObjeto(raw)) return null
  let inicio: string
  let fin: string
  if (raw.inicio != null || raw.fin != null) {
    inicio = norm(raw.inicio)
    fin = norm(raw.fin)
  } else {
    inicio = norm(raw.source ?? raw.from ?? raw.origen ?? raw.v1)
    fin = norm(raw.target ?? raw.to ?? raw.destino ?? raw.v2)
  }
  const nombre = norm(raw.nombre ?? raw.name ?? raw.id ?? raw.etiqueta ?? inicio + fin)
  if (!inicio || !fin || inicio === fin) return null
  return { nombre: nombre || inicio + fin, inicio, fin }
}

function normalizarPayload(data: unknown): Raw {
  let payload: Raw = esObjeto(data) ? data : {}
  if (esObjeto(payload.data)) payload = payload.data
  if (esObjeto(payload.grafo)) payload = payload.grafo
  if (esObjeto(payload.g1) && Array.isArray((payload.g1 as Raw).vertices)) payload = payload.g1 as Raw
  return payload
}

export interface ResultadoCarga {
  ok: boolean
  mensaje: string
  datos?: GrafoConPosiciones
}

/** Parsea texto JSON a un grafo (con posiciones). No lanza: devuelve ok/mensaje. */
export function parsearArchivoConjuntos(texto: string): ResultadoCarga {
  let data: unknown
  try {
    data = JSON.parse(texto)
  } catch (e) {
    return { ok: false, mensaje: `Archivo JSON inválido: ${(e as Error).message}` }
  }

  const payload = normalizarPayload(data)
  const rawVertices = Array.isArray(payload.vertices)
    ? payload.vertices
    : Array.isArray(payload.nodos)
      ? payload.nodos
      : []

  const vertices: string[] = []
  const posiciones: Posiciones = {}
  rawVertices.forEach((v) => {
    const parsed = parseVertice(v)
    if (!parsed.id || vertices.includes(parsed.id)) return
    const idx = vertices.length
    const base = nextVertexPosition(idx)
    posiciones[parsed.id] = {
      x: Number.isFinite(parsed.x) ? parsed.x : base.x,
      y: Number.isFinite(parsed.y) ? parsed.y : base.y,
    }
    vertices.push(parsed.id)
  })

  const rawAristas = Array.isArray(payload.aristas)
    ? payload.aristas
    : Array.isArray(payload.edges)
      ? payload.edges
      : []

  const aristas: Arista[] = []
  const clavesVistas = new Set<string>()
  const nombresVistos = new Set<string>()
  const verticeSet = new Set(vertices)
  rawAristas.forEach((a) => {
    const arista = parseArista(a)
    if (!arista) return
    if (!verticeSet.has(arista.inicio) || !verticeSet.has(arista.fin)) return
    const clave = claveArista(arista.inicio, arista.fin)
    if (clavesVistas.has(clave)) return
    // Evita nombres duplicados que romperían la edición posterior.
    let nombre = arista.nombre
    let i = 2
    while (nombresVistos.has(nombre)) nombre = `${arista.nombre}_${i++}`
    clavesVistas.add(clave)
    nombresVistos.add(nombre)
    aristas.push({ ...arista, nombre })
  })

  if (!vertices.length) {
    return { ok: false, mensaje: 'El archivo no contiene vértices válidos.' }
  }

  const avisoTipo =
    norm(payload.tipo) && norm(payload.tipo) !== FORMATO
      ? ` (tipo «${norm(payload.tipo)}», se interpretó como grafo de conjuntos)`
      : ''

  return {
    ok: true,
    mensaje: `Estructura cargada: ${vertices.length} vértices, ${aristas.length} aristas${avisoTipo}.`,
    datos: { grafo: { vertices, aristas }, posiciones },
  }
}

/** Lee un File (selector) y devuelve el grafo parseado. */
export function leerArchivoConjuntos(file: File): Promise<ResultadoCarga> {
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = () => resolve(parsearArchivoConjuntos(String(reader.result ?? '')))
    reader.onerror = () => resolve({ ok: false, mensaje: 'No se pudo leer el archivo.' })
    reader.readAsText(file)
  })
}
