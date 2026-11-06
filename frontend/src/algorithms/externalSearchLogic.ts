/**
 * externalSearchLogic.ts
 * Lógica pura de Búsquedas Externas por Bloques.
 * Portada desde camilo/busquedas/busquedasExternas/*.js
 * Sin dependencias de DOM — retorna estado puro.
 */

// ═══════════════════════════════════════════════════════════════
// TIPOS COMUNES
// ═══════════════════════════════════════════════════════════════

export type MsgTipo = 'success' | 'warning' | 'danger' | 'info'

export interface Mensaje {
  texto: string
  tipo: MsgTipo
}

// ═══════════════════════════════════════════════════════════════
// BÚSQUEDA SECUENCIAL Y BINARIA POR BLOQUES (compartidas)
// ═══════════════════════════════════════════════════════════════

export interface ConfigBloquesExt {
  cantidadMax: number
  tamanoBloque: number
  cantidadBloques: number
  digitosClave: number
}

export interface EstadoBloquesExt {
  datos: string[]
  config: ConfigBloquesExt
  inicializado: boolean
}

export interface ResultadoSBExterna {
  encontrado: boolean
  indice: number
  pasos: number
  rutaComparacion: number[]
  rutaRecorrido: number[]
}

export interface ResultadoBinariaExterna {
  encontrado: boolean
  indice: number
  pasos: number
  rutaFase1: number[]
  rutaFase2: number[]
}

/** Comparador numérico-léxico */
export function compararSBExterna(a: string, b: string): number {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })
}

/** Calcula tamaño de bloque óptimo para N elementos */
export function calcularConfigBloques(cantidadMax: number, digitosClave: number): ConfigBloquesExt {
  const tamanoBloque = Math.max(1, Math.floor(Math.sqrt(cantidadMax)))
  const cantidadBloques = Math.ceil(cantidadMax / tamanoBloque)
  return { cantidadMax, tamanoBloque, cantidadBloques, digitosClave }
}

/** Crea estado vacío inicializado */
export function crearEstadoBloquesExt(cantidadMax: number, digitosClave: number): EstadoBloquesExt {
  const config = calcularConfigBloques(cantidadMax, digitosClave)
  return { datos: [], config, inicializado: true }
}

/** Valida clave: solo numérica y con digitosClave dígitos */
export function validarClaveSB(clave: string, digitosClave: number): Mensaje | null {
  const c = clave.trim()
  if (!c || !/^[0-9]+$/.test(c)) return { texto: 'Ingrese una clave numérica válida', tipo: 'warning' }
  if (c.length !== digitosClave) return { texto: `La clave debe tener exactamente ${digitosClave} dígitos`, tipo: 'warning' }
  return null
}

/** Inserta una clave en el estado (ordenado, sin duplicados) */
export function insertarClaveSB(
  estado: EstadoBloquesExt,
  clave: string
): { nuevoEstado: EstadoBloquesExt; mensaje: Mensaje; indice: number } {
  if (!estado.inicializado) return { nuevoEstado: estado, mensaje: { texto: 'Primero debe crear la estructura', tipo: 'warning' }, indice: -1 }
  const error = validarClaveSB(clave, estado.config.digitosClave)
  if (error) return { nuevoEstado: estado, mensaje: error, indice: -1 }
  if (estado.datos.includes(clave)) return { nuevoEstado: estado, mensaje: { texto: `La clave "${clave}" ya existe en la estructura`, tipo: 'warning' }, indice: -1 }
  if (estado.datos.length >= estado.config.cantidadMax) return { nuevoEstado: estado, mensaje: { texto: 'La estructura está llena', tipo: 'danger' }, indice: -1 }

  const nuevosDatos = [...estado.datos, clave].sort(compararSBExterna)
  const indice = nuevosDatos.indexOf(clave)
  const nuevoEstado: EstadoBloquesExt = { ...estado, datos: nuevosDatos }
  return { nuevoEstado, mensaje: { texto: `Clave "${clave}" insertada en posición ${indice + 1}`, tipo: 'success' }, indice }
}

/** Elimina una clave del estado */
export function eliminarClaveSB(
  estado: EstadoBloquesExt,
  clave: string
): { nuevoEstado: EstadoBloquesExt; mensaje: Mensaje; indice: number } {
  if (!estado.inicializado) return { nuevoEstado: estado, mensaje: { texto: 'Primero debe crear la estructura', tipo: 'warning' }, indice: -1 }
  const error = validarClaveSB(clave, estado.config.digitosClave)
  if (error) return { nuevoEstado: estado, mensaje: error, indice: -1 }
  const idx = estado.datos.indexOf(clave)
  if (idx === -1) return { nuevoEstado: estado, mensaje: { texto: `Clave "${clave}" no encontrada`, tipo: 'danger' }, indice: -1 }
  const nuevosDatos = estado.datos.filter(d => d !== clave)
  const nuevoEstado: EstadoBloquesExt = { ...estado, datos: nuevosDatos }
  return { nuevoEstado, mensaje: { texto: `Clave "${clave}" eliminada correctamente`, tipo: 'success' }, indice: idx }
}

/** Obtiene arreglo completo (relleno con null hasta cantidadMax) */
export function obtenerArregloSB(estado: EstadoBloquesExt): (string | null)[] {
  const arreglo: (string | null)[] = new Array(estado.config.cantidadMax).fill(null)
  const ordenados = [...estado.datos].sort(compararSBExterna)
  for (let i = 0; i < ordenados.length; i++) arreglo[i] = ordenados[i]
  return arreglo
}

/** Búsqueda secuencial por bloques → retorna ruta de animación */
export function resolverSecuencialPorBloques(estado: EstadoBloquesExt, clave: string): ResultadoSBExterna {
  const datos = [...estado.datos].sort(compararSBExterna)
  const { tamanoBloque, cantidadBloques } = estado.config
  const rutaComparacion: number[] = []
  const rutaRecorrido: number[] = []

  for (let b = 0; b < cantidadBloques; b++) {
    const inicio = b * tamanoBloque
    if (inicio >= datos.length) {
      return { encontrado: false, indice: -1, rutaComparacion, rutaRecorrido, pasos: rutaComparacion.length + rutaRecorrido.length }
    }
    const fin = Math.min(inicio + tamanoBloque, datos.length) - 1
    const ultimo = datos[fin]
    rutaComparacion.push(fin)
    if (compararSBExterna(clave, ultimo) <= 0) {
      for (let i = inicio; i <= fin; i++) {
        rutaRecorrido.push(i)
        const cmp = compararSBExterna(datos[i], clave)
        if (cmp === 0) return { encontrado: true, indice: i, rutaComparacion, rutaRecorrido, pasos: rutaComparacion.length + rutaRecorrido.length }
        if (cmp > 0) return { encontrado: false, indice: -1, rutaComparacion, rutaRecorrido, pasos: rutaComparacion.length + rutaRecorrido.length }
      }
      return { encontrado: false, indice: -1, rutaComparacion, rutaRecorrido, pasos: rutaComparacion.length + rutaRecorrido.length }
    }
  }
  return { encontrado: false, indice: -1, rutaComparacion, rutaRecorrido, pasos: rutaComparacion.length + rutaRecorrido.length }
}

/** Búsqueda binaria por bloques → retorna ruta de animación con fase1 y fase2 */
export function resolverBinariaExterna(estado: EstadoBloquesExt, clave: string): ResultadoBinariaExterna {
  const datos = [...estado.datos].sort(compararSBExterna)
  const { tamanoBloque, cantidadBloques } = estado.config
  const rutaFase1: number[] = []

  let bIzq = 0
  let bDer = cantidadBloques - 1
  let bloqueEncontrado = -1

  while (bIzq <= bDer) {
    const bMedio = bIzq + Math.floor((bDer - bIzq) / 2)
    const idxUltimo = Math.min((bMedio + 1) * tamanoBloque, datos.length) - 1
    if (idxUltimo < 0) { bDer = bMedio - 1; continue }
    rutaFase1.push(idxUltimo)
    const cmp = compararSBExterna(clave, datos[idxUltimo])
    if (cmp === 0) return { encontrado: true, indice: idxUltimo, rutaFase1, rutaFase2: [], pasos: rutaFase1.length }
    else if (cmp < 0) { bloqueEncontrado = bMedio; bDer = bMedio - 1 }
    else { bIzq = bMedio + 1 }
  }

  if (bloqueEncontrado === -1) return { encontrado: false, indice: -1, rutaFase1, rutaFase2: [], pasos: rutaFase1.length }

  const inicioBloque = bloqueEncontrado * tamanoBloque
  const finBloque = Math.min(inicioBloque + tamanoBloque, datos.length) - 1
  const rutaFase2: number[] = []
  let izq = inicioBloque
  let der = finBloque

  while (izq <= der) {
    const medio = izq + Math.floor((der - izq) / 2)
    rutaFase2.push(medio)
    const cmp = compararSBExterna(datos[medio], clave)
    if (cmp === 0) return { encontrado: true, indice: medio, rutaFase1, rutaFase2, pasos: rutaFase1.length + rutaFase2.length }
    if (cmp < 0) izq = medio + 1
    else der = medio - 1
  }

  return { encontrado: false, indice: -1, rutaFase1, rutaFase2, pasos: rutaFase1.length + rutaFase2.length }
}

// ═══════════════════════════════════════════════════════════════
// HASH EXTERNA POR BLOQUES
// ═══════════════════════════════════════════════════════════════

export type MetodoHash = 'modulo' | 'cuadrado' | 'truncamiento' | 'plegamiento' | 'conversionBase'
export type MetodoColision = 'enlazada' | 'overflow'

export interface ConfigHashExt {
  tamano: number
  tamanoBloque: number
  cantidadBloques: number
  tamanoClaveHash: number
  metodoHash: MetodoHash | ''
  metodoColision: MetodoColision | ''
  baseConversion: number
}

export interface EstadoHashExt {
  tabla: (string | null)[]
  lista: string[][]
  overflow: (string | null)[]
  overflowIndices: (number | null)[]
  overflowTamano: number
  config: ConfigHashExt
  inicializada: boolean
}

export function convertirClaveANumero(clave: string): number {
  let resultado = ''
  for (let i = 0; i < clave.length; i++) {
    const c = clave[i].toUpperCase()
    if (/\d/.test(c)) resultado += c
    else if (/[A-Z]/.test(c)) resultado += String(c.charCodeAt(0) - 64)
  }
  return parseInt(resultado, 10) || 0
}

export function calcularHash(clave: string, metodo: MetodoHash, tamano: number, base = 7): number {
  const k = convertirClaveANumero(clave)
  let hashBase0: number
  switch (metodo) {
    case 'modulo': hashBase0 = k % tamano; break
    case 'cuadrado': {
      const digitosNecesarios = (tamano - 1).toString().length
      const cuadrado = BigInt(k) * BigInt(k)
      const cs = cuadrado.toString()
      if (digitosNecesarios > cs.length) { hashBase0 = parseInt(cs, 10) }
      else {
        const inicio = Math.floor((cs.length - digitosNecesarios) / 2)
        hashBase0 = parseInt(cs.substring(inicio, inicio + digitosNecesarios) || '0', 10)
      }
      break
    }
    case 'truncamiento': {
      const s = k.toString()
      const necesarios = tamano.toString().length
      let impares = ''
      for (let i = 0; i < s.length && impares.length < necesarios; i += 2) impares += s[i]
      hashBase0 = parseInt(impares || '0', 10)
      break
    }
    case 'plegamiento': {
      const s = k.toString()
      const grupo = Math.max(1, tamano.toString().length - 1)
      let suma = 0
      for (let i = 0; i < s.length; i += grupo) suma += parseInt(s.substring(i, i + grupo), 10) || 0
      hashBase0 = suma % tamano
      break
    }
    case 'conversionBase': {
      const digits = k.toString()
      const n = digits.length
      let acum = 0
      for (let i = 0; i < n; i++) acum += parseInt(digits[i], 10) * Math.pow(base, n - 1 - i)
      hashBase0 = acum % tamano
      break
    }
    default: hashBase0 = k % tamano
  }
  return hashBase0 + 1
}

export function crearEstadoHashExt(config: ConfigHashExt): EstadoHashExt {
  const tamanoBloque = Math.max(1, Math.floor(Math.sqrt(config.tamano)))
  const cantidadBloques = Math.ceil(config.tamano / tamanoBloque)
  const overflowTamano = Math.max(1, Math.ceil(config.tamano * 0.10))
  return {
    tabla: new Array(config.tamano).fill(null),
    lista: Array.from({ length: config.tamano }, () => []),
    overflow: new Array(overflowTamano).fill(null),
    overflowIndices: new Array(overflowTamano).fill(null),
    overflowTamano,
    config: { ...config, tamanoBloque, cantidadBloques },
    inicializada: true,
  }
}

export function validarClaveHashExt(clave: string, tamanoCaracteres: number): Mensaje | null {
  const c = (clave || '').trim()
  if (!c) return { texto: 'La clave no puede estar vacía', tipo: 'warning' }
  if (!/^[0-9]+$/.test(c)) return { texto: 'La clave solo puede contener números', tipo: 'warning' }
  if (c.length !== tamanoCaracteres) return { texto: `La clave debe tener exactamente ${tamanoCaracteres} dígitos`, tipo: 'warning' }
  return null
}

export function existeClaveGlobalHashExt(estado: EstadoHashExt, clave: string): boolean {
  const { metodoColision } = estado.config
  if (metodoColision === 'enlazada') return estado.lista.some(l => l.includes(clave))
  if (metodoColision === 'overflow') return estado.tabla.includes(clave) || estado.overflow.includes(clave)
  return estado.tabla.includes(clave)
}

export function contarElementosHashExt(estado: EstadoHashExt): number {
  const { metodoColision } = estado.config
  if (metodoColision === 'enlazada') return estado.lista.reduce((acc, l) => acc + l.length, 0)
  if (metodoColision === 'overflow') {
    return estado.tabla.filter(x => x !== null).length + estado.overflow.filter(x => x !== null).length
  }
  return estado.tabla.filter(x => x !== null).length
}

// Resultado de insertar en hash
export interface ResultadoOpHash {
  nuevoEstado: EstadoHashExt
  mensaje: Mensaje
  filaAnimada: number  // índice de fila principal animado
  ovfAnimado: number   // índice overflow animado (-1 si no aplica)
}

export function insertarHashExt(estado: EstadoHashExt, clave: string): ResultadoOpHash {
  const empty: ResultadoOpHash = { nuevoEstado: estado, mensaje: { texto: '', tipo: 'warning' }, filaAnimada: -1, ovfAnimado: -1 }
  if (!estado.inicializada) return { ...empty, mensaje: { texto: 'Primero debe crear la estructura', tipo: 'warning' } }
  const err = validarClaveHashExt(clave, estado.config.tamanoClaveHash)
  if (err) return { ...empty, mensaje: err }
  if (existeClaveGlobalHashExt(estado, clave)) return { ...empty, mensaje: { texto: `La clave "${clave}" ya existe en la estructura`, tipo: 'warning' } }

  const { metodoHash, metodoColision, tamano, baseConversion } = estado.config
  const hashPos = calcularHash(clave, metodoHash as MetodoHash, tamano, baseConversion)
  const fila = hashPos - 1

  if (metodoColision === 'enlazada') {
    const nuevaLista = estado.lista.map((l, i) => i === fila ? [...l, clave] : l)
    const nivelInsertado = nuevaLista[fila].length - 1
    return {
      nuevoEstado: { ...estado, lista: nuevaLista },
      mensaje: { texto: `Clave "${clave}" insertada en posición ${hashPos}, nodo ${nivelInsertado + 1}`, tipo: 'success' },
      filaAnimada: fila, ovfAnimado: -1,
    }
  }

  if (metodoColision === 'overflow') {
    if (estado.tabla[fila] === null) {
      const nuevaTabla = [...estado.tabla]; nuevaTabla[fila] = clave
      return { nuevoEstado: { ...estado, tabla: nuevaTabla }, mensaje: { texto: `Clave "${clave}" insertada en posición ${hashPos}`, tipo: 'success' }, filaAnimada: fila, ovfAnimado: -1 }
    }
    const posOvf = estado.overflow.indexOf(null)
    if (posOvf === -1) return { ...empty, mensaje: { texto: 'Área de desbordamiento llena', tipo: 'danger' } }
    const nuevoOverflow = [...estado.overflow]; nuevoOverflow[posOvf] = clave
    const nuevoOvfIdx = [...estado.overflowIndices]; nuevoOvfIdx[posOvf] = fila
    return {
      nuevoEstado: { ...estado, overflow: nuevoOverflow, overflowIndices: nuevoOvfIdx },
      mensaje: { texto: `Colisión en posición ${hashPos}. Clave "${clave}" en zona de desbordamiento (pos. ${posOvf + 1})`, tipo: 'success' },
      filaAnimada: fila, ovfAnimado: posOvf,
    }
  }

  return { ...empty, mensaje: { texto: 'Seleccione un método de colisión', tipo: 'warning' } }
}

export interface ResultadoBuscarHash {
  encontrado: boolean
  fila: number
  nivel: number       // nivel en lista enlazada
  ovfPos: number      // posición overflow (-1 si no aplica)
  pasos: number
  mensaje: Mensaje
}

export function buscarHashExt(estado: EstadoHashExt, clave: string): ResultadoBuscarHash {
  const noEnc: ResultadoBuscarHash = { encontrado: false, fila: -1, nivel: -1, ovfPos: -1, pasos: 0, mensaje: { texto: '', tipo: 'danger' } }
  if (!estado.inicializada) return { ...noEnc, mensaje: { texto: 'Primero debe crear la estructura', tipo: 'warning' } }
  const err = validarClaveHashExt(clave, estado.config.tamanoClaveHash)
  if (err) return { ...noEnc, mensaje: err }

  const { metodoHash, metodoColision, tamano, baseConversion } = estado.config
  const hashPos = calcularHash(clave, metodoHash as MetodoHash, tamano, baseConversion)
  const fila = hashPos - 1

  if (metodoColision === 'enlazada') {
    const lista = estado.lista[fila]
    const pos = lista.indexOf(clave)
    if (pos !== -1) return { encontrado: true, fila, nivel: pos, ovfPos: -1, pasos: pos + 1, mensaje: { texto: `Clave "${clave}" encontrada en posición ${hashPos}, nodo ${pos + 1} (${pos + 1} pasos)`, tipo: 'success' } }
    return { ...noEnc, fila, mensaje: { texto: `Clave "${clave}" no encontrada`, tipo: 'danger' } }
  }

  if (metodoColision === 'overflow') {
    if (estado.tabla[fila] === clave) return { encontrado: true, fila, nivel: 0, ovfPos: -1, pasos: 1, mensaje: { texto: `Clave "${clave}" encontrada en posición ${hashPos} (tabla principal)`, tipo: 'success' } }
    for (let o = 0; o < estado.overflowTamano; o++) {
      if (estado.overflow[o] !== null && estado.overflowIndices[o] === fila && estado.overflow[o] === clave) {
        return { encontrado: true, fila, nivel: -1, ovfPos: o, pasos: o + 2, mensaje: { texto: `Clave "${clave}" encontrada en zona de desbordamiento pos. ${o + 1} (${o + 2} pasos)`, tipo: 'success' } }
      }
    }
    return { ...noEnc, fila, mensaje: { texto: `Clave "${clave}" no encontrada`, tipo: 'danger' } }
  }

  return { ...noEnc, mensaje: { texto: 'Método de colisión no reconocido', tipo: 'warning' } }
}

export function eliminarHashExt(estado: EstadoHashExt, clave: string): { nuevoEstado: EstadoHashExt; mensaje: Mensaje; filaAnimada: number; ovfAnimado: number } {
  const vacio = { nuevoEstado: estado, mensaje: { texto: '', tipo: 'warning' as MsgTipo }, filaAnimada: -1, ovfAnimado: -1 }
  if (!estado.inicializada) return { ...vacio, mensaje: { texto: 'Primero debe crear la estructura', tipo: 'warning' } }
  const err = validarClaveHashExt(clave, estado.config.tamanoClaveHash)
  if (err) return { ...vacio, mensaje: err }

  const { metodoHash, metodoColision, tamano, baseConversion } = estado.config
  const hashPos = calcularHash(clave, metodoHash as MetodoHash, tamano, baseConversion)
  const fila = hashPos - 1

  if (metodoColision === 'enlazada') {
    const idx = estado.lista[fila].indexOf(clave)
    if (idx === -1) return { ...vacio, mensaje: { texto: `Clave "${clave}" no encontrada`, tipo: 'danger' } }
    const nuevaLista = estado.lista.map((l, i) => i === fila ? l.filter((_, j) => j !== idx) : l)
    return { nuevoEstado: { ...estado, lista: nuevaLista }, mensaje: { texto: `Clave "${clave}" eliminada de posición ${hashPos}, nodo ${idx + 1}`, tipo: 'success' }, filaAnimada: fila, ovfAnimado: -1 }
  }

  if (metodoColision === 'overflow') {
    if (estado.tabla[fila] === clave) {
      const nuevaTabla = [...estado.tabla]; nuevaTabla[fila] = null
      return { nuevoEstado: { ...estado, tabla: nuevaTabla }, mensaje: { texto: `Clave "${clave}" eliminada de posición ${hashPos}`, tipo: 'success' }, filaAnimada: fila, ovfAnimado: -1 }
    }
    for (let o = 0; o < estado.overflowTamano; o++) {
      if (estado.overflowIndices[o] === fila && estado.overflow[o] === clave) {
        const nuevoOverflow = [...estado.overflow]; nuevoOverflow[o] = null
        const nuevoOvfIdx = [...estado.overflowIndices]; nuevoOvfIdx[o] = null
        return { nuevoEstado: { ...estado, overflow: nuevoOverflow, overflowIndices: nuevoOvfIdx }, mensaje: { texto: `Clave "${clave}" eliminada de zona de desbordamiento pos. ${o + 1}`, tipo: 'success' }, filaAnimada: fila, ovfAnimado: o }
      }
    }
    return { ...vacio, mensaje: { texto: `Clave "${clave}" no encontrada`, tipo: 'danger' } }
  }

  return { ...vacio, mensaje: { texto: 'Método de colisión no reconocido', tipo: 'warning' } }
}

export function limpiarHashExt(estado: EstadoHashExt): EstadoHashExt {
  return {
    ...estado,
    tabla: new Array(estado.config.tamano).fill(null),
    lista: Array.from({ length: estado.config.tamano }, () => []),
    overflow: new Array(estado.overflowTamano).fill(null),
    overflowIndices: new Array(estado.overflowTamano).fill(null),
  }
}

export const DESCRIPCIONES_HASH: Record<string, string> = {
  modulo: 'Calcula el hash como H(k) = (k mod n) + 1.',
  cuadrado: 'Eleva la clave al cuadrado y extrae dígitos centrales + 1.',
  truncamiento: 'Toma dígitos impares de la clave y calcula la posición + 1.',
  plegamiento: 'Divide la clave en grupos y suma segmentos para obtener la posicion + 1.',
  conversionBase: 'Calcula la suma de cada dígito × base^(n-1-i), luego aplica módulo N para obtener la posición.',
}

export const DESCRIPCIONES_COLISION: Record<string, string> = {
  enlazada: 'Cada posición tiene una lista dinámica de claves enlazadas. Las colisiones se encadenan en esa lista.',
  overflow: 'Los registros que colisionan se almacenan en una zona de desbordamiento separada (≈10% del tamaño total). La búsqueda en esa zona es secuencial.',
}

// ═══════════════════════════════════════════════════════════════
// BÚSQUEDAS DINÁMICAS
// ═══════════════════════════════════════════════════════════════

export type ModoDinamica = 'total' | 'parcial'

export interface ConfigDinamicaExt {
  cubetas: number
  cubetasOrig: number
  registros: number
  digitosClave: number
  modo: ModoDinamica
}

export interface EstadoDinamica {
  config: ConfigDinamicaExt
  matriz: (string | null)[][]
  colisiones: string[][]
  ordenInsert: string[]
  inicializado: boolean
  parcialExp: { fase: number; base: number }
  parcialRed: { fase: number; base: number }
}

export interface ResultadoOperacionDin {
  nuevoEstado: EstadoDinamica
  mensaje: Mensaje
  col: number
  row: number
  colision: boolean
  colIdx: number
  expandio: boolean
  redujo: boolean
  prevCubetas?: number
  /**
   * Estado tras aplicar la operación (insertar/eliminar) PERO antes de
   * expandir o reducir la estructura. Permite animar primero la operación y
   * luego la reestructuración como pasos separados. Si no hubo
   * expansión/reducción, coincide con `nuevoEstado`.
   */
  estadoIntermedio?: EstadoDinamica
}

export interface ResultadoBuscarDin {
  encontrado: boolean
  col: number
  row: number
  colrow: number
  mensaje: Mensaje
}

export function dinHashCol(clave: string, cubetas: number): number {
  return parseInt(clave, 10) % cubetas
}

export function dinValidarClave(clave: string, digitosClave: number): Mensaje | null {
  if (!clave || !/^[0-9]+$/.test(clave)) return { texto: 'Ingrese una clave numérica válida', tipo: 'warning' }
  if (clave.length !== digitosClave) return { texto: `La clave debe tener exactamente ${digitosClave} dígitos`, tipo: 'warning' }
  return null
}

export function crearEstadoDinamica(config: ConfigDinamicaExt): EstadoDinamica {
  const { cubetas, registros } = config
  return {
    config,
    matriz: Array.from({ length: cubetas }, () => new Array(registros).fill(null)),
    colisiones: Array.from({ length: cubetas }, () => []),
    ordenInsert: [],
    inicializado: true,
    parcialExp: { fase: 0, base: 0 },
    parcialRed: { fase: 0, base: 0 },
  }
}

export function dinContarOcupados(estado: EstadoDinamica): number {
  let n = 0
  for (let c = 0; c < estado.config.cubetas; c++) {
    for (let r = 0; r < estado.config.registros; r++) { if (estado.matriz[c][r] !== null) n++ }
    n += estado.colisiones[c].length
  }
  return n
}

export interface DatosDO {
  ocupados: number
  totalCeldas: number
  porcExp: number
  porcRed: number
}

export function dinDO(estado: EstadoDinamica): DatosDO {
  const ocupados = dinContarOcupados(estado)
  const totalCeldas = estado.config.cubetas * estado.config.registros
  return { ocupados, totalCeldas, porcExp: ocupados / totalCeldas, porcRed: ocupados / estado.config.cubetas }
}

export function dinExiste(estado: EstadoDinamica, clave: string): boolean {
  for (let c = 0; c < estado.config.cubetas; c++) {
    if (estado.matriz[c].includes(clave) || estado.colisiones[c].includes(clave)) return true
  }
  return false
}

function dinInsertarUnoInterno(
  matriz: (string | null)[][],
  colisiones: string[][],
  registros: number,
  cubetas: number,
  clave: string
): { col: number; row: number; colision: boolean; colIdx: number } {
  const col = parseInt(clave, 10) % cubetas
  for (let r = 0; r < registros; r++) {
    if (matriz[col][r] === null) {
      matriz[col][r] = clave
      return { col, row: r, colision: false, colIdx: -1 }
    }
  }
  colisiones[col].push(clave)
  return { col, row: -1, colision: true, colIdx: colisiones[col].length - 1 }
}

function dinInferirBaseExpansionParcial(actual: number): number {
  for (let base = 2; base <= actual; base += 2) {
    if (base + Math.floor(base / 2) === actual) return base
  }
  return 0
}

function dinPreviewReduccionParcial(estado: EstadoDinamica): { nuevaCubetas: number; texto: string } {
  const { cubetas } = estado.config
  if (estado.parcialRed.fase === 1) {
    const objetivo = Math.max(2, Math.floor(estado.parcialRed.base / 2))
    return { nuevaCubetas: objetivo, texto: `base ${estado.parcialRed.base} → ⌊${estado.parcialRed.base}/2⌋ = ${objetivo} (Parcial 2/2)` }
  }
  const baseInferida = dinInferirBaseExpansionParcial(cubetas)
  if (baseInferida > 0) return { nuevaCubetas: baseInferida, texto: `${cubetas} viene de ${baseInferida} + ⌊${baseInferida}/2⌋ → ${baseInferida} (Parcial 2/2)` }
  const objetivo = Math.max(2, cubetas - Math.ceil(cubetas / 4))
  return { nuevaCubetas: objetivo, texto: `${cubetas} − ⌈${cubetas}/4⌉ = ${objetivo} (Parcial 1/2)` }
}

function dinReestructurar(estado: EstadoDinamica, nuevasCubetas: number): EstadoDinamica {
  const { registros } = estado.config
  const nuevaMatriz = Array.from({ length: nuevasCubetas }, () => new Array(registros).fill(null) as (string | null)[])
  const nuevasColisiones: string[][] = Array.from({ length: nuevasCubetas }, () => [])
  for (const clave of estado.ordenInsert) {
    dinInsertarUnoInterno(nuevaMatriz, nuevasColisiones, registros, nuevasCubetas, clave)
  }
  return {
    ...estado,
    config: { ...estado.config, cubetas: nuevasCubetas },
    matriz: nuevaMatriz,
    colisiones: nuevasColisiones,
  }
}

export function insertarDinamica(estado: EstadoDinamica, clave: string): ResultadoOperacionDin {
  const vacio: ResultadoOperacionDin = { nuevoEstado: estado, mensaje: { texto: '', tipo: 'warning' }, col: -1, row: -1, colision: false, colIdx: -1, expandio: false, redujo: false }
  if (!estado.inicializado) return { ...vacio, mensaje: { texto: 'Primero debe crear la estructura', tipo: 'warning' } }
  const err = dinValidarClave(clave, estado.config.digitosClave)
  if (err) return { ...vacio, mensaje: err }
  if (dinExiste(estado, clave)) return { ...vacio, mensaje: { texto: `La clave "${clave}" ya existe en la estructura`, tipo: 'warning' } }

  // Insertar
  const nuevaMatriz = estado.matriz.map(col => [...col]) as (string | null)[][]
  const nuevasColisiones = estado.colisiones.map(c => [...c])
  const res = dinInsertarUnoInterno(nuevaMatriz, nuevasColisiones, estado.config.registros, estado.config.cubetas, clave)
  const nuevoOrden = [...estado.ordenInsert, clave]

  let nuevoEstado: EstadoDinamica = { ...estado, matriz: nuevaMatriz, colisiones: nuevasColisiones, ordenInsert: nuevoOrden }
  const { porcExp } = dinDO(nuevoEstado)

  // Snapshot tras la inserción, antes de cualquier expansión.
  const estadoIntermedio = nuevoEstado

  if (porcExp >= 0.75) {
    // Expandir
    const prevCubetas = nuevoEstado.config.cubetas
    let nuevasCubetas: number
    let parcialExp = { ...nuevoEstado.parcialExp }
    if (estado.config.modo === 'total') {
      nuevasCubetas = prevCubetas * 2
    } else {
      if (parcialExp.fase === 0) {
        parcialExp = { base: prevCubetas, fase: 1 }
        nuevasCubetas = prevCubetas + Math.floor(prevCubetas / 2)
      } else {
        nuevasCubetas = parcialExp.base * 2
        parcialExp = { fase: 0, base: 0 }
      }
    }
    nuevoEstado = dinReestructurar(nuevoEstado, nuevasCubetas)
    nuevoEstado = { ...nuevoEstado, parcialExp, parcialRed: { fase: 0, base: 0 } }
    return {
      nuevoEstado,
      mensaje: { texto: `H(${clave}) = ${res.col} → Clave insertada. D.O. ≥ 75% → Expansión: ${prevCubetas} → ${nuevasCubetas} cubetas`, tipo: 'info' },
      col: res.col, row: res.row, colision: res.colision, colIdx: res.colIdx, expandio: true, redujo: false, prevCubetas,
      estadoIntermedio,
    }
  }

  return {
    nuevoEstado,
    mensaje: { texto: `H(${clave}) = ${clave} mod ${estado.config.cubetas} = ${res.col} → Cubeta ${res.col}${res.colision ? ` — ¡Colisión! Desbordamiento #${res.colIdx + 1}` : ''}`, tipo: res.colision ? 'warning' : 'success' },
    col: res.col, row: res.row, colision: res.colision, colIdx: res.colIdx, expandio: false, redujo: false,
    estadoIntermedio,
  }
}

export function buscarDinamica(estado: EstadoDinamica, clave: string): ResultadoBuscarDin {
  const vacio: ResultadoBuscarDin = { encontrado: false, col: -1, row: -1, colrow: -1, mensaje: { texto: '', tipo: 'danger' } }
  if (!estado.inicializado) return { ...vacio, mensaje: { texto: 'Primero debe crear la estructura', tipo: 'warning' } }
  const err = dinValidarClave(clave, estado.config.digitosClave)
  if (err) return { ...vacio, mensaje: err }

  const col = dinHashCol(clave, estado.config.cubetas)
  for (let r = 0; r < estado.config.registros; r++) {
    if (estado.matriz[col][r] === clave) return { encontrado: true, col, row: r, colrow: -1, mensaje: { texto: `Clave "${clave}" encontrada en Cubeta ${col}, Fila ${r + 1}`, tipo: 'success' } }
  }
  const ci = estado.colisiones[col].indexOf(clave)
  if (ci !== -1) return { encontrado: true, col, row: -1, colrow: ci, mensaje: { texto: `Clave "${clave}" encontrada en Cubeta ${col}, Colisión #${ci + 1}`, tipo: 'success' } }
  return { ...vacio, col, mensaje: { texto: `Clave "${clave}" no encontrada`, tipo: 'danger' } }
}

export function eliminarDinamica(estado: EstadoDinamica, clave: string): ResultadoOperacionDin {
  const vacio: ResultadoOperacionDin = { nuevoEstado: estado, mensaje: { texto: '', tipo: 'warning' }, col: -1, row: -1, colision: false, colIdx: -1, expandio: false, redujo: false }
  if (!estado.inicializado) return { ...vacio, mensaje: { texto: 'Primero debe crear la estructura', tipo: 'warning' } }
  const err = dinValidarClave(clave, estado.config.digitosClave)
  if (err) return { ...vacio, mensaje: err }

  const col = dinHashCol(clave, estado.config.cubetas)
  let foundRow = -1
  let foundColrow = -1

  for (let r = 0; r < estado.config.registros; r++) {
    if (estado.matriz[col][r] === clave) { foundRow = r; break }
  }
  if (foundRow === -1) {
    foundColrow = estado.colisiones[col].indexOf(clave)
    if (foundColrow === -1) return { ...vacio, mensaje: { texto: `La clave "${clave}" no existe en la estructura`, tipo: 'danger' } }
  }

  const nuevoOrden = estado.ordenInsert.filter(c => c !== clave)
  let nuevoEstado: EstadoDinamica = { ...estado, ordenInsert: nuevoOrden }

  // Eliminar físicamente
  if (foundRow !== -1) {
    const nuevaMatriz = nuevoEstado.matriz.map(c => [...c]) as (string | null)[][]
    nuevaMatriz[col][foundRow] = null
    if (nuevoEstado.colisiones[col].length > 0) {
      const nuevasColisiones = nuevoEstado.colisiones.map(c => [...c])
      nuevaMatriz[col][foundRow] = nuevasColisiones[col].shift()!
      nuevoEstado = { ...nuevoEstado, matriz: nuevaMatriz, colisiones: nuevasColisiones }
    } else {
      nuevoEstado = { ...nuevoEstado, matriz: nuevaMatriz }
    }
  } else {
    const nuevasColisiones = nuevoEstado.colisiones.map(c => [...c])
    nuevasColisiones[col].splice(foundColrow, 1)
    nuevoEstado = { ...nuevoEstado, colisiones: nuevasColisiones }
  }

  const { porcRed } = dinDO(nuevoEstado)
  const ub = foundRow !== -1 ? `Fila ${foundRow + 1}` : `Colisión #${foundColrow + 1}`

  // Snapshot tras la eliminación, antes de cualquier reducción.
  const estadoIntermedio = nuevoEstado

  if (porcRed * 100 < 112 && nuevoEstado.config.cubetas > 2) {
    const prevCubetas = nuevoEstado.config.cubetas
    let nuevasCubetas: number
    let parcialRed = { ...nuevoEstado.parcialRed }
    if (estado.config.modo === 'total') {
      nuevasCubetas = Math.floor(prevCubetas / 2)
    } else {
      const preview = dinPreviewReduccionParcial(nuevoEstado)
      nuevasCubetas = preview.nuevaCubetas
      if (nuevoEstado.parcialRed.fase === 1) parcialRed = { fase: 0, base: 0 }
      else {
        const baseInferida = dinInferirBaseExpansionParcial(prevCubetas)
        if (baseInferida === 0) parcialRed = { fase: 1, base: prevCubetas }
        else parcialRed = { fase: 0, base: 0 }
      }
    }
    if (nuevasCubetas >= 2) {
      nuevoEstado = dinReestructurar(nuevoEstado, nuevasCubetas)
      nuevoEstado = { ...nuevoEstado, parcialRed, parcialExp: { fase: 0, base: 0 } }
      return {
        nuevoEstado,
        mensaje: { texto: `Clave "${clave}" eliminada de Cubeta ${col}, ${ub}. D.O. < 112% → Reducción: ${prevCubetas} → ${nuevasCubetas} cubetas`, tipo: 'info' },
        col, row: foundRow, colision: foundRow === -1, colIdx: foundColrow, expandio: false, redujo: true, prevCubetas,
        estadoIntermedio,
      }
    }
  }

  return {
    nuevoEstado,
    mensaje: { texto: `Clave "${clave}" eliminada de Cubeta ${col}, ${ub}. D.O. Red = ${(porcRed * 100).toFixed(1)}%`, tipo: 'success' },
    col, row: foundRow, colision: foundRow === -1, colIdx: foundColrow, expandio: false, redujo: false,
    estadoIntermedio,
  }
}

export function limpiarDinamica(estado: EstadoDinamica): EstadoDinamica {
  const { cubetasOrig, registros } = estado.config
  return {
    ...estado,
    config: { ...estado.config, cubetas: cubetasOrig },
    matriz: Array.from({ length: cubetasOrig }, () => new Array(registros).fill(null)),
    colisiones: Array.from({ length: cubetasOrig }, () => []),
    ordenInsert: [],
    parcialExp: { fase: 0, base: 0 },
    parcialRed: { fase: 0, base: 0 },
  }
}
