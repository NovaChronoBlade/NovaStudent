import React, { useEffect, useCallback, useMemo, useState } from 'react'
import {
  ReactFlow,
  Background,
  BackgroundVariant,
  Controls,
  useNodesState,
  useEdgesState,
  type Node,
  type Edge,
  MarkerType,
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  type EdgeProps,
  Handle,
  Position,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { Box, Chip, Stack, Tooltip, IconButton } from '@mui/material'
import SwapHorizIcon from '@mui/icons-material/SwapHoriz'
import type { HuffmanNode } from './huffmanTypes'

// ─── Palette ──────────────────────────────────────────────────────────────────

const NAVY        = '#1E2761'
const NAVY_DARK   = '#141A47'
const TEAL        = '#00C2A8'
const TEAL_DARK   = '#009E89'
const TEAL_LIGHT  = '#B2F0E8'
const AMBER       = '#F5A623'
const AMBER_LIGHT = '#FFF3D4'
const PURPLE      = '#6C63FF'
const PURPLE_DARK = '#4B45CC'
const PURPLE_LIGHT= '#EAE8FF'
const GRAY_LIGHT  = '#E2E8F0'
const EDGE_ZERO   = '#3B82F6'
const EDGE_ONE    = '#EC4899'

const NODE_W = 80
const NODE_H = 80

// ─── Layout algorithm (in-order DFS — guarantees left=0, right=1) ────────────

const H_GAP   = 30   // extra horizontal gap between leaf slots
const V_GAP   = 110  // vertical gap between levels

function computePositions(
  visibleNodes: HuffmanNode[],
  rootId: string,
): Map<string, { x: number; y: number }> {
  const nodeMap = new Map<string, HuffmanNode>(visibleNodes.map((n) => [n.id, n]))
  const visibleIds = new Set(visibleNodes.map((n) => n.id))

  const getLeft  = (id: string) => { const n = nodeMap.get(id); return n?.left  && visibleIds.has(n.left)  ? n.left  : null }
  const getRight = (id: string) => { const n = nodeMap.get(id); return n?.right && visibleIds.has(n.right) ? n.right : null }

  // 1. Assign leaf slots by in-order traversal
  let leafSlot = 0
  const slotMap = new Map<string, number>()

  const inOrder = (id: string): void => {
    const l = getLeft(id)
    const r = getRight(id)
    if (l) inOrder(l)
    if (!l && !r) {
      slotMap.set(id, leafSlot++)
    }
    if (r) inOrder(r)
    if (l || r) {
      const lx = slotMap.has(l!) ? slotMap.get(l!)! : slotMap.get(id) ?? 0
      const rx = slotMap.has(r!) ? slotMap.get(r!)! : slotMap.get(id) ?? 0
      slotMap.set(id, (lx + rx) / 2)
    }
  }
  inOrder(rootId)

  // 2. Assign depth by BFS
  const depthMap = new Map<string, number>([[rootId, 0]])
  const queue = [rootId]
  while (queue.length > 0) {
    const cur = queue.shift()!
    const depth = depthMap.get(cur)!
    const l = getLeft(cur)
    const r = getRight(cur)
    if (l) { depthMap.set(l, depth + 1); queue.push(l) }
    if (r) { depthMap.set(r, depth + 1); queue.push(r) }
  }

  const step = NODE_W + H_GAP
  const positions = new Map<string, { x: number; y: number }>()
  visibleNodes.forEach((n) => {
    const slot  = slotMap.get(n.id) ?? 0
    const depth = depthMap.get(n.id) ?? 0
    positions.set(n.id, {
      x: slot * step,
      y: depth * V_GAP,
    })
  })

  return positions
}

// ─── Custom Node Data ─────────────────────────────────────────────────────────

interface NodeData extends Record<string, unknown> {
  char: string | null
  prob: number
  isLeaf: boolean
  isRoot: boolean
  isHighlighted: boolean
}

const handleStyle: React.CSSProperties = {
  background: 'transparent',
  border: 'none',
  width: 1,
  height: 1,
}

// ─── Custom Node Renderer ─────────────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const HuffmanNodeComponent = ({ data }: { data: any }) => {
  const d = data as NodeData

  if (d.isRoot) {
    return (
      <div style={{
        width: NODE_W, height: NODE_H, borderRadius: '50%',
        background: `radial-gradient(circle at 35% 35%, ${NAVY}, ${NAVY_DARK})`,
        border: `3px solid ${AMBER}`,
        boxShadow: `0 0 0 4px ${AMBER_LIGHT}, 0 6px 20px rgba(30,39,97,0.45)`,
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        cursor: 'grab', position: 'relative',
      }}>
        <Handle type="target" position={Position.Top} style={handleStyle} />
        <div style={{ fontSize: 8, fontWeight: 700, color: AMBER, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 2 }}>raíz</div>
        <div style={{ fontSize: 13, fontWeight: 800, color: '#fff' }}>{d.prob.toFixed(4)}</div>
        <Handle type="source" position={Position.Bottom} style={handleStyle} />
      </div>
    )
  }

  if (d.isHighlighted) {
    return (
      <div style={{
        width: NODE_W, height: NODE_H, borderRadius: d.isLeaf ? '14px' : '50%',
        background: `linear-gradient(135deg, ${AMBER} 0%, #F97316 100%)`,
        border: `3px solid #FB923C`,
        boxShadow: `0 0 0 3px ${AMBER_LIGHT}, 0 6px 16px rgba(245,166,35,0.5)`,
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        cursor: 'grab', position: 'relative',
      }}>
        <Handle type="target" position={Position.Top} style={handleStyle} />
        {d.char && <div style={{ fontSize: 22, fontWeight: 900, color: '#fff', lineHeight: 1 }}>{d.char}</div>}
        <div style={{ fontSize: 10, fontWeight: 700, color: 'rgba(255,255,255,0.9)' }}>{d.prob.toFixed(4)}</div>
        <Handle type="source" position={Position.Bottom} style={handleStyle} />
      </div>
    )
  }

  if (d.isLeaf) {
    return (
      <div style={{
        width: NODE_W, height: NODE_H, borderRadius: '16px',
        background: `linear-gradient(145deg, ${TEAL} 0%, ${TEAL_DARK} 100%)`,
        border: `2px solid rgba(255,255,255,0.3)`,
        boxShadow: `0 4px 14px rgba(0,194,168,0.4), inset 0 1px 0 rgba(255,255,255,0.2)`,
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        cursor: 'grab', position: 'relative',
      }}>
        <Handle type="target" position={Position.Top} style={handleStyle} />
        <div style={{ fontSize: 24, fontWeight: 900, color: '#fff', lineHeight: 1, textShadow: '0 1px 3px rgba(0,0,0,0.2)' }}>{d.char}</div>
        <div style={{ fontSize: 10, fontWeight: 600, color: TEAL_LIGHT, marginTop: 1 }}>{d.prob.toFixed(4)}</div>
        <Handle type="source" position={Position.Bottom} style={handleStyle} />
      </div>
    )
  }

  return (
    <div style={{
      width: NODE_W, height: NODE_H, borderRadius: '50%',
      background: `linear-gradient(145deg, ${PURPLE_LIGHT} 0%, #D6D3FF 100%)`,
      border: `2.5px solid ${PURPLE}`,
      boxShadow: `0 4px 12px rgba(108,99,255,0.25), inset 0 1px 0 rgba(255,255,255,0.6)`,
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      cursor: 'grab', position: 'relative',
    }}>
      <Handle type="target" position={Position.Top} style={handleStyle} />
      <div style={{ fontSize: 13, fontWeight: 800, color: PURPLE_DARK }}>{d.prob.toFixed(4)}</div>
      <Handle type="source" position={Position.Bottom} style={handleStyle} />
    </div>
  )
}

// ─── Custom Edge ──────────────────────────────────────────────────────────────

interface HuffmanEdgeData extends Record<string, unknown> {
  bitLabel: string
  edgeColor: string
}

const HuffmanEdge = (props: EdgeProps) => {
  const { sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, data } = props
  const edgeData = (data ?? {}) as HuffmanEdgeData
  const color = edgeData.edgeColor ?? EDGE_ZERO
  const label = edgeData.bitLabel ?? '0'

  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX, sourceY, sourcePosition,
    targetX, targetY, targetPosition,
  })

  return (
    <>
      <BaseEdge path={edgePath} style={{ stroke: color, strokeWidth: 2.5, strokeLinecap: 'round' }} />
      <EdgeLabelRenderer>
        <div
          style={{
            position: 'absolute',
            transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
            pointerEvents: 'none',
            zIndex: 10,
          }}
          className="nodrag nopan"
        >
          <div style={{
            background: color, color: '#fff', fontWeight: 800, fontSize: 11,
            fontFamily: 'monospace', width: 22, height: 22, borderRadius: '50%',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            border: '2.5px solid #fff', boxShadow: `0 2px 6px rgba(0,0,0,0.25)`,
          }}>
            {label}
          </div>
        </div>
      </EdgeLabelRenderer>
    </>
  )
}

const edgeTypes = { huffman: HuffmanEdge }
const nodeTypes = { huffman: HuffmanNodeComponent }

// ─── Build React Flow nodes + edges from manual layout ───────────────────────

function buildFlowElements(
  visibleNodes: HuffmanNode[],
  highlightedIds: string[],
  rootId: string,
  swapped: boolean,
): { nodes: Node[]; edges: Edge[] } {
  if (visibleNodes.length === 0) return { nodes: [], edges: [] }

  const positions = computePositions(visibleNodes, rootId)
  const visibleIds = new Set(visibleNodes.map((n) => n.id))

  const flowNodes: Node[] = visibleNodes.map((n) => {
    const pos = positions.get(n.id) ?? { x: 0, y: 0 }
    const nodeData: NodeData = {
      char: n.char,
      prob: n.prob,
      isLeaf: n.char !== null,
      isRoot: n.id === rootId,
      isHighlighted: highlightedIds.includes(n.id),
    }
    return {
      id: n.id,
      type: 'huffman',
      position: { x: pos.x, y: pos.y },
      data: nodeData,
    }
  })

  const flowEdges: Edge[] = []
  visibleNodes.forEach((n) => {
    const addEdge = (childId: string | null, isLeftChild: boolean) => {
      if (!childId || !visibleIds.has(childId)) return
      // left child → '0' (or '1' if swapped); right child → '1' (or '0' if swapped)
      const bit   = (isLeftChild !== swapped) ? '0' : '1'
      const color = bit === '0' ? EDGE_ZERO : EDGE_ONE
      flowEdges.push({
        id: `e-${n.id}-${childId}`,
        source: n.id,
        target: childId,
        type: 'huffman',
        markerEnd: { type: MarkerType.ArrowClosed, color },
        data: { bitLabel: bit, edgeColor: color } as HuffmanEdgeData,
      })
    }
    addEdge(n.left,  true)
    addEdge(n.right, false)
  })

  return { nodes: flowNodes, edges: flowEdges }
}

// ─── Component ────────────────────────────────────────────────────────────────

interface HuffmanTreeViewProps {
  allNodes: HuffmanNode[]
  visibleNodeIds: string[]
  highlightedIds?: string[]
  rootId: string
  fitKey?: number
}

export const HuffmanTreeView: React.FC<HuffmanTreeViewProps> = ({
  allNodes,
  visibleNodeIds,
  highlightedIds = [],
  rootId,
  fitKey = 0,
}) => {
  const [swapped, setSwapped] = useState(false)
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([])
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([])

  const visibleNodes = useMemo(
    () => allNodes.filter((n) => visibleNodeIds.includes(n.id)),
    [allNodes, visibleNodeIds],
  )

  const applyLayout = useCallback(() => {
    const { nodes: n, edges: e } = buildFlowElements(visibleNodes, highlightedIds, rootId, swapped)
    setNodes(n)
    setEdges(e)
  }, [visibleNodes, highlightedIds, rootId, swapped, setNodes, setEdges])

  useEffect(() => { applyLayout() }, [applyLayout])

  if (visibleNodes.length === 0) {
    return (
      <Box sx={{ textAlign: 'center', py: 6 }}>
        <span style={{ fontSize: 40 }}>🌱</span><br />
        <span style={{ color: '#6B7280', fontSize: 13 }}>El árbol aparecerá a medida que avancen los pasos de fusión.</span>
      </Box>
    )
  }

  return (
    <Box>
      {/* Legend + toggle */}
      <Stack sx={{ flexDirection: 'row', gap: 1, mb: 1.5, alignItems: 'center', flexWrap: 'wrap' }}>
        <Chip size="small" label="Hoja"
          sx={{ bgcolor: TEAL, color: '#fff', fontWeight: 700, fontSize: 11 }} />
        <Chip size="small" label="Interno"
          sx={{ bgcolor: PURPLE_LIGHT, color: PURPLE_DARK, border: `1.5px solid ${PURPLE}`, fontWeight: 700, fontSize: 11 }} />
        <Chip size="small" label="Raíz"
          sx={{ bgcolor: NAVY_DARK, color: '#fff', border: `1.5px solid ${AMBER}`, fontWeight: 700, fontSize: 11 }} />
        <Chip size="small" label="Activo"
          sx={{ bgcolor: AMBER, color: '#fff', fontWeight: 700, fontSize: 11 }} />

        {[{ bit: '0', color: EDGE_ZERO, dir: 'izq' }, { bit: '1', color: EDGE_ONE, dir: 'der' }].map(({ bit, color, dir }) => (
          <Box key={bit} sx={{ display: 'flex', alignItems: 'center', gap: 0.5, ml: bit === '0' ? 1 : 0 }}>
            <div style={{
              width: 20, height: 20, borderRadius: '50%', background: color,
              color: '#fff', fontSize: 11, fontWeight: 800, fontFamily: 'monospace',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              border: '2px solid #fff', boxShadow: `0 2px 4px ${color}66`,
            }}>{bit}</div>
            <span style={{ fontSize: 11, color: '#6B7280' }}>{dir}</span>
          </Box>
        ))}

        <Box sx={{ flexGrow: 1 }} />

        <Tooltip title={swapped ? 'Invertido: izq=1, der=0. Clic para restaurar.' : 'Normal: izq=0, der=1. Clic para invertir.'}>
          <IconButton size="small" onClick={() => setSwapped((s) => !s)}
            sx={{
              border: '1.5px solid',
              borderColor: swapped ? AMBER : GRAY_LIGHT,
              bgcolor: swapped ? AMBER_LIGHT : 'transparent',
              '&:hover': { bgcolor: AMBER_LIGHT },
              transition: 'all 0.2s',
            }}>
            <SwapHorizIcon fontSize="small" sx={{ color: swapped ? AMBER : 'text.secondary' }} />
          </IconButton>
        </Tooltip>
        <Chip
          label={swapped ? 'izq=1 / der=0' : 'izq=0 / der=1'}
          size="small" variant="outlined"
          sx={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 11,
            color: swapped ? AMBER : 'text.secondary',
            borderColor: swapped ? AMBER : 'divider' }} />
      </Stack>

      {/* React Flow canvas */}
      <Box sx={{
        height: 440,
        borderRadius: 3,
        overflow: 'hidden',
        border: '1.5px solid',
        borderColor: 'divider',
        background: `linear-gradient(160deg, #EEF2FF 0%, #F0F9FF 50%, #F0FDF9 100%)`,
        boxShadow: 'inset 0 2px 8px rgba(30,39,97,0.06)',
      }}>
        <ReactFlow
          key={`${fitKey}-${swapped}`}
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          fitView
          fitViewOptions={{ padding: 0.3 }}
          proOptions={{ hideAttribution: true }}
          nodesDraggable={true}
          nodesConnectable={false}
          elementsSelectable={true}
          panOnScroll={true}
          zoomOnScroll={true}
          minZoom={0.2}
          maxZoom={2}
        >
          <Background variant={BackgroundVariant.Dots} gap={24} size={1.2} color="#C7D2FE" />
          <Controls
            showInteractive={false}
            style={{
              background: '#fff',
              border: '1px solid #E2E8F0',
              borderRadius: 10,
              boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
            }}
          />
        </ReactFlow>
      </Box>
    </Box>
  )
}
