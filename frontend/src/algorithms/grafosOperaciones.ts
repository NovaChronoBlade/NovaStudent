/**
 * Módulo de Operaciones con Grafos — lógica pura (sin UI).
 *
 * Portado y tipado desde el prototipo `camilo/grafos/operaciones/operaciones.js`.
 *
 * Modelo de datos (fuente de verdad, independiente de la visualización):
 *   - Un grafo es `{ vertices: string[], aristas: Arista[] }`.
 *   - Una arista es `{ nombre, inicio, fin }` y se interpreta como NO dirigida.
 *
 * Este modelo se "lee por debajo" con los helpers de lectura (listaAdyacencia,
 * grado, matrizAdyacencia...) para poder aplicar cualquier teoría de grafos
 * encima sin acoplarse a React Flow ni al DOM.
 */

// ---------------------------------------------------------------------------
// Tipos
// ---------------------------------------------------------------------------
export interface Arista {
  nombre: string
  inicio: string
  fin: string
  /** Marca interna usada por la operación "suma" para colorear las conexiones añadidas. */
  esConexionSuma?: boolean
  grupoSuma?: string
}

export interface Grafo {
  vertices: string[]
  aristas: Arista[]
}

export type OperacionUnGrafo =
  | 'fusion_vertices'
  | 'adicion_vertices'
  | 'eliminacion_vertice'
  | 'contraccion_arista'
  | 'adicion_arista'
  | 'eliminacion_arista'
  | 'complemento'

export type OperacionDosGrafos =
  | 'union'
  | 'interseccion'
  | 'suma_anillo'
  | 'suma'
  | 'producto_cartesiano'
  | 'producto_tensorial'
  | 'composicion'

// ---------------------------------------------------------------------------
// Utilidades base
// ---------------------------------------------------------------------------
export function grafoVacio(): Grafo {
  return { vertices: [], aristas: [] }
}

export function clonarGrafo(g: Grafo): Grafo {
  return {
    vertices: [...g.vertices],
    aristas: g.aristas.map((a) => ({ ...a })),
  }
}

export function normalizarTexto(v: string | undefined | null): string {
  return (v ?? '').trim()
}

/** Clave canónica de una arista no dirigida (independiente del orden inicio/fin). */
export function claveArista(u: string, v: string): string {
  return [u, v].sort().join('||')
}

function verticeProducto(u: string, v: string): string {
  return `${u}${v}`
}

// ---------------------------------------------------------------------------
// Autonombrado — "forma fácil de nombrar vértices y aristas"
// ---------------------------------------------------------------------------
/**
 * Devuelve el siguiente nombre de vértice disponible siguiendo la secuencia
 * A, B, ... Z, A1, B1, ... evitando colisiones con los ya existentes.
 */
export function siguienteNombreVertice(g: Grafo): string {
  const usados = new Set(g.vertices)
  let ciclo = 0
  // Hasta que encontremos un nombre libre.
  // ciclo 0 => A..Z, ciclo 1 => A1..Z1, etc.
  while (true) {
    for (let i = 0; i < 26; i += 1) {
      const letra = String.fromCharCode(65 + i)
      const nombre = ciclo === 0 ? letra : `${letra}${ciclo}`
      if (!usados.has(nombre)) return nombre
    }
    ciclo += 1
  }
}

/**
 * Devuelve el siguiente nombre de arista disponible: e1, e2, e3, ...
 * evitando colisiones con las ya existentes.
 */
export function siguienteNombreArista(g: Grafo): string {
  const usados = new Set(g.aristas.map((a) => a.nombre))
  let i = 1
  while (usados.has(`e${i}`)) i += 1
  return `e${i}`
}

// ---------------------------------------------------------------------------
// Existencia / validaciones
// ---------------------------------------------------------------------------
export function existeVertice(g: Grafo, v: string): boolean {
  return g.vertices.includes(v)
}

export function existeAristaNombre(g: Grafo, nombre: string): boolean {
  return g.aristas.some((a) => a.nombre === nombre)
}

// ---------------------------------------------------------------------------
// Edición de un grafo (mutan el grafo recibido; usar sobre un clon en UI)
// ---------------------------------------------------------------------------
export function agregarVertice(g: Grafo, nombre?: string): string {
  const n = normalizarTexto(nombre) || siguienteNombreVertice(g)
  if (existeVertice(g, n)) throw new Error('El vértice ya existe.')
  g.vertices.push(n)
  return n
}

export function eliminarVertice(g: Grafo, nombre: string): void {
  const n = normalizarTexto(nombre)
  if (!n) throw new Error('Ingrese el vértice a eliminar.')
  if (!existeVertice(g, n)) throw new Error('El vértice no existe.')
  g.vertices = g.vertices.filter((v) => v !== n)
  g.aristas = g.aristas.filter((a) => a.inicio !== n && a.fin !== n)
}

export function agregarArista(g: Grafo, nombre: string | undefined, inicio: string, fin: string): string {
  const u = normalizarTexto(inicio)
  const v = normalizarTexto(fin)
  if (!u || !v) throw new Error('Seleccione los vértices de inicio y fin.')
  if (!existeVertice(g, u) || !existeVertice(g, v)) throw new Error('Los vértices de la arista deben existir.')
  if (u === v) throw new Error('No se permiten bucles en esta simulación.')

  const n = normalizarTexto(nombre) || siguienteNombreArista(g)
  if (existeAristaNombre(g, n)) throw new Error('Ya existe una arista con ese nombre.')

  g.aristas.push({ nombre: n, inicio: u, fin: v })
  return n
}

export function eliminarArista(g: Grafo, nombre: string): void {
  const n = normalizarTexto(nombre)
  if (!n) throw new Error('Ingrese el nombre de la arista a eliminar.')
  const antes = g.aristas.length
  g.aristas = g.aristas.filter((a) => a.nombre !== n)
  if (antes === g.aristas.length) throw new Error('La arista no existe.')
}

// ---------------------------------------------------------------------------
// Operaciones sobre un grafo
// ---------------------------------------------------------------------------
export function grafoComplemento(g: Grafo): Grafo {
  const r: Grafo = { vertices: [...g.vertices], aristas: [] }
  const existentes = new Set(g.aristas.map((a) => claveArista(a.inicio, a.fin)))
  let i = 1
  for (let x = 0; x < r.vertices.length; x += 1) {
    for (let y = x + 1; y < r.vertices.length; y += 1) {
      const u = r.vertices[x]
      const v = r.vertices[y]
      if (!existentes.has(claveArista(u, v))) {
        r.aristas.push({ nombre: `c${i++}`, inicio: u, fin: v })
      }
    }
  }
  return r
}

export function fusionarVertices(g: Grafo, v1: string, v2: string): void {
  const a = normalizarTexto(v1)
  const b = normalizarTexto(v2)
  const n = `${a},${b}`
  if (!a || !b) throw new Error('Complete los vértices.')
  if (a === b) throw new Error('Los vértices deben ser diferentes.')
  if (!existeVertice(g, a) || !existeVertice(g, b)) throw new Error('Los vértices a fusionar deben existir.')
  if (existeVertice(g, n) && n !== a && n !== b) throw new Error('El nombre resultante ya existe.')

  g.vertices = g.vertices.filter((v) => v !== a && v !== b)
  g.vertices.push(n)
  g.aristas = g.aristas.map((ar) => ({
    ...ar,
    inicio: ar.inicio === a || ar.inicio === b ? n : ar.inicio,
    fin: ar.fin === a || ar.fin === b ? n : ar.fin,
  }))
}

export function contraccionArista(g: Grafo, nombreArista: string): void {
  const nAr = normalizarTexto(nombreArista)
  if (!nAr) throw new Error('Seleccione la arista a contraer.')
  const arista = g.aristas.find((a) => a.nombre === nAr)
  if (!arista) throw new Error('La arista a contraer no existe.')

  const o = normalizarTexto(arista.inicio)
  const d = normalizarTexto(arista.fin)
  const n = `${o},${d}`
  if (o === d) throw new Error('Origen y destino deben ser diferentes.')
  if (existeVertice(g, n) && n !== o && n !== d) throw new Error('El nombre resultante ya existe.')

  g.aristas = g.aristas.filter((a) => a.nombre !== nAr)
  g.vertices = g.vertices.filter((v) => v !== o && v !== d)
  g.vertices.push(n)
  g.aristas = g.aristas.map((ar) => ({
    ...ar,
    inicio: ar.inicio === o || ar.inicio === d ? n : ar.inicio,
    fin: ar.fin === o || ar.fin === d ? n : ar.fin,
  }))
}

export interface ParamsUnGrafo {
  v1?: string
  v2?: string
  vertice?: string
  nombreArista?: string
  nombre?: string
  inicio?: string
  fin?: string
}

export function operarUnGrafo(grafo: Grafo, operacion: OperacionUnGrafo, params: ParamsUnGrafo): Grafo {
  const r = clonarGrafo(grafo)
  switch (operacion) {
    case 'fusion_vertices':
      fusionarVertices(r, params.v1 ?? '', params.v2 ?? '')
      return r
    case 'adicion_vertices':
      agregarVertice(r, params.vertice)
      return r
    case 'eliminacion_vertice':
      eliminarVertice(r, params.vertice ?? '')
      return r
    case 'contraccion_arista':
      contraccionArista(r, params.nombreArista ?? '')
      return r
    case 'adicion_arista':
      agregarArista(r, params.nombre, params.inicio ?? '', params.fin ?? '')
      return r
    case 'eliminacion_arista':
      eliminarArista(r, params.nombre ?? '')
      return r
    case 'complemento':
      return grafoComplemento(r)
    default:
      throw new Error('Operación no válida.')
  }
}

// ---------------------------------------------------------------------------
// Operaciones entre dos grafos
// ---------------------------------------------------------------------------
function obtenerConjuntoAristas(g: Grafo): Set<string> {
  return new Set(g.aristas.map((a) => claveArista(a.inicio, a.fin)))
}

function obtenerMapaAristasPorPar(g: Grafo): Map<string, Arista> {
  const mapa = new Map<string, Arista>()
  g.aristas.forEach((a) => {
    const k = claveArista(a.inicio, a.fin)
    if (!mapa.has(k)) mapa.set(k, { ...a })
  })
  return mapa
}

function nombreUnico(base: string, usados: Set<string>, prefijo = 'e'): string {
  const limpio = normalizarTexto(base) || prefijo
  if (!usados.has(limpio)) {
    usados.add(limpio)
    return limpio
  }
  let i = 2
  while (usados.has(`${limpio}_${i}`)) i += 1
  const final = `${limpio}_${i}`
  usados.add(final)
  return final
}

function reconstruirAristasDesdeClaves(
  claves: Set<string>,
  nombrarArista: (idx: number, u: string, v: string) => string = (idx) => `r${idx}`,
): Arista[] {
  let idx = 1
  return [...claves].sort().map((k) => {
    const [u, v] = k.split('||')
    const nombre = nombrarArista(idx, u, v)
    idx += 1
    return { nombre, inicio: u, fin: v }
  })
}

export function unionGrafos(g1: Grafo, g2: Grafo): Grafo {
  const vertices = [...new Set([...g1.vertices, ...g2.vertices])]
  const m1 = obtenerMapaAristasPorPar(g1)
  const m2 = obtenerMapaAristasPorPar(g2)
  const usados = new Set<string>()
  const aristas: Arista[] = []
  const claves = [...new Set([...m1.keys(), ...m2.keys()])]
  claves.forEach((k) => {
    const a = (m1.get(k) || m2.get(k))!
    aristas.push({ ...a, nombre: nombreUnico(a.nombre, usados, 'u') })
  })
  return { vertices, aristas }
}

export function interseccionGrafos(g1: Grafo, g2: Grafo): Grafo {
  const v2 = new Set(g2.vertices)
  const vertices = g1.vertices.filter((v) => v2.has(v))
  const vr = new Set(vertices)
  const m1 = obtenerMapaAristasPorPar(g1)
  const m2 = obtenerMapaAristasPorPar(g2)
  const usados = new Set<string>()
  const aristas: Arista[] = []
  m1.forEach((a1, k) => {
    if (!m2.has(k)) return
    const [u, v] = k.split('||')
    if (!vr.has(u) || !vr.has(v)) return
    aristas.push({ ...a1, nombre: nombreUnico(a1.nombre, usados, 'i') })
  })
  return { vertices, aristas }
}

export function sumaAnilloGrafos(g1: Grafo, g2: Grafo): Grafo {
  const vertices = [...new Set([...g1.vertices, ...g2.vertices])]
  const m1 = obtenerMapaAristasPorPar(g1)
  const m2 = obtenerMapaAristasPorPar(g2)
  const usados = new Set<string>()
  const aristas: Arista[] = []
  m1.forEach((a1, k) => {
    if (m2.has(k)) return
    aristas.push({ ...a1, nombre: nombreUnico(a1.nombre, usados, 'sr') })
  })
  m2.forEach((a2, k) => {
    if (m1.has(k)) return
    aristas.push({ ...a2, nombre: nombreUnico(a2.nombre, usados, 'sr') })
  })
  return { vertices, aristas }
}

export function sumaGrafos(g1: Grafo, g2: Grafo): Grafo {
  const repetidos = new Set(g1.vertices.filter((v) => g2.vertices.includes(v)))
  const usadosVertices = new Set<string>()
  const mapV1 = new Map<string, string>()
  const mapV2 = new Map<string, string>()

  g1.vertices.forEach((v) => {
    const base = repetidos.has(v) ? `${v}_g1` : v
    mapV1.set(v, nombreUnico(base, usadosVertices, 'v'))
  })
  g2.vertices.forEach((v) => {
    const base = repetidos.has(v) ? `${v}_g2` : v
    mapV2.set(v, nombreUnico(base, usadosVertices, 'v'))
  })

  const vertices = [...mapV1.values(), ...mapV2.values()]
  const usadosAristas = new Set<string>()
  const aristas: Arista[] = []
  const pares = new Set<string>()

  const nombresG1 = new Set(g1.aristas.map((a) => normalizarTexto(a.nombre)).filter(Boolean))
  const repetidosAristas = new Set(
    g2.aristas.map((a) => normalizarTexto(a.nombre)).filter((n) => n && nombresG1.has(n)),
  )

  const nombreAristaConOrigen = (nombreBase: string, origen: string): string => {
    const base = normalizarTexto(nombreBase) || 's'
    if (repetidosAristas.has(base)) return nombreUnico(`${base}_${origen}`, usadosAristas, 's')
    if (!usadosAristas.has(base)) {
      usadosAristas.add(base)
      return base
    }
    return nombreUnico(`${base}_${origen}`, usadosAristas, 's')
  }

  g1.aristas.forEach((a) => {
    const inicio = mapV1.get(a.inicio)
    const fin = mapV1.get(a.fin)
    if (!inicio || !fin) return
    aristas.push({ nombre: nombreAristaConOrigen(a.nombre, 'g1'), inicio, fin })
    pares.add(claveArista(inicio, fin))
  })
  g2.aristas.forEach((a) => {
    const inicio = mapV2.get(a.inicio)
    const fin = mapV2.get(a.fin)
    if (!inicio || !fin) return
    aristas.push({ nombre: nombreAristaConOrigen(a.nombre, 'g2'), inicio, fin })
    pares.add(claveArista(inicio, fin))
  })

  // Suma: añadir todas las conexiones faltantes entre V(G1) y V(G2).
  let idx = 1
  mapV1.forEach((u) => {
    mapV2.forEach((v) => {
      const k = claveArista(u, v)
      if (pares.has(k)) return
      pares.add(k)
      aristas.push({
        nombre: nombreUnico(`s${idx++}`, usadosAristas, 's'),
        inicio: u,
        fin: v,
        esConexionSuma: true,
        grupoSuma: u,
      })
    })
  })

  return { vertices, aristas }
}

export function productoCartesiano(g1: Grafo, g2: Grafo): Grafo {
  const vertices: string[] = []
  for (const u of g1.vertices) for (const v of g2.vertices) vertices.push(verticeProducto(u, v))

  const e1 = obtenerConjuntoAristas(g1)
  const e2 = obtenerConjuntoAristas(g2)
  const claves = new Set<string>()
  for (const u1 of g1.vertices)
    for (const v1 of g2.vertices)
      for (const u2 of g1.vertices)
        for (const v2 of g2.vertices) {
          if (u1 === u2 && e2.has(claveArista(v1, v2)))
            claves.add(claveArista(verticeProducto(u1, v1), verticeProducto(u2, v2)))
          if (v1 === v2 && e1.has(claveArista(u1, u2)))
            claves.add(claveArista(verticeProducto(u1, v1), verticeProducto(u2, v2)))
        }

  return { vertices, aristas: reconstruirAristasDesdeClaves(claves, (_, u, v) => `${u}-${v}`) }
}

export function productoTensorial(g1: Grafo, g2: Grafo): Grafo {
  const vertices: string[] = []
  for (const u of g1.vertices) for (const v of g2.vertices) vertices.push(verticeProducto(u, v))

  const e1 = obtenerConjuntoAristas(g1)
  const e2 = obtenerConjuntoAristas(g2)
  const claves = new Set<string>()
  for (const u1 of g1.vertices)
    for (const v1 of g2.vertices)
      for (const u2 of g1.vertices)
        for (const v2 of g2.vertices)
          if (e1.has(claveArista(u1, u2)) && e2.has(claveArista(v1, v2)))
            claves.add(claveArista(verticeProducto(u1, v1), verticeProducto(u2, v2)))

  return { vertices, aristas: reconstruirAristasDesdeClaves(claves, (_, u, v) => `${u}-${v}`) }
}

export function composicionGrafos(g1: Grafo, g2: Grafo): Grafo {
  const vertices: string[] = []
  for (const u of g1.vertices) for (const v of g2.vertices) vertices.push(verticeProducto(u, v))

  const e1 = obtenerConjuntoAristas(g1)
  const e2 = obtenerConjuntoAristas(g2)
  const claves = new Set<string>()
  for (const u1 of g1.vertices)
    for (const v1 of g2.vertices)
      for (const u2 of g1.vertices)
        for (const v2 of g2.vertices) {
          const cond1 = e1.has(claveArista(u1, u2))
          const cond2 = u1 === u2 && e2.has(claveArista(v1, v2))
          if (cond1 || cond2)
            claves.add(claveArista(verticeProducto(u1, v1), verticeProducto(u2, v2)))
        }

  return { vertices, aristas: reconstruirAristasDesdeClaves(claves, (idx) => String(idx)) }
}

export function operarDosGrafos(g1: Grafo, g2: Grafo, operacion: OperacionDosGrafos): Grafo {
  switch (operacion) {
    case 'union':
      return unionGrafos(g1, g2)
    case 'interseccion':
      return interseccionGrafos(g1, g2)
    case 'suma_anillo':
      return sumaAnilloGrafos(g1, g2)
    case 'suma':
      return sumaGrafos(g1, g2)
    case 'producto_cartesiano':
      return productoCartesiano(g1, g2)
    case 'producto_tensorial':
      return productoTensorial(g1, g2)
    case 'composicion':
      return composicionGrafos(g1, g2)
    default:
      throw new Error('Operación no válida para dos grafos.')
  }
}

// ---------------------------------------------------------------------------
// Lectura del modelo — "leer el grafo por debajo para aplicar cualquier teoría"
// ---------------------------------------------------------------------------
/** Lista de adyacencia no dirigida: vértice -> vecinos. */
export function listaAdyacencia(g: Grafo): Map<string, string[]> {
  const ady = new Map<string, string[]>()
  g.vertices.forEach((v) => ady.set(v, []))
  g.aristas.forEach((a) => {
    ady.get(a.inicio)?.push(a.fin)
    ady.get(a.fin)?.push(a.inicio)
  })
  return ady
}

/** Grado de cada vértice (en grafo no dirigido). */
export function grados(g: Grafo): Map<string, number> {
  const ady = listaAdyacencia(g)
  const res = new Map<string, number>()
  ady.forEach((vecinos, v) => res.set(v, vecinos.length))
  return res
}

/** Matriz de adyacencia en el orden de `g.vertices`. */
export function matrizAdyacencia(g: Grafo): number[][] {
  const idx = new Map(g.vertices.map((v, i) => [v, i]))
  const n = g.vertices.length
  const m = Array.from({ length: n }, () => Array(n).fill(0))
  g.aristas.forEach((a) => {
    const i = idx.get(a.inicio)
    const j = idx.get(a.fin)
    if (i === undefined || j === undefined) return
    m[i][j] += 1
    m[j][i] += 1
  })
  return m
}

/** Notación de conjuntos G = (S, A) para mostrar en la UI. */
export function notacionConjuntos(g: Grafo, nombre: string): { titulo: string; s: string; a: string; incidencias: string } {
  return {
    titulo: nombre,
    s: `{${g.vertices.join(', ')}}`,
    a: `{${g.aristas.map((e) => e.nombre).join(', ')}}`,
    // Línea adicional: cada arista con los vértices que conecta.
    incidencias: g.aristas.map((e) => `${e.nombre} = (${e.inicio}, ${e.fin})`).join(',  '),
  }
}
