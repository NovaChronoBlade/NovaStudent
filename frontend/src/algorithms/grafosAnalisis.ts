export interface AristaAnalisis {
  id: string
  inicio: string
  fin: string
  peso?: number
}

export interface GrafoAnalisis {
  vertices: string[]
  aristas: AristaAnalisis[]
}

export function claveArista({ inicio, fin }: AristaAnalisis) {
  return JSON.stringify([inicio, fin].sort())
}

export function validarGrafo(grafo: GrafoAnalisis) {
  if (!grafo.vertices.length) throw new Error('Agrega al menos un vértice.')
  const claves = new Set<string>()
  for (const arista of grafo.aristas) {
    const clave = claveArista(arista)
    if (arista.inicio === arista.fin || claves.has(clave)) {
      throw new Error('Usa un grafo simple, sin bucles ni aristas paralelas.')
    }
    claves.add(clave)
  }
}

function adyacencia(grafo: GrafoAnalisis) {
  const vecinos = new Map(grafo.vertices.map(v => [v, new Set<string>()]))
  for (const { inicio, fin } of grafo.aristas) {
    vecinos.get(inicio)!.add(fin)
    vecinos.get(fin)!.add(inicio)
  }
  return vecinos
}

// Los coeficientes se guardan en orden ascendente de grado.
function multiplicarPolinomios(a: bigint[], b: bigint[]): bigint[] {
  const producto = Array<bigint>(a.length + b.length - 1).fill(0n)
  a.forEach((coeficiente, i) => b.forEach((otro, j) => {
    producto[i + j] += coeficiente * otro
  }))
  return producto
}

function expandirParticiones(particiones: bigint[]): bigint[] {
  const coeficientes = Array<bigint>(particiones.length).fill(0n)
  let factorial = [1n]
  particiones.forEach((cantidad, clases) => {
    factorial.forEach((coeficiente, grado) => {
      coeficientes[grado] += cantidad * coeficiente
    })
    if (clases + 1 < particiones.length) {
      factorial = multiplicarPolinomios(factorial, [-BigInt(clases), 1n])
    }
  })
  return coeficientes
}

export function colorearGrafo(grafo: GrafoAnalisis, aristas: boolean) {
  validarGrafo(grafo)
  const ids = aristas ? grafo.aristas.map(a => a.id) : grafo.vertices
  const vecinos = aristas
    ? grafo.aristas.map(a => grafo.aristas.flatMap((b, i) =>
        a !== b && [b.inicio, b.fin].some(v => v === a.inicio || v === a.fin) ? [i] : []))
    : (() => {
        const adj = adyacencia(grafo)
        return ids.map(v => ids.flatMap((u, i) => adj.get(v)!.has(u) ? [i] : []))
      })()
  const orden = ids.map((_, i) => i).sort((a, b) => vecinos[b].length - vecinos[a].length)
  const colores = ids.map(() => -1)
  let intentos = 0

  function buscar(pos: number, usados: number, limite: number): boolean {
    if (++intentos > 500_000) throw new Error('El cálculo exacto supera el límite de búsqueda. Prueba con un grafo más pequeño.')
    if (pos === orden.length) return true
    const i = orden[pos]
    const prohibidos = new Set(vecinos[i].map(j => colores[j]))
    for (let color = 0; color < Math.min(limite, usados + 1); color++) {
      if (prohibidos.has(color)) continue
      colores[i] = color
      if (buscar(pos + 1, Math.max(usados, color + 1), limite)) return true
      colores[i] = -1
    }
    return false
  }

  const grados = adyacencia(grafo)
  let numero = aristas ? Math.max(...Array.from(grados.values(), v => v.size)) : 1
  while (!buscar(0, 0, numero)) numero++

  let combinaciones: bigint | undefined
  let polinomio: bigint[] | undefined
  if (!aristas) {
    polinomio = [1n]
    let visitasPolinomio = 0
    // Cada componente puede colorearse de forma independiente.
    combinaciones = 1n
    const pendientes = new Set(orden)
    while (pendientes.size) {
      const componente = [pendientes.values().next().value!]
      pendientes.delete(componente[0])
      for (const i of componente) {
        for (const j of vecinos[i]) if (pendientes.delete(j)) componente.push(j)
      }
      componente.sort((a, b) => vecinos[b].length - vecinos[a].length)
      const asignados = new Map<number, number>()
      function contar(pos: number, usados: number): bigint {
        if (++intentos > 500_000) throw new Error('El recuento cromático supera el límite de búsqueda.')
        if (pos === componente.length) return 1n
        const i = componente[pos]
        const prohibidos = new Set(vecinos[i].map(j => asignados.get(j)))
        let total = 0n
        for (let color = 0; color < Math.min(numero, usados + 1); color++) {
          if (prohibidos.has(color)) continue
          asignados.set(i, color)
          const nuevo = color === usados
          total += BigInt(nuevo ? numero - usados : 1) * contar(pos + 1, usados + Number(nuevo))
          asignados.delete(i)
        }
        return total
      }
      combinaciones *= contar(0, 0)
      if (polinomio === undefined) continue

      const numeroAristas = componente.reduce((total, i) => total + vecinos[i].length, 0) / 2
      if (numeroAristas === componente.length - 1) {
        // Una componente árbol aporta k(k − 1)^(n − 1).
        polinomio = multiplicarPolinomios(polinomio, [0n, 1n])
        for (let i = 0; i < numeroAristas; i++) {
          polinomio = multiplicarPolinomios(polinomio, [-1n, 1n])
        }
        continue
      }

      // Una partición en j clases independientes aporta k(k − 1)…(k − j + 1).
      const particiones = Array<bigint>(componente.length + 1).fill(0n)
      function enumerar(pos: number, usadas: number): boolean {
        if (++visitasPolinomio > 500_000) return false
        if (pos === componente.length) {
          particiones[usadas]++
          return true
        }
        const i = componente[pos]
        const prohibidos = new Set(vecinos[i].map(j => asignados.get(j)))
        for (let clase = 0; clase <= usadas; clase++) {
          if (prohibidos.has(clase)) continue
          asignados.set(i, clase)
          if (!enumerar(pos + 1, Math.max(usadas, clase + 1))) return false
          asignados.delete(i)
        }
        return true
      }

      polinomio = enumerar(0, 0) ? multiplicarPolinomios(polinomio, expandirParticiones(particiones)) : undefined
    }
  }
  return { numero, combinaciones, polinomio, colores: new Map(ids.map((id, i) => [id, colores[i]])) }
}

export function expansionMinima(grafo: GrafoAnalisis) {
  validarGrafo(grafo)
  const padres = new Map(grafo.vertices.map(v => [v, v]))
  function raiz(v: string): string {
    while (padres.get(v) !== v) {
      padres.set(v, padres.get(padres.get(v)!)!)
      v = padres.get(v)!
    }
    return v
  }

  const aristas: AristaAnalisis[] = []
  for (const a of [...grafo.aristas].sort((a, b) => (a.peso ?? 1) - (b.peso ?? 1))) {
    const inicio = raiz(a.inicio)
    const fin = raiz(a.fin)
    if (inicio === fin) continue
    padres.set(inicio, fin)
    aristas.push(a)
  }
  if (aristas.length !== grafo.vertices.length - 1) throw new Error('El grafo debe ser conexo.')
  return aristas
}

function validarArbol(grafo: GrafoAnalisis) {
  validarGrafo(grafo)
  if (grafo.aristas.length !== grafo.vertices.length - 1) {
    throw new Error('El árbol debe tener exactamente |V| − 1 aristas.')
  }
  expansionMinima(grafo)
}

export function centroArbol(grafo: GrafoAnalisis) {
  validarArbol(grafo)
  const vecinos = adyacencia(grafo)
  const pasos: string[][] = []
  let restantes = [...grafo.vertices]
  while (restantes.length > 2) {
    const hojas = restantes.filter(v => vecinos.get(v)!.size === 1)
    pasos.push(hojas)
    const eliminadas = new Set(hojas)
    for (const v of hojas) for (const u of vecinos.get(v)!) vecinos.get(u)!.delete(v)
    restantes = restantes.filter(v => !eliminadas.has(v))
  }
  return { centro: restantes, pasos }
}

export function pesoTotal(aristas: AristaAnalisis[]) {
  return aristas.reduce((peso, arista) => peso + (arista.peso ?? 1), 0)
}

export function distanciaArboles(primero: GrafoAnalisis, segundo: GrafoAnalisis) {
  for (const [i, arbol] of [primero, segundo].entries()) {
    try {
      validarArbol(arbol)
    } catch (error) {
      throw new Error(`T${i + 1}. ${(error as Error).message}`, { cause: error })
    }
  }
  // La referencia toma el peso de T1 cuando ambos árboles comparten extremos.
  const union = new Map(segundo.aristas.map(a => [claveArista(a), a]))
  const interseccion = primero.aristas.filter(a => union.has(claveArista(a)))
  for (const a of primero.aristas) union.set(claveArista(a), a)
  const aristasUnion = [...union.values()]
  return {
    union: aristasUnion,
    interseccion,
    distancia: (pesoTotal(aristasUnion) - pesoTotal(interseccion)) / 2,
  }
}
