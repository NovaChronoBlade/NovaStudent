/**
 * Cálculo del `parallelIndex` para separar aristas paralelas de forma coherente
 * en TODOS los lienzos (Operaciones, Algoritmos, Matrices).
 *
 * Reglas:
 *   - Se agrupan por par de vértices SIN dirección, de modo que las paralelas
 *     (varias a↔b) y los pares opuestos (a→b y b→a) caen en el mismo grupo.
 *   - Dentro del grupo se reparten en abanico: 0, +1, -1, +2, -2, …
 *   - En grafos dirigidos, si en un grupo solo hay UNA arista por sentido pero
 *     existe la opuesta, se fuerza un pequeño offset de signo contrario para
 *     que a→b y b→a no queden encimadas.
 */
export interface AristaBasica {
  inicio: string
  fin: string
}

function claveUnd(a: string, b: string): string {
  return a < b ? `${a}::${b}` : `${b}::${a}`
}

/** Offsets en abanico equilibrado: 0, 1, -1, 2, -2, … */
function abanico(i: number): number {
  if (i === 0) return 0
  const paso = Math.ceil(i / 2)
  return i % 2 === 1 ? paso : -paso
}

/**
 * Devuelve un array paralelo al de aristas con el `parallelIndex` de cada una.
 * `aristas[k]` ↔ `resultado[k]`.
 */
export function calcularParallelIndices(aristas: AristaBasica[], dirigido: boolean): number[] {
  // Agrupamos los índices de las aristas por par no dirigido.
  const grupos = new Map<string, number[]>()
  aristas.forEach((a, i) => {
    const k = claveUnd(a.inicio, a.fin)
    const arr = grupos.get(k)
    if (arr) arr.push(i)
    else grupos.set(k, [i])
  })

  const indices = new Array<number>(aristas.length).fill(0)

  grupos.forEach((idxs) => {
    if (idxs.length === 1) {
      // Arista única en su par: recta, salvo que exista la opuesta (ya contaría
      // como grupo de 2, así que aquí siempre es recta).
      indices[idxs[0]] = 0
      return
    }
    // Varias aristas entre el mismo par: abanico. Para que a→b y b→a abran a
    // lados contrarios, el signo del abanico se alinea con el sentido de la
    // arista respecto a la orientación canónica del par.
    idxs.forEach((edgeIdx, pos) => {
      const a = aristas[edgeIdx]
      const sentido = a.inicio <= a.fin ? 1 : -1
      const base = abanico(pos)
      if (dirigido && base === 0) {
        // Nivel central ocupado por dos sentidos: desvía según el sentido.
        indices[edgeIdx] = sentido * 0.9
      } else {
        indices[edgeIdx] = base
      }
    })
  })

  return indices
}
