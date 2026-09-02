/**
 * Arbol por residuos multiples.
 * Cada nivel consume dos bits de la clave, por lo que cada nodo puede tener
 * cuatro ramas (residuos 0, 1, 2 y 3).
 */
export interface NodoResiduo {
  id: string
  profundidad: number
  prefijo: string
  residuo: number | null
  hijos: Record<number, string>
  valor?: number
}

export interface ArbolResiduo {
  raizId: string
  nodos: Record<string, NodoResiduo>
  bitsPorClave: number
}

export interface PasoArbolResiduo {
  nodoId: string
  profundidad: number
  residuo: number | null
  prefijo: string
  encontrado: boolean
  terminal: boolean
  mensaje: string
  ruta: string[]
}

const bitsParaLongitud = (longitud: number) =>
  Math.max(2, Math.ceil(longitud * Math.log2(10) / 2) * 2)

const gruposDeBits = (valor: number, bits: number): number[] => {
  const representacion = Math.abs(valor).toString(2).padStart(bits, '0')
  const grupos: number[] = []
  for (let indice = 0; indice < representacion.length; indice += 2) {
    grupos.push(parseInt(representacion.slice(indice, indice + 2), 2))
  }
  return grupos
}

export const bitsDeClaveResiduo = (valor: number, longitud: number) => {
  const bits = bitsParaLongitud(longitud)
  return Math.abs(valor).toString(2).padStart(bits, '0')
}

export function construirArbolResiduo(valores: number[], longitud: number): ArbolResiduo {
  const bitsPorClave = bitsParaLongitud(longitud)
  const nodos: Record<string, NodoResiduo> = {
    raiz: { id: 'raiz', profundidad: 0, prefijo: '', residuo: null, hijos: {} },
  }

  for (const valor of [...new Set(valores)]) {
    const grupos = gruposDeBits(valor, bitsPorClave)
    let nodoId = 'raiz'
    let prefijo = ''

    grupos.forEach((residuo, profundidad) => {
      prefijo += residuo.toString(2).padStart(2, '0')
      const siguienteId = `${nodoId}-${residuo}`
      const nodoActual = nodos[nodoId]
      if (!nodoActual.hijos[residuo]) {
        nodoActual.hijos[residuo] = siguienteId
        nodos[siguienteId] = {
          id: siguienteId,
          profundidad: profundidad + 1,
          prefijo,
          residuo,
          hijos: {},
        }
      }
      nodoId = siguienteId
    })

    nodos[nodoId].valor = valor
  }

  return { raizId: 'raiz', nodos, bitsPorClave }
}

export function generarPasosBusquedaResiduo(
  arbol: ArbolResiduo,
  valor: number,
  longitud: number,
): PasoArbolResiduo[] {
  const bits = bitsDeClaveResiduo(valor, longitud)
  const pasos: PasoArbolResiduo[] = []
  const ruta = ['raiz']
  let nodoId = arbol.raizId

  pasos.push({
    nodoId,
    profundidad: 0,
    residuo: null,
    prefijo: '',
    encontrado: true,
    terminal: false,
    mensaje: `Clave ${valor}: representación binaria ${bits}. Se inicia en la raíz.`,
    ruta: [...ruta],
  })

  for (let indice = 0; indice < bits.length; indice += 2) {
    const residuo = parseInt(bits.slice(indice, indice + 2), 2)
    const nodo = arbol.nodos[nodoId]
    const siguienteId = nodo?.hijos[residuo]
    const prefijo = bits.slice(0, indice + 2)

    if (!siguienteId) {
      pasos.push({
        nodoId,
        profundidad: indice / 2 + 1,
        residuo,
        prefijo,
        encontrado: false,
        terminal: false,
        mensaje: `Residuo ${residuo}: no existe la rama ${residuo} para el prefijo ${prefijo}. La clave no está.`,
        ruta: [...ruta],
      })
      return pasos
    }

    nodoId = siguienteId
    ruta.push(nodoId)
    const siguiente = arbol.nodos[nodoId]
    const esUltimoGrupo = indice + 2 === bits.length
    const encontrado = esUltimoGrupo && siguiente.valor === valor
    pasos.push({
      nodoId,
      profundidad: siguiente.profundidad,
      residuo,
      prefijo,
      encontrado: true,
      terminal: Boolean(siguiente.valor !== undefined),
      mensaje: esUltimoGrupo
        ? encontrado
          ? `Residuo ${residuo}: hoja ${prefijo} contiene la clave ${valor}. Encontrada.`
          : `Residuo ${residuo}: la hoja contiene otra clave. ${valor} no está.`
        : `Residuo ${residuo}: se sigue la rama ${residuo} con prefijo ${prefijo}.`,
      ruta: [...ruta],
    })

    if (esUltimoGrupo) return pasos
  }

  return pasos
}

export function generarPasosInsercionResiduo(
  arbol: ArbolResiduo,
  valor: number,
  longitud: number,
): PasoArbolResiduo[] {
  const pasos = generarPasosBusquedaResiduo(arbol, valor, longitud)
  const ultimo = pasos[pasos.length - 1]
  if (ultimo && ultimo.encontrado && ultimo.terminal) {
    return pasos.map((paso, indice) => indice === pasos.length - 1
      ? { ...paso, mensaje: `La clave ${valor} ya existe en la hoja ${paso.prefijo}.` }
      : paso)
  }
  return pasos.map((paso, indice) => indice === pasos.length - 1
    ? { ...paso, mensaje: `${paso.mensaje} Se crearán las ramas restantes al insertar ${valor}.` }
    : paso)
}
