import type { FaseOperacion } from './types'

export interface BloqueDatos {
  id: number
  valores: number[]
}

export interface PasoExterna {
  bloqueActivo: number | null
  indiceEnBloque: number
  encontrado: boolean
  mensaje: string
  fase: FaseOperacion | 'cargar_bloque' | 'lectura_indice'
  lineaPseudocodigo: number
  // snapshot para animación de eliminación
  bloquesSnapshot?: BloqueDatos[]
}

// ─── GENERAR ────────────────────────────────────────────────────────────────

export function generarDatosBloques(n: number, b: number): BloqueDatos[] {
  const set = new Set<number>()
  while (set.size < n) set.add(Math.floor(Math.random() * 999))
  const valores = Array.from(set).sort((x, y) => x - y)
  const bloques: BloqueDatos[] = []
  for (let i = 0; i < n; i += b) {
    bloques.push({ id: Math.floor(i / b), valores: valores.slice(i, i + b) })
  }
  return bloques
}

/** Inserta un valor en los bloques manteniendo el orden y el tamaño de bloque */
export function insertarEnBloques(bloques: BloqueDatos[], valor: number, bTamano: number): BloqueDatos[] {
  // Aplanar, insertar ordenado, volver a agrupar
  const todos = bloques.flatMap(b => b.valores)
  if (todos.includes(valor)) return bloques // no duplicados
  todos.push(valor)
  todos.sort((a, b) => a - b)
  const nuevos: BloqueDatos[] = []
  for (let i = 0; i < todos.length; i += bTamano) {
    nuevos.push({ id: Math.floor(i / bTamano), valores: todos.slice(i, i + bTamano) })
  }
  return nuevos
}

/** Elimina un valor de los bloques y reagrupa */
export function eliminarDeBloques(bloques: BloqueDatos[], valor: number, bTamano: number): BloqueDatos[] {
  const todos = bloques.flatMap(b => b.valores).filter(v => v !== valor)
  const nuevos: BloqueDatos[] = []
  for (let i = 0; i < todos.length; i += bTamano) {
    nuevos.push({ id: Math.floor(i / bTamano), valores: todos.slice(i, i + bTamano) })
  }
  return nuevos
}

/** Genera N valores aleatorios únicos no existentes */
export function generarAleatoriosBloques(n: number, bloquesActuales: BloqueDatos[]): number[] {
  const existentes = new Set(bloquesActuales.flatMap(b => b.valores))
  const nuevos: number[] = []
  let intentos = 0
  while (nuevos.length < n && intentos < 5000) {
    const v = Math.floor(Math.random() * 999)
    if (!existentes.has(v) && !nuevos.includes(v)) nuevos.push(v)
    intentos++
  }
  return nuevos
}

// ─── BUSCAR ──────────────────────────────────────────────────────────────────

export function busquedaSecuencialBloques(bloques: BloqueDatos[], objetivo: number): PasoExterna[] {
  const pasos: PasoExterna[] = []
  pasos.push({ bloqueActivo: null, indiceEnBloque: -1, encontrado: false, mensaje: 'Iniciando búsqueda secuencial en bloques.', fase: 'busqueda', lineaPseudocodigo: 1 })
  for (let i = 0; i < bloques.length; i++) {
    pasos.push({ bloqueActivo: i, indiceEnBloque: -1, encontrado: false, mensaje: `Cargando Bloque ${i} a memoria principal (1 I/O).`, fase: 'cargar_bloque', lineaPseudocodigo: 2 })
    for (let j = 0; j < bloques[i].valores.length; j++) {
      pasos.push({ bloqueActivo: i, indiceEnBloque: j, encontrado: false, mensaje: `Comparando ${bloques[i].valores[j]} con ${objetivo}.`, fase: 'busqueda', lineaPseudocodigo: 3 })
      if (bloques[i].valores[j] === objetivo) {
        pasos.push({ bloqueActivo: i, indiceEnBloque: j, encontrado: true, mensaje: `¡Encontrado en Bloque ${i}, posición ${j}!`, fase: 'coincidencia', lineaPseudocodigo: 4 })
        return pasos
      }
      if (bloques[i].valores[j] > objetivo) {
        pasos.push({ bloqueActivo: i, indiceEnBloque: j, encontrado: false, mensaje: `${bloques[i].valores[j]} > ${objetivo}. Archivo ordenado: no existe.`, fase: 'no_encontrado', lineaPseudocodigo: 5 })
        return pasos
      }
    }
  }
  pasos.push({ bloqueActivo: null, indiceEnBloque: -1, encontrado: false, mensaje: 'Fin de bloques. Elemento no encontrado.', fase: 'no_encontrado', lineaPseudocodigo: 6 })
  return pasos
}

export function busquedaIndexadaBloques(bloques: BloqueDatos[], objetivo: number): PasoExterna[] {
  const pasos: PasoExterna[] = []
  pasos.push({ bloqueActivo: null, indiceEnBloque: -1, encontrado: false, mensaje: 'Iniciando búsqueda indexada.', fase: 'busqueda', lineaPseudocodigo: 1 })
  const indice = bloques.map(b => b.valores[b.valores.length - 1])
  pasos.push({ bloqueActivo: null, indiceEnBloque: -1, encontrado: false, mensaje: 'Leyendo tabla de índices en memoria.', fase: 'lectura_indice', lineaPseudocodigo: 2 })
  let bloqueObjetivo = -1
  for (let i = 0; i < indice.length; i++) {
    pasos.push({ bloqueActivo: null, indiceEnBloque: i, encontrado: false, mensaje: `Índice B${i}: máx=${indice[i]}. ¿${objetivo} ≤ ${indice[i]}?`, fase: 'lectura_indice', lineaPseudocodigo: 3 })
    if (objetivo <= indice[i]) {
      bloqueObjetivo = i
      pasos.push({ bloqueActivo: null, indiceEnBloque: i, encontrado: false, mensaje: `Sí. El objetivo puede estar en Bloque ${i}.`, fase: 'busqueda', lineaPseudocodigo: 3 })
      break
    }
  }
  if (bloqueObjetivo === -1) {
    pasos.push({ bloqueActivo: null, indiceEnBloque: -1, encontrado: false, mensaje: 'Supera el máximo del último bloque. No existe.', fase: 'no_encontrado', lineaPseudocodigo: 8 })
    return pasos
  }
  pasos.push({ bloqueActivo: bloqueObjetivo, indiceEnBloque: -1, encontrado: false, mensaje: `Cargando Bloque ${bloqueObjetivo} (1 I/O).`, fase: 'cargar_bloque', lineaPseudocodigo: 4 })
  const bloque = bloques[bloqueObjetivo]
  let low = 0, high = bloque.valores.length - 1
  while (low <= high) {
    const mid = Math.floor((low + high) / 2)
    pasos.push({ bloqueActivo: bloqueObjetivo, indiceEnBloque: mid, encontrado: false, mensaje: `Binaria en bloque: mid=${mid} → ${bloque.valores[mid]}.`, fase: 'busqueda', lineaPseudocodigo: 5 })
    if (bloque.valores[mid] === objetivo) {
      pasos.push({ bloqueActivo: bloqueObjetivo, indiceEnBloque: mid, encontrado: true, mensaje: `¡Encontrado en Bloque ${bloqueObjetivo}, posición ${mid}!`, fase: 'coincidencia', lineaPseudocodigo: 6 })
      return pasos
    } else if (bloque.valores[mid] < objetivo) { low = mid + 1 } else { high = mid - 1 }
  }
  pasos.push({ bloqueActivo: bloqueObjetivo, indiceEnBloque: -1, encontrado: false, mensaje: 'No encontrado en el bloque.', fase: 'no_encontrado', lineaPseudocodigo: 7 })
  return pasos
}

export function busquedaHashingBloques(bloques: BloqueDatos[], objetivo: number): PasoExterna[] {
  const pasos: PasoExterna[] = []
  pasos.push({ bloqueActivo: null, indiceEnBloque: -1, encontrado: false, mensaje: 'Iniciando búsqueda Hashing Extensible.', fase: 'busqueda', lineaPseudocodigo: 1 })
  const dirIndex = objetivo % bloques.length
  pasos.push({ bloqueActivo: null, indiceEnBloque: dirIndex, encontrado: false, mensaje: `h(${objetivo}) mod ${bloques.length} = ${dirIndex} → Directorio apunta a Cubeta ${dirIndex}.`, fase: 'lectura_indice', lineaPseudocodigo: 2 })
  pasos.push({ bloqueActivo: dirIndex, indiceEnBloque: -1, encontrado: false, mensaje: `Cargando Cubeta ${dirIndex} (1 I/O).`, fase: 'cargar_bloque', lineaPseudocodigo: 3 })
  const bloque = bloques[dirIndex]
  for (let j = 0; j < bloque.valores.length; j++) {
    pasos.push({ bloqueActivo: dirIndex, indiceEnBloque: j, encontrado: false, mensaje: `Comparando ${bloque.valores[j]} con ${objetivo} en Cubeta.`, fase: 'busqueda', lineaPseudocodigo: 4 })
    if (bloque.valores[j] === objetivo) {
      pasos.push({ bloqueActivo: dirIndex, indiceEnBloque: j, encontrado: true, mensaje: `¡Encontrado en Cubeta ${dirIndex}, posición ${j}!`, fase: 'coincidencia', lineaPseudocodigo: 5 })
      return pasos
    }
  }
  pasos.push({ bloqueActivo: dirIndex, indiceEnBloque: -1, encontrado: false, mensaje: 'Clave no encontrada en la cubeta.', fase: 'no_encontrado', lineaPseudocodigo: 6 })
  return pasos
}

export function busquedaArbolBBloques(bloques: BloqueDatos[], objetivo: number): PasoExterna[] {
  const pasos: PasoExterna[] = []
  pasos.push({ bloqueActivo: null, indiceEnBloque: -1, encontrado: false, mensaje: 'Iniciando búsqueda en Árbol B.', fase: 'busqueda', lineaPseudocodigo: 1 })
  let low = 0, high = bloques.length - 1
  while (low <= high) {
    const mid = Math.floor((low + high) / 2)
    pasos.push({ bloqueActivo: mid, indiceEnBloque: -1, encontrado: false, mensaje: `Cargando Nodo ${mid} del Árbol B (1 I/O).`, fase: 'cargar_bloque', lineaPseudocodigo: 3 })
    const bloque = bloques[mid]
    let lowIn = 0, highIn = bloque.valores.length - 1
    while (lowIn <= highIn) {
      const midIn = Math.floor((lowIn + highIn) / 2)
      pasos.push({ bloqueActivo: mid, indiceEnBloque: midIn, encontrado: false, mensaje: `Nodo ${mid}: comparando con ${bloque.valores[midIn]}.`, fase: 'busqueda', lineaPseudocodigo: 4 })
      if (bloque.valores[midIn] === objetivo) {
        pasos.push({ bloqueActivo: mid, indiceEnBloque: midIn, encontrado: true, mensaje: `¡Encontrado en Nodo ${mid}, posición ${midIn}!`, fase: 'coincidencia', lineaPseudocodigo: 5 })
        return pasos
      } else if (bloque.valores[midIn] < objetivo) { lowIn = midIn + 1 } else { highIn = midIn - 1 }
    }
    pasos.push({ bloqueActivo: mid, indiceEnBloque: -1, encontrado: false, mensaje: `Clave no en Nodo ${mid}. Navegando al hijo correspondiente.`, fase: 'busqueda', lineaPseudocodigo: 7 })
    if (objetivo < bloque.valores[0]) { high = mid - 1 } else { low = mid + 1 }
  }
  pasos.push({ bloqueActivo: null, indiceEnBloque: -1, encontrado: false, mensaje: 'Elemento no encontrado en el árbol.', fase: 'no_encontrado', lineaPseudocodigo: 8 })
  return pasos
}

// ─── ELIMINAR ────────────────────────────────────────────────────────────────

function eliminarGenerico(
  bloques: BloqueDatos[],
  objetivo: number,
  bTamano: number,
  buscarFn: (b: BloqueDatos[], o: number) => PasoExterna[]
): PasoExterna[] {
  const pasosBusqueda = buscarFn(bloques, objetivo)
  const encontrado = pasosBusqueda.some(p => p.fase === 'coincidencia')
  if (!encontrado) {
    return [
      ...pasosBusqueda,
      { bloqueActivo: null, indiceEnBloque: -1, encontrado: false, mensaje: `Clave ${objetivo} no encontrada. No se puede eliminar.`, fase: 'no_encontrado', lineaPseudocodigo: 99 }
    ]
  }
  const pasosElim: PasoExterna[] = [...pasosBusqueda]
  // Marcar eliminación y mostrar snapshot sin el elemento
  const bloquesPostElim = eliminarDeBloques(bloques, objetivo, bTamano)
  pasosElim.push({
    bloqueActivo: null, indiceEnBloque: -1, encontrado: true,
    mensaje: `Eliminando ${objetivo} y reorganizando bloques...`,
    fase: 'eliminado', lineaPseudocodigo: 98,
    bloquesSnapshot: bloquesPostElim
  })
  pasosElim.push({
    bloqueActivo: null, indiceEnBloque: -1, encontrado: true,
    mensaje: `✓ Clave ${objetivo} eliminada correctamente.`,
    fase: 'completado', lineaPseudocodigo: 99,
    bloquesSnapshot: bloquesPostElim
  })
  return pasosElim
}

export function eliminacionSecuencialBloques(bloques: BloqueDatos[], objetivo: number, bTamano: number): PasoExterna[] {
  return eliminarGenerico(bloques, objetivo, bTamano, busquedaSecuencialBloques)
}
export function eliminacionIndexadaBloques(bloques: BloqueDatos[], objetivo: number, bTamano: number): PasoExterna[] {
  return eliminarGenerico(bloques, objetivo, bTamano, busquedaIndexadaBloques)
}
export function eliminacionHashingBloques(bloques: BloqueDatos[], objetivo: number, bTamano: number): PasoExterna[] {
  return eliminarGenerico(bloques, objetivo, bTamano, busquedaHashingBloques)
}
export function eliminacionArbolBBloques(bloques: BloqueDatos[], objetivo: number, bTamano: number): PasoExterna[] {
  return eliminarGenerico(bloques, objetivo, bTamano, busquedaArbolBBloques)
}
