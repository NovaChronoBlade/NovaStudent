/**
 * Lógica pura de Búsqueda Secuencial y Binaria.
 * Spec exacta: docs/06-algoritmos-busqueda.md
 * NUNCA toca el DOM ni React — solo genera arreglos de pasos.
 */
import type { PasoSecuencial, PasoBinaria } from './types'

// Convierte índice 0-based a etiqueta 1-based para mensajes de usuario
const p = (i: number) => i + 1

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
        ? `✓ Posición ${p(i)}: clave ${arr[i]} = ${target}. ¡Encontrado!`
        : `Posición ${p(i)}: clave ${arr[i]} ≠ ${target}. Continuar.`,
      lineaPseudocodigo: esIgual ? 3 : 2,
    })
    if (esIgual) return pasos
  }

  pasos.push({
    indiceActual: -1,
    encontrado: false,
    mensaje: `El clave ${target} no se encontró en ninguna de las ${arr.length} posiciones.`,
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
    mensaje: `Inicio: low=${p(low)}, high=${p(high)}. Arreglo de ${arr.length} elemento(s).`,
    lineaPseudocodigo: 1,
  })

  while (low <= high) {
    const mid = Math.floor((low + high) / 2)

    pasos.push({
      low,
      high,
      mid,
      mensaje: `mid=posición ${p(mid)} (clave ${arr[mid]}). Rango activo [${p(low)}…${p(high)}].`,
      lineaPseudocodigo: 3,
    })

    if (arr[mid] === target) {
      pasos.push({
        low,
        high,
        mid,
        encontrado: true,
        mensaje: `✓ arr[${p(mid)}] = ${arr[mid]} = ${target}. ¡Encontrado en posición ${p(mid)}!`,
        lineaPseudocodigo: 4,
      })
      return pasos
    }

    if (arr[mid] < target) {
      pasos.push({
        low,
        high,
        mid,
        mensaje: `arr[${p(mid)}]=${arr[mid]} < ${target} → Descartamos mitad izquierda. low = posición ${p(mid + 1)}.`,
        lineaPseudocodigo: 5,
      })
      low = mid + 1
    } else {
      pasos.push({
        low,
        high,
        mid,
        mensaje: `arr[${p(mid)}]=${arr[mid]} > ${target} → Descartamos mitad derecha. high = posición ${p(mid - 1)}.`,
        lineaPseudocodigo: 6,
      })
      high = mid - 1
    }
  }

  pasos.push({
    low,
    high: Math.max(high, 0),
    mid: -1,
    mensaje: `low(${p(low)}) > high(${p(high)}): ${target} no está en el arreglo.`,
    lineaPseudocodigo: 7,
  })

  return pasos
}


// ---------------------------------------------------------------------------
// 3. Eliminación Secuencial (con animación de búsqueda + desplazamiento)
// ---------------------------------------------------------------------------
export function eliminacionSecuencial(slots: (number | null)[], target: number): PasoSecuencial[] {
  const pasos: PasoSecuencial[] = []
  const initialSlots = [...slots]
  const count = slots.filter((v): v is number => v !== null).length

  pasos.push({
    indiceActual: -1,
    encontrado: false,
    mensaje: `Iniciando búsqueda para eliminar el clave ${target} en el arreglo (${count} elemento(s)).`,
    lineaPseudocodigo: 1,
    slotsSnapshot: [...initialSlots],
    fase: 'busqueda',
    tipoOperacion: 'eliminar',
  })

  let foundIndex = -1
  for (let i = 0; i < count; i++) {
    const val = slots[i]
    const esIgual = val === target
    pasos.push({
      indiceActual: i,
      encontrado: esIgual,
      mensaje: esIgual
        ? `✓ Posición ${p(i)}: clave ${val} = ${target}. ¡Elemento localizado para eliminación!`
        : `Posición ${p(i)}: clave ${val} ≠ ${target}. Continuando búsqueda...`,
      lineaPseudocodigo: esIgual ? 3 : 2,
      slotsSnapshot: [...initialSlots],
      fase: esIgual ? 'coincidencia' : 'busqueda',
      tipoOperacion: 'eliminar',
    })
    if (esIgual) {
      foundIndex = i
      break
    }
  }

  if (foundIndex === -1) {
    pasos.push({
      indiceActual: -1,
      encontrado: false,
      mensaje: `El clave ${target} no se encontró en el arreglo. No se realizó ninguna eliminación.`,
      lineaPseudocodigo: 5,
      slotsSnapshot: [...initialSlots],
      fase: 'no_encontrado',
      tipoOperacion: 'eliminar',
    })
    return pasos
  }

  // Fase de desplazamiento
  const currentSlots = [...initialSlots]

  if (foundIndex === count - 1) {
    // Es el último elemento ocupado
    currentSlots[foundIndex] = null
    pasos.push({
      indiceActual: foundIndex,
      encontrado: true,
      mensaje: `El elemento a eliminar estaba en el último slot ocupado (posición ${p(foundIndex)}). Se libera la posición.`,
      lineaPseudocodigo: 8,
      slotsSnapshot: [...currentSlots],
      fase: 'desplazamiento',
      tipoOperacion: 'eliminar',
    })
  } else {
    for (let j = foundIndex; j < count - 1; j++) {
      const nextVal = currentSlots[j + 1]
      currentSlots[j] = nextVal
      pasos.push({
        indiceActual: j + 1,
        indiceDestino: j,
        encontrado: true,
        mensaje: `Desplazando elemento ${nextVal} de posición ${p(j + 1)} a ${p(j)} (arr[${p(j)}] ← arr[${p(j + 1)}]).`,
        lineaPseudocodigo: 7,
        slotsSnapshot: [...currentSlots],
        fase: 'desplazamiento',
        tipoOperacion: 'eliminar',
      })
    }
    // Liberar la última posición ocupada
    currentSlots[count - 1] = null
    pasos.push({
      indiceActual: count - 1,
      encontrado: true,
      mensaje: `Vaciando y liberando el último slot ocupado (posición ${p(count - 1)}).`,
      lineaPseudocodigo: 8,
      slotsSnapshot: [...currentSlots],
      fase: 'desplazamiento',
      tipoOperacion: 'eliminar',
    })
  }

  pasos.push({
    indiceActual: -1,
    encontrado: true,
    mensaje: `✓ Proceso finalizado: Clave ${target} eliminado con éxito y arreglo compactado.`,
    lineaPseudocodigo: 8,
    slotsSnapshot: [...currentSlots],
    fase: 'completado',
    tipoOperacion: 'eliminar',
  })

  return pasos
}

// ---------------------------------------------------------------------------
// 4. Eliminación Binaria (búsqueda binaria + desplazamiento ordenado)
// ---------------------------------------------------------------------------
export function eliminacionBinaria(slots: (number | null)[], target: number): PasoBinaria[] {
  const pasos: PasoBinaria[] = []
  const initialSlots = [...slots]
  const count = slots.filter((v): v is number => v !== null).length

  let low = 0
  let high = count - 1

  pasos.push({
    low,
    high,
    mid: -1,
    mensaje: `Inicio de búsqueda binaria para eliminación de ${target} (low=${p(low)}, high=${p(high)}).`,
    lineaPseudocodigo: 1,
    slotsSnapshot: [...initialSlots],
    fase: 'busqueda',
    tipoOperacion: 'eliminar',
  })

  let foundIndex = -1

  while (low <= high) {
    const mid = Math.floor((low + high) / 2)
    const midVal = slots[mid]

    pasos.push({
      low,
      high,
      mid,
      mensaje: `mid=posición ${p(mid)} (clave ${midVal}). Rango activo [${p(low)}…${p(high)}].`,
      lineaPseudocodigo: 3,
      slotsSnapshot: [...initialSlots],
      fase: 'busqueda',
      tipoOperacion: 'eliminar',
    })

    if (midVal === target) {
      foundIndex = mid
      pasos.push({
        low,
        high,
        mid,
        encontrado: true,
        mensaje: `✓ Elemento ${target} localizado en posición ${p(mid)}. Procediendo a compactar el arreglo ordenado.`,
        lineaPseudocodigo: 4,
        slotsSnapshot: [...initialSlots],
        fase: 'coincidencia',
        tipoOperacion: 'eliminar',
      })
      break
    }

    if (midVal !== null && midVal < target) {
      pasos.push({
        low,
        high,
        mid,
        mensaje: `arr[${p(mid)}]=${midVal} < ${target} → Descartamos mitad izquierda. low = posición ${p(mid + 1)}.`,
        lineaPseudocodigo: 5,
        slotsSnapshot: [...initialSlots],
        fase: 'busqueda',
        tipoOperacion: 'eliminar',
      })
      low = mid + 1
    } else {
      pasos.push({
        low,
        high,
        mid,
        mensaje: `arr[${p(mid)}]=${midVal} > ${target} → Descartamos mitad derecha. high = posición ${p(mid - 1)}.`,
        lineaPseudocodigo: 6,
        slotsSnapshot: [...initialSlots],
        fase: 'busqueda',
        tipoOperacion: 'eliminar',
      })
      high = mid - 1
    }
  }

  if (foundIndex === -1) {
    pasos.push({
      low,
      high: Math.max(high, 0),
      mid: -1,
      mensaje: `low(${p(low)}) > high(${p(high)}): El clave ${target} no existe en el arreglo ordenado.`,
      lineaPseudocodigo: 7,
      slotsSnapshot: [...initialSlots],
      fase: 'no_encontrado',
      tipoOperacion: 'eliminar',
    })
    return pasos
  }

  // Fase de desplazamiento
  const currentSlots = [...initialSlots]

  if (foundIndex === count - 1) {
    currentSlots[foundIndex] = null
    pasos.push({
      low: 0,
      high: Math.max(0, count - 2),
      mid: foundIndex,
      encontrado: true,
      mensaje: `El clave a eliminar era el último elemento (posición ${p(foundIndex)}). Se libera el slot.`,
      lineaPseudocodigo: 8,
      slotsSnapshot: [...currentSlots],
      fase: 'desplazamiento',
      tipoOperacion: 'eliminar',
    })
  } else {
    for (let j = foundIndex; j < count - 1; j++) {
      const nextVal = currentSlots[j + 1]
      currentSlots[j] = nextVal
      pasos.push({
        low: 0,
        high: Math.max(0, count - 2),
        mid: j,
        indiceDestino: j,
        encontrado: true,
        mensaje: `Desplazando elemento ${nextVal} de posición ${p(j + 1)} a ${p(j)} (arr[${p(j)}] ← arr[${p(j + 1)}]).`,
        lineaPseudocodigo: 7,
        slotsSnapshot: [...currentSlots],
        fase: 'desplazamiento',
        tipoOperacion: 'eliminar',
      })
    }
    currentSlots[count - 1] = null
    pasos.push({
      low: 0,
      high: Math.max(0, count - 2),
      mid: count - 1,
      encontrado: true,
      mensaje: `Liberando el último slot ocupado (posición ${p(count - 1)}).`,
      lineaPseudocodigo: 8,
      slotsSnapshot: [...currentSlots],
      fase: 'desplazamiento',
      tipoOperacion: 'eliminar',
    })
  }

  pasos.push({
    low: 0,
    high: Math.max(0, count - 2),
    mid: -1,
    encontrado: true,
    mensaje: `✓ Eliminación completada con éxito. El arreglo conserva su orden ascendente y contigüidad.`,
    lineaPseudocodigo: 8,
    slotsSnapshot: [...currentSlots],
    fase: 'completado',
    tipoOperacion: 'eliminar',
  })

  return pasos
}


// ---------------------------------------------------------------------------
// Helpers para manipular arreglos con slots null
// ---------------------------------------------------------------------------

/** Inserta un clave ordenado, manteniendo los null al final */
export function insertarOrdenado(
  slots: (number | null)[],
  clave: number
): (number | null)[] {
  const claves = slots.filter((v): v is number => v !== null)
  claves.push(clave)
  claves.sort((a, b) => a - b)
  const n = slots.length
  const result: (number | null)[] = [...claves, ...Array(n - claves.length).fill(null)]
  return result
}

/** Elimina un clave del arreglo, compactando hacia la izquierda */
export function eliminarDelArreglo(
  slots: (number | null)[],
  clave: number
): (number | null)[] {
  const claves = slots.filter((v): v is number => v !== null && v !== clave)
  const n = slots.length
  return [...claves, ...Array(n - claves.length).fill(null)]
}

/** Edita un clave manteniendo el orden */
export function editarEnArreglo(
  slots: (number | null)[],
  valorAntiguo: number,
  valorNuevo: number
): (number | null)[] {
  const sinAntiguo = eliminarDelArreglo(slots, valorAntiguo)
  return insertarOrdenado(sinAntiguo, valorNuevo)
}

/** Genera claves aleatorios válidos según la longitud configurada */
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
