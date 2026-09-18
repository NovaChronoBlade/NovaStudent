/**
 * Tipos exactos definidos en docs/06-algoritmos-busqueda.md
 * Cada tipo de "paso" es un snapshot del estado del algoritmo en un momento.
 * El componente visual NUNCA ejecuta el algoritmo — solo consume este arreglo.
 */

// --- Fases de operación ---
export type FaseOperacion = 'busqueda' | 'coincidencia' | 'desplazamiento' | 'eliminado' | 'completado' | 'no_encontrado'

// --- Búsqueda Secuencial ---
export interface PasoSecuencial {
  indiceActual: number      // -1 = inicio/fin, >= 0 = índice evaluado
  encontrado: boolean
  mensaje: string
  lineaPseudocodigo: number
  // Campos opcionales para animación interactiva de eliminación
  slotsSnapshot?: (number | null)[]
  fase?: FaseOperacion
  indiceDestino?: number
  tipoOperacion?: 'buscar' | 'eliminar'
}

// --- Búsqueda Binaria ---
export interface PasoBinaria {
  low: number
  high: number
  mid: number               // -1 = estado inicial o no hay mid aún
  encontrado?: boolean
  mensaje: string
  lineaPseudocodigo: number
  // Campos opcionales para animación interactiva de eliminación
  slotsSnapshot?: (number | null)[]
  fase?: FaseOperacion
  indiceDestino?: number
  tipoOperacion?: 'buscar' | 'eliminar'
}

// --- Hashing: método del módulo ---
export interface PasoHash {
  clave: number
  indiceCalculado: number
  colision: boolean
  mensaje: string
  lineaPseudocodigo: number
  // Campos opcionales para animación interactiva de eliminación
  tablaSnapshot?: number[][]
  fase?: FaseOperacion
  tipoOperacion?: 'buscar' | 'eliminar' | 'insertar'
}

// --- Colisión: encadenamiento ---
export interface PasoColision {
  indice: number
  cadenaActual: number[]
  valorInsertado: number
  mensaje: string
  lineaPseudocodigo: number
}

// --- Árboles (Digital / Residuo) ---
export interface PasoArbol {
  nodoActualId: string | null
  encontrado?: boolean
  mensaje: string
  lineaPseudocodigo: number
  fase?: FaseOperacion
  tipoOperacion?: 'buscar' | 'eliminar' | 'insertar'
}

// --- Búsqueda Externa (Bloques) ---
export interface PasoExterna {
  bloqueActivo: number | null
  indiceEnBloque: number
  encontrado: boolean
  mensaje: string
  fase: FaseOperacion | 'cargar_bloque' | 'lectura_indice'
  lineaPseudocodigo: number
}

export type FuncionHash = 'mod' | 'cuadrado' | 'plegamiento' | 'truncamiento' | 'modulo' | 'conversionBase'
export type ResolutorColision = 'anidados' | 'lineal' | 'cuadratica' | 'doble' | 'enlazada' | 'overflow'

// --- Configuración de la estructura (paso de setup) ---
export interface ConfigEstructura {
  n: number
  longitud: number          // dígitos aceptados (1→0-9, 2→10-99, etc.)
  b?: number                // tamaño de bloque (para búsquedas externas)
  funcionHash?: FuncionHash
  resolutor?: ResolutorColision
  modoDinamica?: string
  baseConversion?: number
}

// --- Helpers de rango según longitud ---
export function rangoSegunLongitud(longitud: number): { min: number; max: number } {
  if (longitud === 1) return { min: 0, max: 9 }
  const min = Math.pow(10, longitud - 1)
  const max = Math.pow(10, longitud) - 1
  return { min, max }
}

// --- Tipos de tema y etapa de navegación ---
export type TemaAlgoritmo = 'secuencial' | 'binaria' | 'hashing' | 'arbol_digital' | 'arbol_residuo' | 'huffman' | 'secuencial-externa' | 'binaria-indexada' | 'hashing-externo' | 'arboles-b' | 'dinamica'
export type EtapaVista = 'config' | 'estructura' | 'operaciones'

// --- Líneas de pseudocódigo por algoritmo ---
export const PSEUDO_SECUENCIAL = [
  { numero: 1, texto: 'i ← 0', sangria: 0 },
  { numero: 2, texto: 'mientras i < n hacer', sangria: 0 },
  { numero: 3, texto: '  si arr[i] = objetivo → retornar i  ✓', sangria: 1 },
  { numero: 4, texto: '  i ← i + 1', sangria: 1 },
  { numero: 5, texto: 'retornar −1  (no encontrado)', sangria: 0 },
]

export const PSEUDO_BINARIA = [
  { numero: 1, texto: 'low ← 0,  high ← n − 1', sangria: 0 },
  { numero: 2, texto: 'mientras low ≤ high hacer', sangria: 0 },
  { numero: 3, texto: '  mid ← ⌊(low + high) / 2⌋', sangria: 1 },
  { numero: 4, texto: '  si arr[mid] = objetivo → retornar mid  ✓', sangria: 1 },
  { numero: 5, texto: '  si arr[mid] < objetivo → low ← mid + 1', sangria: 1 },
  { numero: 6, texto: '  sino → high ← mid − 1', sangria: 1 },
  { numero: 7, texto: 'retornar −1  (no encontrado)', sangria: 0 },
]

export const PSEUDO_HASH = [
  { numero: 1, texto: 'índice ← calcularFuncionHash(clave, tamaño)', sangria: 0 },
  { numero: 2, texto: 'si tabla[índice] = ∅ → insertar  ✓', sangria: 0 },
  { numero: 3, texto: 'sino → ¡COLISIÓN DETECTADA!', sangria: 0 },
  { numero: 4, texto: '  aplicar técnica de solución de colisiones...', sangria: 1 },
  { numero: 5, texto: 'fin', sangria: 0 },
]

export const PSEUDO_ENCADENAMIENTO = [
  { numero: 1, texto: 'cadena ← tabla[índice]', sangria: 0 },
  { numero: 2, texto: 'agregar clave al final de cadena (Arreglos Anidados)', sangria: 0 },
  { numero: 3, texto: 'tabla[índice] ← cadena  ✓', sangria: 0 },
]

export const PSEUDO_LINEAL = [
  { numero: 1, texto: 'i ← 0, pos ← h(clave)', sangria: 0 },
  { numero: 2, texto: 'mientras tabla[pos] ≠ ∅ hacer', sangria: 0 },
  { numero: 3, texto: '  i ← i + 1;  pos ← (h(clave) + i) mod N', sangria: 1 },
  { numero: 4, texto: 'tabla[pos] ← clave  ✓', sangria: 0 },
]

export const PSEUDO_CUADRATICA = [
  { numero: 1, texto: 'i ← 0, pos ← h(clave)', sangria: 0 },
  { numero: 2, texto: 'mientras tabla[pos] ≠ ∅ hacer', sangria: 0 },
  { numero: 3, texto: '  i ← i + 1;  pos ← (h(clave) + i²) mod N', sangria: 1 },
  { numero: 4, texto: 'tabla[pos] ← clave  ✓', sangria: 0 },
]

export const PSEUDO_DOBLE = [
  { numero: 1, texto: 'h1 ← h(clave),  h2 ← 1 + (clave mod (N - 1))', sangria: 0 },
  { numero: 2, texto: 'i ← 0, pos ← h1', sangria: 0 },
  { numero: 3, texto: 'mientras tabla[pos] ≠ ∅ hacer', sangria: 1 },
  { numero: 4, texto: '  i ← i + 1;  pos ← (h1 + i * h2) mod N', sangria: 1 },
  { numero: 5, texto: 'tabla[pos] ← clave  ✓', sangria: 0 },
]

export const PSEUDO_ELIMINAR_SECUENCIAL = [
  { numero: 1, texto: 'pos ← buscarSecuencial(arr, objetivo)', sangria: 0 },
  { numero: 2, texto: 'si pos = −1 → retornar (no encontrado)', sangria: 0 },
  { numero: 3, texto: 'para j ← pos hasta n − 2 hacer', sangria: 0 },
  { numero: 4, texto: '  arr[j] ← arr[j + 1]  (desplazar izquierda)', sangria: 1 },
  { numero: 5, texto: 'arr[n − 1] ← ∅  (compactado)  ✓', sangria: 0 },
]

export const PSEUDO_ELIMINAR_BINARIA = [
  { numero: 1, texto: 'pos ← buscarBinaria(arr, objetivo)', sangria: 0 },
  { numero: 2, texto: 'si pos = −1 → retornar (no encontrado)', sangria: 0 },
  { numero: 3, texto: 'para j ← pos hasta n − 2 hacer', sangria: 0 },
  { numero: 4, texto: '  arr[j] ← arr[j + 1]  (compactar ordenado)', sangria: 1 },
  { numero: 5, texto: 'arr[n − 1] ← ∅  (liberar slot)  ✓', sangria: 0 },
]

export const PSEUDO_ELIMINAR_HASH = [
  { numero: 1, texto: 'índice ← calcularFuncionHash(objetivo, tamaño)', sangria: 0 },
  { numero: 2, texto: 'si resolutor = Encadenamiento:', sangria: 0 },
  { numero: 3, texto: '  remover objetivo de tabla[índice]  ✓', sangria: 1 },
  { numero: 4, texto: 'sino (Direccionamiento Abierto):', sangria: 0 },
  { numero: 5, texto: '  buscar y liberar celda, reorganizar colisiones  ✓', sangria: 1 },
]

export const PSEUDO_ARBOL_DIGITAL = [
  { numero: 1, texto: 'curr ← raiz, prof ← 0', sangria: 0 },
  { numero: 2, texto: 'mientras curr ≠ null y prof < 8 hacer', sangria: 0 },
  { numero: 3, texto: '  si curr.clave = objetivo → retornar curr  ✓', sangria: 1 },
  { numero: 4, texto: '  bit ← obtenerBit(objetivo, prof)', sangria: 1 },
  { numero: 5, texto: '  curr ← bit = 0 ? curr.izq : curr.der', sangria: 1 },
  { numero: 6, texto: '  prof ← prof + 1', sangria: 1 },
  { numero: 7, texto: 'retornar no_encontrado', sangria: 0 },
]

export const PSEUDO_ARBOL_RESIDUO = [
  { numero: 1, texto: 'curr ← raiz, prof ← 0', sangria: 0 },
  { numero: 2, texto: 'mientras curr ≠ null y prof < 4 hacer', sangria: 0 },
  { numero: 3, texto: '  si curr.clave = objetivo → retornar curr  ✓', sangria: 1 },
  { numero: 4, texto: '  bits ← obtenerBits(objetivo, prof)', sangria: 1 },
  { numero: 5, texto: '  curr ← curr.hijos[bits]', sangria: 1 },
  { numero: 6, texto: '  prof ← prof + 1', sangria: 1 },
  { numero: 7, texto: 'retornar no_encontrado', sangria: 0 },
]

export const PSEUDO_EXTERNA_SECUENCIAL = [
  { numero: 1, texto: 'para cada bloque en disco hacer:', sangria: 0 },
  { numero: 2, texto: '  cargar bloque a memoria principal (I/O)', sangria: 1 },
  { numero: 3, texto: '  para cada registro en bloque hacer:', sangria: 1 },
  { numero: 4, texto: '    si registro = objetivo → retornar (Encontrado) ✓', sangria: 2 },
  { numero: 5, texto: '    si registro > objetivo → romper (No está)', sangria: 2 },
  { numero: 6, texto: 'retornar no_encontrado', sangria: 0 }
]

export const PSEUDO_EXTERNA_INDEXADA = [
  { numero: 1, texto: 'cargar bloque índice a memoria', sangria: 0 },
  { numero: 2, texto: 'para cada entrada i en índice hacer:', sangria: 0 },
  { numero: 3, texto: '  si objetivo ≤ max_bloque[i]:', sangria: 1 },
  { numero: 4, texto: '    cargar bloque i a memoria principal (I/O)', sangria: 2 },
  { numero: 5, texto: '    realizar búsqueda binaria en bloque i', sangria: 2 },
  { numero: 6, texto: '    si encontrado → retornar ✓', sangria: 2 },
  { numero: 7, texto: '    sino → retornar no_encontrado', sangria: 2 },
  { numero: 8, texto: 'retornar no_encontrado', sangria: 0 }
]
