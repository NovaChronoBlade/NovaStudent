/**
 * Lógica pura de Búsqueda Secuencial y Binaria.
 * Spec exacta: docs/06-algoritmos-busqueda.md
 * NUNCA toca el DOM ni React — solo genera arreglos de pasos.
 */
import type { PasoSecuencial, PasoBinaria } from './types'

// ---------------------------------------------------------------------------
// 1. Búsqueda Secuencial
// ---------------------------------------------------------------------------
export function busquedaSecuencial(arr: number[], target: number): PasoSecuencial[] {
  const pasos: PasoSecuencial[] = []

  pasos.push({
    indiceActual: -1,
    encontrado: false,
    mensaje: `Iniciando búsqueda secuencial de ${target} en ${arr.length} elemento(s).`,
    lineaPseudocodigo: 1,
  })

  for (let i = 0; i < arr.length; i++) {
    const esIgual = arr[i] === target
    pasos.push({
      indiceActual: i,
      encontrado: esIgual,
      mensaje: esIgual
        ? `✓ Posición ${i}: valor ${arr[i]} = ${target}. ¡Encontrado!`
        : `Posición ${i}: valor ${arr[i]} ≠ ${target}. Continuar.`,
      lineaPseudocodigo: esIgual ? 3 : 2,
    })
    if (esIgual) return pasos
  }

  pasos.push({
    indiceActual: -1,
    encontrado: false,
    mensaje: `El valor ${target} no se encontró en ninguna de las ${arr.length} posiciones.`,
    lineaPseudocodigo: 5,
  })

  return pasos
}

// ---------------------------------------------------------------------------
// 2. Búsqueda Binaria
// Requiere arreglo ORDENADO — el caller debe garantizarlo o mostrar advertencia.
// ---------------------------------------------------------------------------
export function busquedaBinaria(arr: number[], target: number): PasoBinaria[] {
  const pasos: PasoBinaria[] = []
  let low = 0
  let high = arr.length - 1

  pasos.push({
    low,
    high,
    mid: -1,
    mensaje: `Inicio: low=${low}, high=${high}. Arreglo de ${arr.length} elemento(s).`,
    lineaPseudocodigo: 1,
  })

  while (low <= high) {
    const mid = Math.floor((low + high) / 2)

    pasos.push({
      low,
      high,
      mid,
      mensaje: `mid=${mid} (valor ${arr[mid]}). Rango activo [${low}…${high}].`,
      lineaPseudocodigo: 3,
    })

    if (arr[mid] === target) {
      pasos.push({
        low,
        high,
        mid,
        encontrado: true,
        mensaje: `✓ arr[${mid}] = ${arr[mid]} = ${target}. ¡Encontrado en índice ${mid}!`,
        lineaPseudocodigo: 4,
      })
      return pasos
    }

    if (arr[mid] < target) {
      pasos.push({
        low,
        high,
        mid,
        mensaje: `arr[${mid}]=${arr[mid]} < ${target} → Descartamos mitad izquierda. low = ${mid + 1}.`,
        lineaPseudocodigo: 5,
      })
      low = mid + 1
    } else {
      pasos.push({
        low,
        high,
        mid,
        mensaje: `arr[${mid}]=${arr[mid]} > ${target} → Descartamos mitad derecha. high = ${mid - 1}.`,
        lineaPseudocodigo: 6,
      })
      high = mid - 1
    }
  }

  pasos.push({
    low,
    high: Math.max(high, 0),
    mid: -1,
    mensaje: `low(${low}) > high(${high}): ${target} no está en el arreglo.`,
    lineaPseudocodigo: 7,
  })

  return pasos
}

// ---------------------------------------------------------------------------
// Helpers para manipular arreglos con slots null
// ---------------------------------------------------------------------------

/** Inserta un valor ordenado, manteniendo los null al final */
export function insertarOrdenado(
  slots: (number | null)[],
  valor: number
): (number | null)[] {
  const valores = slots.filter((v): v is number => v !== null)
  valores.push(valor)
  valores.sort((a, b) => a - b)
  const n = slots.length
  const result: (number | null)[] = [...valores, ...Array(n - valores.length).fill(null)]
  return result
}

/** Elimina un valor del arreglo, compactando hacia la izquierda */
export function eliminarDelArreglo(
  slots: (number | null)[],
  valor: number
): (number | null)[] {
  const valores = slots.filter((v): v is number => v !== null && v !== valor)
  const n = slots.length
  return [...valores, ...Array(n - valores.length).fill(null)]
}

/** Edita un valor manteniendo el orden */
export function editarEnArreglo(
  slots: (number | null)[],
  valorAntiguo: number,
  valorNuevo: number
): (number | null)[] {
  const sinAntiguo = eliminarDelArreglo(slots, valorAntiguo)
  return insertarOrdenado(sinAntiguo, valorNuevo)
}

/** Genera valores aleatorios válidos según la longitud configurada */
export function generarAleatorios(n: number, longitud: number, existentes: (number | null)[]): number[] {
  const { min, max } = rangoLongitud(longitud)
  const set = new Set(existentes.filter((v): v is number => v !== null))
  const result: number[] = []
  let intentos = 0
  while (result.length < n && intentos < 10000) {
    const v = Math.floor(Math.random() * (max - min + 1)) + min
    if (!set.has(v) && !result.includes(v)) result.push(v)
    intentos++
  }
  return result
}

export function rangoLongitud(longitud: number): { min: number; max: number } {
  if (longitud === 1) return { min: 0, max: 9 }
  return { min: Math.pow(10, longitud - 1), max: Math.pow(10, longitud) - 1 }
}
