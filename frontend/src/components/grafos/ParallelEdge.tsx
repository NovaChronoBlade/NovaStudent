/**
 * ParallelEdge — arista personalizada que separa visualmente las aristas
 * paralelas (varias aristas entre el mismo par de vértices).
 *
 * Cada arista recibe en `data` su posición dentro del grupo de paralelas
 * (`parallelIndex`) y el total (`parallelCount`). Con eso se desplaza el punto
 * de control de una curva cuadrática perpendicularmente a la recta source→target,
 * de modo que no se superpongan y todas queden visibles.
 */
import { BaseEdge, EdgeLabelRenderer, type EdgeProps } from '@xyflow/react'

interface ParallelEdgeData {
  parallelIndex?: number
  parallelCount?: number
  nombre?: string
  color?: string
}

export function ParallelEdge({
  sourceX,
  sourceY,
  targetX,
  targetY,
  data,
  label,
  markerEnd,
}: EdgeProps) {
  const d = (data ?? {}) as ParallelEdgeData
  const index = d.parallelIndex ?? 0
  const color = d.color ?? '#8497B0'

  // Vector perpendicular a la recta source→target.
  const dx = targetX - sourceX
  const dy = targetY - sourceY
  const dist = Math.hypot(dx, dy) || 1
  const nx = -dy / dist
  const ny = dx / dist

  // Separación entre aristas paralelas (crece con el índice, alterna lados).
  const separacion = 28
  const offset = index * separacion

  // Punto medio desplazado = punto de control de la curva cuadrática.
  const mx = (sourceX + targetX) / 2 + nx * offset
  const my = (sourceY + targetY) / 2 + ny * offset

  const path =
    offset === 0
      ? `M ${sourceX} ${sourceY} L ${targetX} ${targetY}`
      : `M ${sourceX} ${sourceY} Q ${mx} ${my} ${targetX} ${targetY}`

  // Posición de la etiqueta: sobre la curva (punto a t=0.5 de una bézier cuadrática).
  const lx = 0.25 * sourceX + 0.5 * mx + 0.25 * targetX
  const ly = 0.25 * sourceY + 0.5 * my + 0.25 * targetY

  return (
    <>
      <BaseEdge path={path} markerEnd={markerEnd} style={{ stroke: color, strokeWidth: 2.2 }} />
      {label != null && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${lx}px, ${ly}px)`,
              background: 'rgba(32, 38, 59, 0.85)',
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
