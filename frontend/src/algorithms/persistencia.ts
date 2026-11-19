/**
 * Persistencia del Módulo de Búsqueda — Guardar / Cargar estructuras en .json
 *
 * Objetivo: una estructura guardada desde una búsqueda puede reutilizarse en
 * OTRA búsqueda siempre que sean COMPATIBLES.
 *
 * Idea central: no guardamos la estructura ya construida (slots ordenados,
 * tabla hash, árbol), sino la LISTA DE CLAVES base. Al cargar, la vista destino
 * reconstruye su propia estructura reinsertando esas claves. Así una lista
 * guardada en "secuencial" puede cargarse en "binaria" o "hashing", y una lista
 * de un "arbol_digital" puede cargarse en "arbol_residuo".
 */
import type { ConfigEstructura, TemaAlgoritmo } from './types'

// ---------------------------------------------------------------------------
// Familias de compatibilidad
// ---------------------------------------------------------------------------
// - numerica: claves numéricas en arreglo/tabla (secuencial, binaria, hashing)
// - ascii:    claves de texto en árboles por bits (arbol_digital, arbol_residuo)
export type FamiliaBusqueda = 'numerica' | 'ascii'

const FAMILIA_POR_TIPO: Partial<Record<TemaAlgoritmo, FamiliaBusqueda>> = {
  secuencial: 'numerica',
  binaria: 'numerica',
  hashing: 'numerica',
  arbol_digital: 'ascii',
  arbol_residuo: 'ascii',
}

const NOMBRE_FAMILIA: Record<FamiliaBusqueda, string> = {
  numerica: 'búsquedas numéricas (secuencial, binaria, hashing)',
  ascii: 'árboles por residuos (árbol digital, árbol de residuo)',
}

const NOMBRE_TIPO: Partial<Record<TemaAlgoritmo, string>> = {
  secuencial: 'Búsqueda Secuencial',
  binaria: 'Búsqueda Binaria',
  hashing: 'Hashing',
  arbol_digital: 'Árbol Digital',
  arbol_residuo: 'Árbol de Residuo',
}

/** Familia de compatibilidad de un tipo de búsqueda (undefined si no aplica). */
export function familiaDe(tipo: TemaAlgoritmo): FamiliaBusqueda | undefined {
  return FAMILIA_POR_TIPO[tipo]
}

// ---------------------------------------------------------------------------
// Formato del archivo .json
// ---------------------------------------------------------------------------
export const FORMATO_BUSQUEDA = 'novastudent-busqueda' as const
export const VERSION_BUSQUEDA = 1 as const

export interface ArchivoBusqueda {
  /** Discriminador del formato — valida que el .json es de este módulo. */
  formato: typeof FORMATO_BUSQUEDA
  version: number
  /** Tipo de búsqueda desde el que se guardó (informativo). */
  tipoOrigen: TemaAlgoritmo
  /** Grupo de compatibilidad. Decide en qué otras búsquedas puede cargarse. */
  familia: FamiliaBusqueda
  /** Configuración de la estructura de origen (n, longitud, hash...). Opcional. */
  config?: ConfigEstructura
  /** Datos base: la lista de claves. La vista destino reconstruye con ellas. */
  claves: (number | string)[]
  /** Marca temporal ISO de cuándo se guardó. */
  guardadoEn: string
}

// ---------------------------------------------------------------------------
// Construcción del archivo
// ---------------------------------------------------------------------------
export function crearArchivoBusqueda(
  tipoOrigen: TemaAlgoritmo,
  claves: (number | string)[],
  config?: ConfigEstructura,
): ArchivoBusqueda {
  const familia = familiaDe(tipoOrigen)
  if (!familia) {
    throw new Error(`El tipo de búsqueda "${tipoOrigen}" no admite guardado.`)
  }
  return {
    formato: FORMATO_BUSQUEDA,
    version: VERSION_BUSQUEDA,
    tipoOrigen,
    familia,
    config,
    claves,
    guardadoEn: new Date().toISOString(),
  }
}

// ---------------------------------------------------------------------------
// Descarga a archivo .json (Blob — funciona en navegador y webview Tauri)
// ---------------------------------------------------------------------------
export function descargarArchivoBusqueda(archivo: ArchivoBusqueda, nombreBase?: string): void {
  const nombre = `${nombreBase ?? archivo.tipoOrigen}.json`
  const json = JSON.stringify(archivo, null, 2)
  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nombre
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

// ---------------------------------------------------------------------------
// Lectura y validación
// ---------------------------------------------------------------------------
export interface ResultadoCarga {
  ok: boolean
  /** Mensaje para mostrar al usuario (éxito o motivo del rechazo). */
  mensaje: string
  archivo?: ArchivoBusqueda
}

/** Valida que un objeto arbitrario tenga la forma de ArchivoBusqueda. */
function esArchivoBusqueda(x: unknown): x is ArchivoBusqueda {
  if (!x || typeof x !== 'object') return false
  const o = x as Record<string, unknown>
  return (
    o.formato === FORMATO_BUSQUEDA &&
    typeof o.familia === 'string' &&
    Array.isArray(o.claves)
  )
}

/**
 * Lee un File (seleccionado por el usuario) y valida el formato y la
 * compatibilidad con el tipo de búsqueda destino.
 */
export async function leerArchivoBusqueda(
  file: File,
  tipoDestino: TemaAlgoritmo,
): Promise<ResultadoCarga> {
  let texto: string
  try {
    texto = await file.text()
  } catch {
    return { ok: false, mensaje: 'No se pudo leer el archivo seleccionado.' }
  }

  let datos: unknown
  try {
    datos = JSON.parse(texto)
  } catch {
    return { ok: false, mensaje: 'El archivo no es un JSON válido.' }
  }

  if (!esArchivoBusqueda(datos)) {
    return {
      ok: false,
      mensaje: 'El archivo no corresponde a una estructura de búsqueda de NovaStudent.',
    }
  }

  const familiaDestino = familiaDe(tipoDestino)
  if (!familiaDestino) {
    return { ok: false, mensaje: 'Esta búsqueda no admite carga de archivos.' }
  }

  // Validación de compatibilidad (lo primero, según requisito).
  if (datos.familia !== familiaDestino) {
    const origen = NOMBRE_TIPO[datos.tipoOrigen] ?? datos.tipoOrigen
    return {
      ok: false,
      mensaje:
        `Estructura incompatible: el archivo proviene de "${origen}" (${NOMBRE_FAMILIA[datos.familia]}) ` +
        `y no puede cargarse en ${NOMBRE_FAMILIA[familiaDestino]}.`,
    }
  }

  // Normalizar el tipo de las claves según la familia destino.
  const clavesNormalizadas = normalizarClaves(datos.claves, familiaDestino)

  const origen = NOMBRE_TIPO[datos.tipoOrigen] ?? datos.tipoOrigen
  const mismoTipo = datos.tipoOrigen === tipoDestino
  const mensaje = mismoTipo
    ? `Estructura cargada (${clavesNormalizadas.length} claves).`
    : `Estructura compatible cargada desde "${origen}" (${clavesNormalizadas.length} claves reconstruidas).`

  return {
    ok: true,
    mensaje,
    archivo: { ...datos, claves: clavesNormalizadas },
  }
}

/** Asegura number[] para familia numérica y string[] para familia ascii. */
function normalizarClaves(
  claves: (number | string)[],
  familia: FamiliaBusqueda,
): (number | string)[] {
  if (familia === 'numerica') {
    return claves
      .map(c => (typeof c === 'number' ? c : Number(c)))
      .filter(c => Number.isFinite(c))
  }
  // ascii
  return claves.map(c => String(c)).filter(c => c.length > 0)
}
