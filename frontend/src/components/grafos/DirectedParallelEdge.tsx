/**
 * DirectedParallelEdge — arista para el editor dirigido/ponderado.
 *
 * Resuelve dos cosas que el edge por defecto no hace a la vez:
 *   1. Separa visualmente las aristas PARALELAS (varias entre el mismo par, o
 *      a→b y b→a) curvándolas con un desplazamiento perpendicular según
 *      `parallelIndex`.
 *   2. Dibuja una FLECHA en el extremo destino (cuando `directed`), calculada
 *      sobre la tangente real de la curva para que apunte bien aunque la arista
 *      esté curvada.
 */
import { BaseEdge, EdgeLabelRenderer, type EdgeProps } from '@xyflow/react'

interface DirectedParallelEdgeData {
  parallelIndex?: number
  directed?: boolean
  color?: string
}

export function DirectedParallelEdge({
  sourceX,
  sourceY,
  targetX,
  targetY,
  data,
  label,
}: EdgeProps) {
  const d = (data ?? {}) as DirectedParallelEdgeData
  const index = d.parallelIndex ?? 0
  const directed = d.directed ?? true
  const color = d.color ?? '#8497B0'
  const R = 23 // radio del nodo (46/2) para recortar la flecha en el borde

  // Vector unitario source -> target y su perpendicular.
  const dx = targetX - sourceX
  const dy = targetY - sourceY
  const dist = Math.hypot(dx, dy) || 1
  const ux = dx / dist
  const uy = dy / dist
  // Perpendicular CANÓNICA: su sentido no depende de quién sea source/target,
  // sino de una orientación global fija del segmento. Así, para a→b y b→a el
  // vector perpendicular es el MISMO, y es el signo de `parallelIndex` (que la
  // vista asigna por sentido) el que separa ambas aristas a lados contrarios.
  let nx = -uy
  let ny = ux
  if (nx < 0 || (nx === 0 && ny < 0)) {
    nx = -nx
    ny = -ny
  }

  // Punto de control de una bézier cuadrática, desplazado perpendicularmente.
  const separacion = 34
  const offset = index * separacion
  const mx = (sourceX + targetX) / 2 + nx * offset
  const my = (sourceY + targetY) / 2 + ny * offset

  // Recorta el destino al borde del nodo para que la punta de la flecha no
  // quede tapada por el círculo. Usa la tangente de la curva en t≈1.
  // Tangente de una bézier cuadrática en t=1: 2*(P2 - P1) con P1=control, P2=fin.
  const tanX = targetX - mx
  const tanY = targetY - my
  const tanLen = Math.hypot(tanX, tanY) || 1
  const tx = tanX / tanLen
  const ty = tanY / tanLen
  const endX = targetX - tx * R
  const endY = targetY - ty * R

  const recto = offset === 0
  const path = recto
    ? `M ${sourceX} ${sourceY} L ${endX} ${endY}`
    : `M ${sourceX} ${sourceY} Q ${mx} ${my} ${endX} ${endY}`

  // Flecha (triángulo) en el extremo destino, orientada según la tangente.
  const size = 9
  const baseX = endX - tx * size
  const baseY = endY - ty * size
  const leftX = baseX + nx * (size * 0.6)
  const leftY = baseY + ny * (size * 0.6)
  const rightX = baseX - nx * (size * 0.6)
  const rightY = baseY - ny * (size * 0.6)
  const arrow = `M ${endX} ${endY} L ${leftX} ${leftY} L ${rightX} ${rightY} Z`

  // Etiqueta sobre la curva (punto medio de la bézier en t=0.5).
  const lx = recto ? (sourceX + endX) / 2 : 0.25 * sourceX + 0.5 * mx + 0.25 * endX
  const ly = recto ? (sourceY + endY) / 2 : 0.25 * sourceY + 0.5 * my + 0.25 * endY

  return (
    <>
      <BaseEdge path={path} style={{ stroke: color, strokeWidth: 2.2 }} />
      {directed && <path d={arrow} fill={color} stroke={color} />}
      {label != null && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${lx}px, ${ly}px)`,
              background: 'rgba(32, 38, 59, 0.9)',
              color: '#fff',
              fontSize: 11,
              fontWeight: 700,
              padding: '1px 5px',
              borderRadius: 5,
              pointerEvents: 'all',
            }}
            className="nodrag nopan"
          >
            {label}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  )
}

export default DirectedParallelEdge
