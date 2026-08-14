/**
 * Lógica pura de Hashing: método del módulo + encadenamiento.
 * Spec exacta: docs/06-algoritmos-busqueda.md §3 y §4
 * NUNCA toca el DOM ni React — solo genera arreglos de pasos.
 */
import type { PasoHash, PasoColision } from './types'

// ---------------------------------------------------------------------------
// 3. Hashing — método del módulo
// tabla[i] = lista de valores que colisionan en esa posición
// ---------------------------------------------------------------------------
export function generarPasosInsertHash(
  tabla: number[][],
  valor: number
): PasoHash[] {
  const pasos: PasoHash[] = []
  const tamaño = tabla.length
  const indice = valor % tamaño
  const colision = tabla[indice].length > 0

  // Paso 1: cálculo del índice
  pasos.push({
    valor,
    indiceCalculado: indice,
    colision: false,
    mensaje: `Calculando índice: ${valor} mod ${tamaño} = ${indice}.`,
    lineaPseudocodigo: 1,
  })

  if (!colision) {
    // Paso 2: posición libre
    pasos.push({
      valor,
      indiceCalculado: indice,
      colision: false,
      mensaje: `Posición ${indice} está vacía → Insertando ${valor} directamente. ✓`,
      lineaPseudocodigo: 2,
    })
  } else {
    // Paso 3: colisión detectada
    pasos.push({
      valor,
      indiceCalculado: indice,
      colision: true,
      mensaje: `¡COLISIÓN! Posición ${indice} ya contiene [${tabla[indice].join(', ')}]. Aplicando encadenamiento.`,
      lineaPseudocodigo: 3,
    })
  }

  return pasos
}

// ---------------------------------------------------------------------------
// 4. Colisiones — encadenamiento
// ---------------------------------------------------------------------------
export function generarPasosEncadenamiento(
  tabla: number[][],
  valor: number
): PasoColision[] {
  const pasos: PasoColision[] = []
  const indice = valor % tabla.length
  const cadenaActual = [...tabla[indice]]

  pasos.push({
    indice,
    cadenaActual: [...cadenaActual],
    valorInsertado: valor,
    mensaje: `Encadenamiento en posición ${indice}. Cadena actual: [${cadenaActual.length ? cadenaActual.join(', ') : 'vacía'}].`,
    lineaPseudocodigo: 1,
  })

  pasos.push({
    indice,
    cadenaActual: [...cadenaActual, valor],
    valorInsertado: valor,
    mensaje: `Agregando ${valor} al final de la cadena en posición ${indice}.`,
    lineaPseudocodigo: 2,
  })

  pasos.push({
    indice,
    cadenaActual: [...cadenaActual, valor],
    valorInsertado: valor,
    mensaje: `✓ Cadena en posición ${indice} actualizada: [${[...cadenaActual, valor].join(', ')}].`,
    lineaPseudocodigo: 3,
  })

  return pasos
}

// ---------------------------------------------------------------------------
// Búsqueda en tabla hash — genera pasos para la animación
// ---------------------------------------------------------------------------
export function generarPasosBusquedaHash(
  tabla: number[][],
  target: number
): PasoHash[] {
  const pasos: PasoHash[] = []
  const tamaño = tabla.length
  const indice = target % tamaño
  const cadena = tabla[indice]

  pasos.push({
    valor: target,
    indiceCalculado: indice,
    colision: false,
    mensaje: `Calculando posición: ${target} mod ${tamaño} = ${indice}.`,
    lineaPseudocodigo: 1,
  })

  if (cadena.length === 0) {
    pasos.push({
      valor: target,
      indiceCalculado: indice,
      colision: false,
      mensaje: `Posición ${indice} está vacía. El valor ${target} no existe en la tabla.`,
      lineaPseudocodigo: 2,
    })
    return pasos
  }

  const encontrado = cadena.includes(target)
  pasos.push({
    valor: target,
    indiceCalculado: indice,
    colision: cadena.length > 1,
    mensaje: encontrado
      ? `✓ Valor ${target} encontrado en cadena de posición ${indice}: [${cadena.join(', ')}].`
      : `Valor ${target} no está en la cadena [${cadena.join(', ')}] de posición ${indice}.`,
    lineaPseudocodigo: encontrado ? 4 : 5,
  })

  return pasos
}

// ---------------------------------------------------------------------------
// Mutaciones inmutables de la tabla
// ---------------------------------------------------------------------------

export function tablaVacia(n: number): number[][] {
  return Array.from({ length: n }, () => [])
}

export function insertarEnTabla(tabla: number[][], valor: number): number[][] {
  const nueva = tabla.map(c => [...c])
  const indice = valor % tabla.length
  nueva[indice] = [...nueva[indice], valor]
  return nueva
}

export function eliminarDeTabla(tabla: number[][], valor: number): number[][] {
  const nueva = tabla.map(c => [...c])
  const indice = valor % tabla.length
  nueva[indice] = nueva[indice].filter(v => v !== valor)
  return nueva
}

export function editarEnTabla(
  tabla: number[][],
  valorAntiguo: number,
  valorNuevo: number
): number[][] {
  return insertarEnTabla(eliminarDeTabla(tabla, valorAntiguo), valorNuevo)
}

export function valorExisteEnTabla(tabla: number[][], valor: number): boolean {
  return tabla.some(cadena => cadena.includes(valor))
}

export function tablaLlena(tabla: number[][], maxPorSlot = 1): boolean {
  // Para encadenamiento, técnicamente nunca está "llena", pero podemos
  // poner un límite arbitrario de seguridad
  const total = tabla.reduce((acc, c) => acc + c.length, 0)
  return total >= tabla.length * maxPorSlot * 3 // límite heurístico
}

/** Genera valores aleatorios que no estén ya en la tabla */
export function generarAleatoriosHash(
  n: number,
  longitud: number,
  tabla: number[][]
): number[] {
  const min = longitud === 1 ? 0 : Math.pow(10, longitud - 1)
  const max = Math.pow(10, longitud) - 1
  const existentes = new Set(tabla.flat())
  const result: number[] = []
  let intentos = 0
  while (result.length < n && intentos < 10000) {
    const v = Math.floor(Math.random() * (max - min + 1)) + min
    if (!existentes.has(v) && !result.includes(v)) result.push(v)
    intentos++
  }
  return result
}
