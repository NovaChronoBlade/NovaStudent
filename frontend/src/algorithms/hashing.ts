/**
 * Lógica pura de Hashing y Colisiones.
 * Soporta:
 *   - Funciones Hash: Hash Mod, Cuadrado, Plegamiento, Truncamiento.
 *   - Solución de Colisiones: Arreglos Anidados (Encadenamiento), Prueba Lineal, Prueba Cuadrática, Doble Hash.
 */
import type { PasoHash, PasoColision, FuncionHash, ResolutorColision } from './types'

// ---------------------------------------------------------------------------
// 1. Cálculo de Función Hash
// ---------------------------------------------------------------------------
export function calcularIndiceHash(
  valor: number,
  tamaño: number,
  funcionHash: FuncionHash = 'mod',
  longitud: number = 2
): { indice: number; explicacion: string } {
  const vAbs = Math.abs(valor)
  if (tamaño <= 0) return { indice: 0, explicacion: 'Tamaño de tabla es 0.' }

  switch (funcionHash) {
    case 'mod': {
      const idx = vAbs % tamaño
      return {
        indice: idx,
        explicacion: `Hash Mod: ${valor} mod ${tamaño} = ${idx}.`,
      }
    }
    case 'cuadrado': {
      const sq = vAbs * vAbs
      const sqStr = sq.toString()
      const len = sqStr.length
      const half = Math.floor(len / 2)
      const numDigs = Math.max(1, Math.min(2, Math.floor(longitud)))
      const start = Math.max(0, half - Math.floor(numDigs / 2))
      const centroStr = sqStr.substring(start, start + numDigs) || sqStr[0] || '0'
      const centroVal = parseInt(centroStr, 10)
      const idx = centroVal % tamaño
      return {
        indice: idx,
        explicacion: `Cuadrado: ${valor}² = ${sqStr} → Centro '${centroStr}' (${centroVal}) mod ${tamaño} = ${idx}.`,
      }
    }
    case 'plegamiento': {
      const str = vAbs.toString()
      const blockSize = Math.max(1, Math.min(2, Math.floor(longitud)))
      let suma = 0
      const bloques: string[] = []
      for (let i = 0; i < str.length; i += blockSize) {
        const b = str.substring(i, i + blockSize)
        bloques.push(b)
        suma += parseInt(b, 10)
      }
      const idx = suma % tamaño
      return {
        indice: idx,
        explicacion: `Plegamiento: '${str}' → Bloques [${bloques.join(', ')}] suma = ${suma} mod ${tamaño} = ${idx}.`,
      }
    }
    case 'truncamiento': {
      const str = vAbs.toString().padStart(longitud, '0')
      let truncStr = ''
      for (let i = 0; i < str.length; i += 2) {
        truncStr += str[i]
      }
      if (!truncStr) truncStr = str[0] || '0'
      const truncVal = parseInt(truncStr, 10)
      const idx = truncVal % tamaño
      return {
        indice: idx,
        explicacion: `Truncamiento: '${str}' → Dígitos '${truncStr}' (${truncVal}) mod ${tamaño} = ${idx}.`,
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 2. Pasos de Inserción Hash
// ---------------------------------------------------------------------------
export function generarPasosInsertHash(
  tabla: number[][],
  valor: number,
  funcionHash: FuncionHash = 'mod',
  resolutor: ResolutorColision = 'anidados',
  longitud: number = 2
): PasoHash[] {
  const pasos: PasoHash[] = []
  const tamaño = tabla.length
  const { indice, explicacion } = calcularIndiceHash(valor, tamaño, funcionHash, longitud)
  const estaOcupado = tabla[indice].length > 0

  // Paso 1: cálculo del índice inicial
  pasos.push({
    valor,
    indiceCalculado: indice,
    colision: false,
    mensaje: explicacion,
    lineaPseudocodigo: 1,
  })

  if (!estaOcupado) {
    // Paso 2: celda libre
    pasos.push({
      valor,
      indiceCalculado: indice,
      colision: false,
      mensaje: `Posición ${indice} vacía → Insertando ${valor} directamente. ✓`,
      lineaPseudocodigo: 2,
    })
  } else {
    const nombreResolutor =
      resolutor === 'anidados' ? 'Arreglos Anidados' :
      resolutor === 'lineal' ? 'Prueba Lineal' :
      resolutor === 'cuadratica' ? 'Prueba Cuadrática' : 'Doble Función Hash'

    // Paso 3: colisión
    pasos.push({
      valor,
      indiceCalculado: indice,
      colision: true,
      mensaje: `¡COLISIÓN! Posición ${indice} ya contiene [${tabla[indice].join(', ')}]. Aplicando ${nombreResolutor}.`,
      lineaPseudocodigo: 3,
    })
  }

  return pasos
}

// ---------------------------------------------------------------------------
// 3. Colisiones — Generación de pasos por estrategia
// ---------------------------------------------------------------------------
export function generarPasosColision(
  tabla: number[][],
  valor: number,
  funcionHash: FuncionHash = 'mod',
  resolutor: ResolutorColision = 'anidados',
  longitud: number = 2
): PasoColision[] {
  const pasos: PasoColision[] = []
  const N = tabla.length
  const { indice: h0 } = calcularIndiceHash(valor, N, funcionHash, longitud)

  if (resolutor === 'anidados') {
    const cadenaActual = [...tabla[h0]]
    pasos.push({
      indice: h0,
      cadenaActual: [...cadenaActual],
      valorInsertado: valor,
      mensaje: `Arreglos Anidados en posición ${h0}. Elementos actuales: [${cadenaActual.length ? cadenaActual.join(', ') : 'vacía'}].`,
      lineaPseudocodigo: 1,
    })
    pasos.push({
      indice: h0,
      cadenaActual: [...cadenaActual, valor],
      valorInsertado: valor,
      mensaje: `Agregando ${valor} al final del arreglo anidado en posición ${h0}.`,
      lineaPseudocodigo: 2,
    })
    pasos.push({
      indice: h0,
      cadenaActual: [...cadenaActual, valor],
      valorInsertado: valor,
      mensaje: `✓ Arreglo anidado en celda ${h0} actualizado: [${[...cadenaActual, valor].join(', ')}].`,
      lineaPseudocodigo: 3,
    })
    return pasos
  }

  // Direccionamiento Abierto (Prueba Lineal, Cuadrática, Doble Hash)
  let i = 0
  let pos = h0
  let h2 = 1
  if (resolutor === 'doble') {
    h2 = 1 + (Math.abs(valor) % Math.max(1, N - 1))
  }

  while (i < N) {
    if (resolutor === 'lineal') pos = (h0 + i) % N
    else if (resolutor === 'cuadratica') pos = (h0 + i * i) % N
    else if (resolutor === 'doble') pos = (h0 + i * h2) % N

    const slotLibre = tabla[pos].length === 0
    if (slotLibre) {
      pasos.push({
        indice: pos,
        cadenaActual: [valor],
        valorInsertado: valor,
        mensaje: `Intento i=${i}: Posición ${pos} libre. ¡Insertando ${valor} en celda ${pos}! ✓`,
        lineaPseudocodigo: 4,
      })
      break
    } else {
      const calcStr =
        resolutor === 'lineal' ? `(${h0} + ${i}) mod ${N}` :
        resolutor === 'cuadratica' ? `(${h0} + ${i}²) mod ${N}` :
        `(${h0} + ${i}×${h2}) mod ${N}`

      pasos.push({
        indice: pos,
        cadenaActual: [...tabla[pos]],
        valorInsertado: valor,
        mensaje: `Intento i=${i}: Probar ${calcStr} = ${pos} (Ocupada por [${tabla[pos].join(', ')}]). Probando siguiente...`,
        lineaPseudocodigo: 3,
      })
    }
    i++
  }

  if (i === N) {
    const nombreResolutor =
      resolutor === 'lineal' ? 'Prueba Lineal' :
      resolutor === 'cuadratica' ? 'Prueba Cuadrática' : 'Doble Función Hash'
    pasos.push({
      indice: h0,
      cadenaActual: [],
      valorInsertado: valor,
      mensaje: `No se encontró una celda libre en la secuencia de exploración de ${nombreResolutor}. La inserción no se completó.`,
      lineaPseudocodigo: 3,
    })
  }

  return pasos
}

// Alias para retrocompatibilidad
export function generarPasosEncadenamiento(tabla: number[][], valor: number): PasoColision[] {
  return generarPasosColision(tabla, valor, 'mod', 'anidados', 2)
}

// ---------------------------------------------------------------------------
// 4. Búsqueda en tabla Hash
// ---------------------------------------------------------------------------
export function generarPasosBusquedaHash(
  tabla: number[][],
  target: number,
  funcionHash: FuncionHash = 'mod',
  resolutor: ResolutorColision = 'anidados',
  longitud: number = 2
): PasoHash[] {
  const pasos: PasoHash[] = []
  const N = tabla.length
  const { indice: h0, explicacion } = calcularIndiceHash(target, N, funcionHash, longitud)

  pasos.push({
    valor: target,
    indiceCalculado: h0,
    colision: false,
    mensaje: `Buscando ${target}: ${explicacion}`,
    lineaPseudocodigo: 1,
  })

  if (resolutor === 'anidados') {
    const cadena = tabla[h0]
    if (cadena.length === 0) {
      pasos.push({
        valor: target,
        indiceCalculado: h0,
        colision: false,
        mensaje: `Posición ${h0} está vacía. El valor ${target} no existe en la tabla.`,
        lineaPseudocodigo: 2,
      })
      return pasos
    }
    const encontrado = cadena.includes(target)
    pasos.push({
      valor: target,
      indiceCalculado: h0,
      colision: cadena.length > 1,
      mensaje: encontrado
        ? `✓ Valor ${target} encontrado en el arreglo anidado de la posición ${h0}: [${cadena.join(', ')}].`
        : `Valor ${target} no está en el arreglo anidado [${cadena.join(', ')}] de posición ${h0}.`,
      lineaPseudocodigo: encontrado ? 4 : 5,
    })
    return pasos
  }

  // Direccionamiento abierto
  let i = 0
  let pos = h0
  let h2 = 1
  if (resolutor === 'doble') {
    h2 = 1 + (Math.abs(target) % Math.max(1, N - 1))
  }

  while (i < N) {
    if (resolutor === 'lineal') pos = (h0 + i) % N
    else if (resolutor === 'cuadratica') pos = (h0 + i * i) % N
    else if (resolutor === 'doble') pos = (h0 + i * h2) % N

    const celda = tabla[pos]
    if (celda.length === 0) {
      pasos.push({
        valor: target,
        indiceCalculado: pos,
        colision: false,
        mensaje: `Celda ${pos} libre. El valor ${target} no existe en la tabla.`,
        lineaPseudocodigo: 5,
      })
      return pasos
    }

    if (celda.includes(target)) {
      pasos.push({
        valor: target,
        indiceCalculado: pos,
        colision: false,
        mensaje: `✓ Valor ${target} encontrado en la celda ${pos}!`,
        lineaPseudocodigo: 4,
      })
      return pasos
    }

    pasos.push({
      valor: target,
      indiceCalculado: pos,
      colision: true,
      mensaje: `Celda ${pos} contiene [${celda.join(', ')}]. Continuar búsqueda...`,
      lineaPseudocodigo: 3,
    })
    i++
  }

  pasos.push({
    valor: target,
    indiceCalculado: h0,
    colision: false,
    mensaje: `Se recorrió la tabla completa. El valor ${target} no fue encontrado.`,
    lineaPseudocodigo: 5,
  })

  return pasos
}

// ---------------------------------------------------------------------------
// 5. Pasos de Eliminación en Tabla Hash (animación interactiva)
// ---------------------------------------------------------------------------
export function generarPasosEliminacionHash(
  tabla: number[][],
  target: number,
  funcionHash: FuncionHash = 'mod',
  resolutor: ResolutorColision = 'anidados',
  longitud: number = 2
): PasoHash[] {
  const pasos: PasoHash[] = []
  const N = tabla.length
  if (N === 0) return pasos
  const { indice: h0, explicacion } = calcularIndiceHash(target, N, funcionHash, longitud)

  // Paso 1: Cálculo de hash inicial
  pasos.push({
    valor: target,
    indiceCalculado: h0,
    colision: false,
    mensaje: `Calculando función hash para eliminar ${target}: ${explicacion}`,
    lineaPseudocodigo: 1,
    tablaSnapshot: tabla.map(c => [...c]),
    fase: 'busqueda',
    tipoOperacion: 'eliminar',
  })

  if (resolutor === 'anidados') {
    const cadena = tabla[h0]
    if (cadena.length === 0) {
      pasos.push({
        valor: target,
        indiceCalculado: h0,
        colision: false,
        mensaje: `Posición ${h0} está vacía. El valor ${target} no existe en la tabla.`,
        lineaPseudocodigo: 4,
        tablaSnapshot: tabla.map(c => [...c]),
        fase: 'no_encontrado',
        tipoOperacion: 'eliminar',
      })
      return pasos
    }

    if (!cadena.includes(target)) {
      pasos.push({
        valor: target,
        indiceCalculado: h0,
        colision: cadena.length > 0,
        mensaje: `El valor ${target} no se encuentra en la cadena [${cadena.join(', ')}] de la celda ${h0}.`,
        lineaPseudocodigo: 4,
        tablaSnapshot: tabla.map(c => [...c]),
        fase: 'no_encontrado',
        tipoOperacion: 'eliminar',
      })
      return pasos
    }

    // Localizado en la cadena
    pasos.push({
      valor: target,
      indiceCalculado: h0,
      colision: cadena.length > 1,
      mensaje: `✓ Elemento ${target} localizado en la celda ${h0} (cadena: [${cadena.join(', ')}]). Procediendo a removerlo.`,
      lineaPseudocodigo: 3,
      tablaSnapshot: tabla.map(c => [...c]),
      fase: 'coincidencia',
      tipoOperacion: 'eliminar',
    })

    // Removido de la cadena
    const tablaEliminado = tabla.map((c, idx) =>
      idx === h0 ? c.filter(v => v !== target) : [...c]
    )
    const nuevaCadena = tablaEliminado[h0]

    pasos.push({
      valor: target,
      indiceCalculado: h0,
      colision: false,
      mensaje: `Removiendo ${target} de la celda ${h0}. Cadena actualizada: [${nuevaCadena.length ? nuevaCadena.join(', ') : 'vacía'}].`,
      lineaPseudocodigo: 3,
      tablaSnapshot: tablaEliminado,
      fase: 'eliminado',
      tipoOperacion: 'eliminar',
    })

    pasos.push({
      valor: target,
      indiceCalculado: h0,
      colision: false,
      mensaje: `✓ Elemento ${target} eliminado con éxito de la tabla hash con encadenamiento.`,
      lineaPseudocodigo: 3,
      tablaSnapshot: tablaEliminado,
      fase: 'completado',
      tipoOperacion: 'eliminar',
    })

    return pasos
  }

  // Direccionamiento Abierto (lineal, cuadratica, doble)
  let i = 0
  let pos = h0
  let h2 = 1
  if (resolutor === 'doble') {
    h2 = 1 + (Math.abs(target) % Math.max(1, N - 1))
  }

  let found = false
  while (i < N) {
    if (resolutor === 'lineal') pos = (h0 + i) % N
    else if (resolutor === 'cuadratica') pos = (h0 + i * i) % N
    else if (resolutor === 'doble') pos = (h0 + i * h2) % N

    const celda = tabla[pos]
    if (celda.length === 0) {
      pasos.push({
        valor: target,
        indiceCalculado: pos,
        colision: false,
        mensaje: `Celda ${pos} libre. El valor ${target} no existe en la secuencia de exploración.`,
        lineaPseudocodigo: 4,
        tablaSnapshot: tabla.map(c => [...c]),
        fase: 'no_encontrado',
        tipoOperacion: 'eliminar',
      })
      return pasos
    }

    if (celda.includes(target)) {
      found = true
      pasos.push({
        valor: target,
        indiceCalculado: pos,
        colision: false,
        mensaje: `✓ Elemento ${target} localizado en la celda ${pos} (intento i=${i}). Iniciando remoción y reorganización.`,
        lineaPseudocodigo: 5,
        tablaSnapshot: tabla.map(c => [...c]),
        fase: 'coincidencia',
        tipoOperacion: 'eliminar',
      })
      break
    }

    pasos.push({
      valor: target,
      indiceCalculado: pos,
      colision: true,
      mensaje: `Celda ${pos} contiene [${celda.join(', ')}] ≠ ${target}. Continuando exploración (intento i=${i})...`,
      lineaPseudocodigo: 5,
      tablaSnapshot: tabla.map(c => [...c]),
      fase: 'busqueda',
      tipoOperacion: 'eliminar',
    })
    i++
  }

  if (!found) {
    pasos.push({
      valor: target,
      indiceCalculado: h0,
      colision: false,
      mensaje: `Se recorrió la tabla completa sin encontrar el valor ${target}.`,
      lineaPseudocodigo: 4,
      tablaSnapshot: tabla.map(c => [...c]),
      fase: 'no_encontrado',
      tipoOperacion: 'eliminar',
    })
    return pasos
  }

  // Remoción y reorganización
  const tablaSinTarget = eliminarDeTabla(tabla, target, funcionHash, resolutor, longitud)
  pasos.push({
    valor: target,
    indiceCalculado: pos,
    colision: false,
    mensaje: `Removiendo ${target} de celda ${pos} y reorganizando las claves posteriores de la secuencia de prueba.`,
    lineaPseudocodigo: 6,
    tablaSnapshot: tablaSinTarget,
    fase: 'eliminado',
    tipoOperacion: 'eliminar',
  })

  pasos.push({
    valor: target,
    indiceCalculado: pos,
    colision: false,
    mensaje: `✓ Elemento ${target} eliminado con éxito de la tabla hash.`,
    lineaPseudocodigo: 6,
    tablaSnapshot: tablaSinTarget,
    fase: 'completado',
    tipoOperacion: 'eliminar',
  })

  return pasos
}

// ---------------------------------------------------------------------------
// Mutaciones de la tabla
// ---------------------------------------------------------------------------

export function tablaVacia(n: number): number[][] {
  return Array.from({ length: n }, () => [])
}

export function insertarEnTabla(
  tabla: number[][],
  valor: number,
  funcionHash: FuncionHash = 'mod',
  resolutor: ResolutorColision = 'anidados',
  longitud: number = 2
): number[][] {
  const nueva = tabla.map(c => [...c])
  const N = tabla.length
  if (N === 0) return nueva
  const { indice: h0 } = calcularIndiceHash(valor, N, funcionHash, longitud)

  if (resolutor === 'anidados') {
    nueva[h0] = [...nueva[h0], valor]
    return nueva
  }

  let i = 0
  let h2 = 1
  if (resolutor === 'doble') {
    h2 = 1 + (Math.abs(valor) % Math.max(1, N - 1))
  }
  while (i < N) {
    let pos = h0
    if (resolutor === 'lineal') pos = (h0 + i) % N
    else if (resolutor === 'cuadratica') pos = (h0 + i * i) % N
    else if (resolutor === 'doble') pos = (h0 + i * h2) % N

    if (nueva[pos].length === 0) {
      nueva[pos] = [valor]
      return nueva
    }
    i++
  }
  nueva[h0] = [...nueva[h0], valor]
  return nueva
}

export function eliminarDeTabla(
  tabla: number[][],
  valor: number,
  funcionHash: FuncionHash = 'mod',
  resolutor: ResolutorColision = 'anidados',
  longitud: number = 2
): number[][] {
  const N = tabla.length
  if (N === 0) return tabla

  if (resolutor === 'anidados') {
    // Encadenamiento: filtrar el valor de su celda anidada
    return tabla.map(cadena => cadena.filter(v => v !== valor))
  }

  // Direccionamiento abierto (Prueba Lineal, Cuadrática, Doble Hash):
  // Para evitar romper la secuencia de exploración de elementos que colisionaron posteriormente,
  // se remueve el valor y se re-insertan los elementos restantes en una tabla limpia.
  const valoresRestantes = tabla.flat().filter(v => v !== valor)
  let nueva = tablaVacia(N)
  for (const v of valoresRestantes) {
    nueva = insertarEnTabla(nueva, v, funcionHash, resolutor, longitud)
  }
  return nueva
}

export function editarEnTabla(
  tabla: number[][],
  valorAntiguo: number,
  valorNuevo: number,
  funcionHash: FuncionHash = 'mod',
  resolutor: ResolutorColision = 'anidados',
  longitud: number = 2
): number[][] {
  const sinAntiguo = eliminarDeTabla(tabla, valorAntiguo, funcionHash, resolutor, longitud)
  return insertarEnTabla(sinAntiguo, valorNuevo, funcionHash, resolutor, longitud)
}

export function valorExisteEnTabla(tabla: number[][], valor: number): boolean {
  return tabla.some(cadena => cadena.includes(valor))
}

export function tablaLlena(tabla: number[][], maxPorSlot = 1): boolean {
  const total = tabla.reduce((acc, c) => acc + c.length, 0)
  return total >= tabla.length * maxPorSlot * 3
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

