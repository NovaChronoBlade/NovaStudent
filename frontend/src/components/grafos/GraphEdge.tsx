/**
 * GraphEdge — arista ÚNICA y reutilizable para todo el módulo de grafos.
 *
 * Reemplaza a `ParallelEdge` y `DirectedParallelEdge`, unificando en un solo
 * sitio la geometría de aristas (antes dispersa en 3 componentes, lo que
 * causaba solapamientos y flechas inconsistentes). Resuelve:
 *
 *   1. Paralelas: N aristas entre el mismo par (o a→b y b→a) se abren en
 *      abanico con una curvatura incremental; nunca se solapan.
 *   2. Dirección: dibuja la flecha en el destino, orientada según la tangente
 *      real de la curva (no la recta), recortada al borde del nodo.
 *   3. Etiqueta: se posiciona sobre la curva (no sobre la recta), de modo que
 *      las etiquetas de paralelas quedan separadas igual que las curvas.
 *   4. Bucles (a→a): se dibujan como un lazo visible.
 *
 * El consumidor solo debe pasar en `data`:
 *   - parallelIndex: posición dentro del grupo de paralelas (0, 1, -1, 2…).
 *   - directed: si dibuja flecha.
 *   - color: color del trazo.
 */
import { BaseEdge, EdgeLabelRenderer, type EdgeProps } from '@xyflow/react'

export interface GraphEdgeData {
  parallelIndex?: number
  directed?: boolean
  color?: string
  [key: string]: unknown
}

const NODE_R = 23 // radio del nodo (46/2) para recortar la flecha en el borde
const SEP = 26 // separación base entre aristas paralelas
const ARROW = 9 // tamaño de la punta de flecha

export function GraphEdge({ sourceX, sourceY, targetX, targetY, source, target, data, label }: EdgeProps) {
  const d = (data ?? {}) as GraphEdgeData
  const index = d.parallelIndex ?? 0
  const directed = d.directed ?? false
  const color = d.color ?? '#8497B0'

  // --- Caso bucle (a→a): el source y el target coinciden ---
  if (source === target) {
    const loop = 34 + Math.abs(index) * 16
    const cx1 = sourceX - loop
    const cy1 = sourceY - loop
    const cx2 = sourceX + loop
    const cy2 = sourceY - loop
    const startX = sourceX - 8
    const endX = sourceX + 8
    const startY = sourceY - NODE_R + 4
    const path = `M ${startX} ${startY} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${endX} ${startY}`
    return (
      <>
        <BaseEdge path={path} style={{ stroke: color, strokeWidth: 2.2 }} />
        {directed && (
          <path
            d={`M ${endX} ${startY} L ${endX - 5} ${startY - 7} L ${endX + 5} ${startY - 7} Z`}
            fill={color}
            stroke={color}
          />
        )}
        {renderLabel(label, sourceX, sourceY - loop - 6)}
      </>
    )
  }

  // --- Caso general: curva cuadrática desplazada perpendicularmente ---
  const dx = targetX - sourceX
  const dy = targetY - sourceY
  const dist = Math.hypot(dx, dy) || 1
  const ux = dx / dist
  const uy = dy / dist

  // Perpendicular CANÓNICA: su sentido no depende de quién sea source/target,
  // sino de una orientación global fija. Así a→b y b→a (parallelIndex de signo
  // opuesto) se curvan a lados contrarios y no se solapan.
  let nx = -uy
  let ny = ux
  if (nx < 0 || (nx === 0 && ny < 0)) {
    nx = -nx
    ny = -ny
  }

  const offset = index * SEP
  const mx = (sourceX + targetX) / 2 + nx * offset
  const my = (sourceY + targetY) / 2 + ny * offset

  // Recorta el destino al borde del nodo, usando la tangente de la curva en t=1.
  const tanX = targetX - mx
  const tanY = targetY - my
  const tanLen = Math.hypot(tanX, tanY) || 1
  const tx = tanX / tanLen
  const ty = tanY / tanLen
  const endX = targetX - tx * NODE_R
  const endY = targetY - ty * NODE_R

  const recto = offset === 0
  const path = recto
    ? `M ${sourceX} ${sourceY} L ${endX} ${endY}`
    : `M ${sourceX} ${sourceY} Q ${mx} ${my} ${endX} ${endY}`

  // Flecha (triángulo) en el destino, orientada según la tangente.
  const baseX = endX - tx * ARROW
  const baseY = endY - ty * ARROW
  const leftX = baseX + nx * (ARROW * 0.6)
  const leftY = baseY + ny * (ARROW * 0.6)
  const rightX = baseX - nx * (ARROW * 0.6)
  const rightY = baseY - ny * (ARROW * 0.6)
  const arrow = `M ${endX} ${endY} L ${leftX} ${leftY} L ${rightX} ${rightY} Z`

  // Etiqueta sobre la curva (punto medio de la bézier cuadrática en t=0.5).
  const lx = recto ? (sourceX + endX) / 2 : 0.25 * sourceX + 0.5 * mx + 0.25 * endX
  const ly = recto ? (sourceY + endY) / 2 : 0.25 * sourceY + 0.5 * my + 0.25 * endY

  return (
    <>
      <BaseEdge path={path} style={{ stroke: color, strokeWidth: 2.2 }} />
      {directed && <path d={arrow} fill={color} stroke={color} />}
      {renderLabel(label, lx, ly)}
    </>
  )
}

function renderLabel(label: EdgeProps['label'], x: number, y: number) {
  if (label == null) return null
  return (
    <EdgeLabelRenderer>
      <div
        style={{
          position: 'absolute',
          transform: `translate(-50%, -50%) translate(${x}px, ${y}px)`,
          background: 'rgba(32, 38, 59, 0.9)',
          color: '#fff',
          fontSize: 11,
          fontWeight: 700,
          padding: '1px 5px',
          borderRadius: 5,
          pointerEvents: 'all',
          whiteSpace: 'nowrap',
        }}
        className="nodrag nopan"
      >
        {label}
      </div>
    </EdgeLabelRenderer>
  )
}

export default GraphEdge
