import type { EditorGrafo, Posiciones } from '../components/grafos/InteractiveDirectedGraphEditor'
import type { Grafo } from './grafosOperaciones'
import { centroArbol } from './grafosAnalisis'

export interface EntradaGrafo {
  grafo: EditorGrafo
  posiciones: Posiciones
  dirigido: boolean
  ponderado: boolean
}

export interface DestinoGrafo {
  dirigido: boolean | 'cualquiera'
  ponderado: boolean
  pesoMinimo?: number
  admiteMultigrafo?: boolean
  requiereArbol?: boolean
}

type Objeto = Record<string, unknown>
const FORMATO = 'novastudent-grafo'
const VERSION = 1

export function aGrafoEditor(grafo: Grafo): EditorGrafo {
  return { vertices: grafo.vertices, aristas: grafo.aristas.map(({ nombre, ...a }) => ({ ...a, id: nombre })) }
}

export function aGrafoOperaciones(grafo: EditorGrafo): Grafo {
  return { vertices: grafo.vertices, aristas: grafo.aristas.map(({ id, inicio, fin }) => ({ nombre: id, inicio, fin })) }
}

function objeto(valor: unknown): Objeto | undefined {
  return valor && typeof valor === 'object' && !Array.isArray(valor) ? valor as Objeto : undefined
}

function nombre(valor: unknown): string | undefined {
  return typeof valor === 'string' && valor.trim() ? valor : undefined
}

function coordenadas(valor: unknown) {
  const punto = objeto(valor)
  const x = punto?.x
  const y = punto?.y
  return typeof x === 'number' && typeof y === 'number' && Number.isFinite(x) && Number.isFinite(y) ? { x, y } : undefined
}

function posicionInicial(i: number) {
  return { x: 90 + (i % 5) * 120, y: 70 + Math.floor(i / 5) * 110 }
}

function identificador(valor: unknown) {
  if (typeof valor === 'number' && Number.isFinite(valor)) return String(valor)
  const campos = objeto(valor)
  return nombre(valor) ?? nombre(campos?.id ?? campos?.nombre ?? campos?.name ?? campos?.vertice)
}

function aristaAntigua(raw: unknown, ponderada: boolean): Objeto | undefined {
  return Array.isArray(raw)
    ? { inicio: raw[0], fin: raw[1], peso: ponderada ? raw[2] : undefined, etiqueta: ponderada ? raw[3] : raw[2] }
    : objeto(raw)
}

function leerEntrada(raw: unknown, versionado: boolean, tipoRaiz?: string): EntradaGrafo {
  const datos = objeto(raw)
  const vertices = datos?.vertices ?? (versionado ? undefined : datos?.nodos)
  const aristas = datos?.aristas ?? (versionado ? undefined : datos?.edges)
  if (!Array.isArray(vertices) || !Array.isArray(aristas)) throw new Error('El archivo debe contener vértices y aristas.')
  const posiciones = objeto(datos?.posiciones)
  const ids = new Set<string>()
  const puntos = new Map<string, { x: number; y: number }>()
  for (const [i, vertice] of vertices.entries()) {
    const id = versionado ? nombre(objeto(vertice)?.id) : identificador(vertice)
    if (!id || ids.has(id)) throw new Error('Hay vértices inválidos o repetidos.')
    const punto = coordenadas(vertice) ?? coordenadas(posiciones && Object.hasOwn(posiciones, id) ? posiciones[id] : null)
    if (versionado && !punto) throw new Error('Cada vértice debe tener coordenadas válidas.')
    ids.add(id)
    puntos.set(id, punto ?? posicionInicial(i))
  }
  const tipo = nombre(datos?.tipo) ?? tipoRaiz
  const dirigido = versionado ? datos?.dirigido : datos?.dirigido ?? datos?.isDirected ??
    ['bellman_grafo', 'dijkstra_grafo', 'floyd_grafo', 'funcion_ordinal_grafo'].includes(tipo ?? '')
  const ordinalAntiguo = !versionado && tipo === 'funcion_ordinal_grafo'
  const ponderado = versionado ? datos?.ponderado : datos?.ponderado ?? (!ordinalAntiguo &&
    (['bellman_grafo', 'dijkstra_grafo', 'floyd_grafo', 'matrices_grafo', 'aem_grafo', 'distancia_arboles'].includes(tipo ?? '') ||
      aristas.some(a => objeto(a)?.peso != null || objeto(a)?.weight != null)))
  if (typeof dirigido !== 'boolean' || typeof ponderado !== 'boolean') throw new Error('Faltan los indicadores de dirección o peso.')
  const etiquetas = new Set<string>()
  const enlaces = aristas.map((raw, i) => {
    const a = versionado ? objeto(raw) : aristaAntigua(raw, ponderado)
    const inicio = versionado ? nombre(a?.inicio) : identificador(a?.inicio ?? a?.source ?? a?.from ?? a?.origen ?? a?.v1)
    const fin = versionado ? nombre(a?.fin) : identificador(a?.fin ?? a?.target ?? a?.to ?? a?.destino ?? a?.v2)
    if (!inicio || !fin || !ids.has(inicio) || !ids.has(fin)) throw new Error('Hay aristas con extremos desconocidos.')
    const base = versionado ? nombre(a?.id) : identificador(a?.nombre ?? a?.id ?? a?.etiqueta ?? a?.name ?? a?.label) ?? `a${i + 1}`
    if (!base || (versionado && etiquetas.has(base))) throw new Error('Hay aristas con identificadores inválidos o repetidos.')
    let id = base
    let sufijo = 2
    while (etiquetas.has(id)) id = `${base}_${sufijo++}`
    etiquetas.add(id)
    const valor = a?.peso ?? (!versionado ? a?.weight : undefined)
    if (!ponderado && valor != null && !ordinalAntiguo) throw new Error('El archivo declara un grafo sin peso, pero contiene pesos.')
    if (!ponderado) return { id, inicio, fin }
    const peso = !versionado && typeof valor === 'string' && valor.trim() ? Number(valor) : valor
    if (typeof peso !== 'number' || !Number.isFinite(peso)) throw new Error('Cada arista ponderada debe tener un peso numérico finito.')
    return { id, inicio, fin, peso }
  })
  return { grafo: { vertices: [...ids], aristas: enlaces }, posiciones: Object.fromEntries(puntos), dirigido, ponderado }
}

export function leerArchivoGrafos(texto: string): EntradaGrafo[] {
  let datos: Objeto | undefined
  try {
    datos = objeto(JSON.parse(texto))
  } catch {
    throw new Error('El archivo no contiene JSON válido.')
  }
  if (!datos) throw new Error('Archivo de grafos inválido.')
  if ('formato' in datos) {
    if (datos.formato !== FORMATO || datos.version !== VERSION) throw new Error('Formato o versión de archivo incompatible.')
    if (!Array.isArray(datos.grafos) || datos.grafos.length < 1 || datos.grafos.length > 2) throw new Error('El archivo debe contener uno o dos grafos.')
    return datos.grafos.map(entrada => leerEntrada(entrada, true))
  }
  const tipo = nombre(datos.tipo) ?? nombre(datos.tipo_archivo)
  datos = objeto(datos.data) ?? datos
  if ('t1' in datos || 't2' in datos || ('g1' in datos && 'g2' in datos)) {
    return [datos.t1 ?? datos.g1, datos.t2 ?? datos.g2].map(entrada => leerEntrada(entrada, false, tipo))
  }
  return [leerEntrada(datos.grafo ?? datos.g1 ?? datos, false, tipo)]
}

export function crearArchivoGrafos(entradas: EntradaGrafo[], origen: string): string {
  return JSON.stringify({
    formato: FORMATO,
    version: VERSION,
    origen,
    grafos: entradas.map(({ grafo, posiciones, dirigido, ponderado }) => ({
      dirigido,
      ponderado,
      vertices: grafo.vertices.map((id, i) => ({
        id,
        ...(coordenadas(Object.hasOwn(posiciones, id) ? posiciones[id] : null) ?? posicionInicial(i)),
      })),
      aristas: grafo.aristas.map(({ id, inicio, fin, peso }) =>
        ponderado ? { id, inicio, fin, peso } : { id, inicio, fin }),
    })),
  }, null, 2)
}

export function prepararCarga(entrada: EntradaGrafo, destino: DestinoGrafo) {
  const dirigido = destino.dirigido === 'cualquiera' ? entrada.dirigido : destino.dirigido
  const ponderado = destino.ponderado
  const cambios: string[] = []
  if (dirigido !== entrada.dirigido) {
    cambios.push(dirigido ? 'Orientar cada arista desde su origen hacia su destino guardados.' : 'Quitar la dirección de las aristas.')
  }
  if (ponderado !== entrada.ponderado) {
    cambios.push(ponderado ? 'Asignar peso 1 a cada arista.' : 'Quitar los pesos de las aristas.')
  }
  const minimo = destino.pesoMinimo ?? Number.MIN_VALUE
  const claves = new Set<string>()
  for (const { inicio, fin, peso } of entrada.grafo.aristas) {
    const clave = JSON.stringify(dirigido ? [inicio, fin] : [inicio, fin].sort())
    if (inicio === fin && !destino.admiteMultigrafo) throw new Error('El destino no admite bucles.')
    if (ponderado && peso !== undefined && (!Number.isFinite(peso) || peso < minimo)) {
      throw new Error(minimo === Number.MIN_VALUE ? 'El destino requiere pesos positivos.' : minimo === 0
        ? 'El destino requiere pesos no negativos.' : 'El destino requiere pesos finitos.')
    }
    if (claves.has(clave) && (!destino.admiteMultigrafo || (entrada.dirigido && !dirigido))) {
      throw new Error('La carga produciría aristas con los mismos extremos. Revisa las aristas paralelas u opuestas en el grafo de origen.')
    }
    claves.add(clave)
  }
  const grafo: EditorGrafo = {
    vertices: entrada.grafo.vertices,
    aristas: entrada.grafo.aristas.map(({ id, inicio, fin, peso }) =>
      ponderado ? { id, inicio, fin, peso: peso ?? 1 } : { id, inicio, fin }),
  }
  if (destino.requiereArbol) centroArbol(grafo)
  return { cambios, entrada: { grafo, posiciones: entrada.posiciones, dirigido, ponderado } }
}
