import React, { useEffect, useCallback, useMemo, useState } from 'react'
import {
  ReactFlow,
  Background,
  Controls,
  useNodesState,
  useEdgesState,
  type Node,
  type Edge,
  MarkerType,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import dagre from '@dagrejs/dagre'
import { Box, Chip, Stack, Tooltip, IconButton } from '@mui/material'
import SwapHorizIcon from '@mui/icons-material/SwapHoriz'
import type { HuffmanNode } from './huffmanTypes'

// ─── Constants ────────────────────────────────────────────────────────────────

const NAVY = '#1E2761'
const TEAL = '#00C2A8'
const ICE = '#CADCFC'
const AMBER = '#F5A623'
const ICE_BG = '#F4F7FC'
const NODE_W = 72
const NODE_H = 72

// ─── Custom Node Data Type ────────────────────────────────────────────────────

interface NodeData extends Record<string, unknown> {
  char: string | null
  prob: number
  isLeaf: boolean
  isRoot: boolean
  isHighlighted: boolean
}

// ─── Custom Node ──────────────────────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const HuffmanNodeComponent = ({ data }: { data: any }) => {
  const d = data as NodeData
  let bg = ICE
  let border = NAVY
  let textColor = NAVY
  let borderRadius = '50%'

  if (d.isLeaf) {
    bg = TEAL
    border = TEAL
    textColor = '#fff'
    borderRadius = '12px'
  }
  if (d.isRoot) {
    bg = NAVY
    border = NAVY
    textColor = '#fff'
  }
  if (d.isHighlighted) {
    bg = AMBER
    border = AMBER
    textColor = '#fff'
  }

  return (
    <div
      style={{
        width: NODE_W,
        height: NODE_H,
        borderRadius,
        background: bg,
        border: `2.5px solid ${border}`,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: '0 3px 8px rgba(26,26,46,0.18)',
        transition: 'all 0.3s ease',
        cursor: 'default',
      }}
    >
      {d.char && (
        <div style={{ fontSize: 20, fontWeight: 900, color: textColor, lineHeight: 1 }}>
          {d.char}
        </div>
      )}
      <div style={{ fontSize: 10, fontWeight: 600, color: textColor, opacity: 0.9, letterSpacing: 0.2 }}>
        {d.prob.toFixed(4)}
      </div>
    </div>
  )
}

const nodeTypes = { huffman: HuffmanNodeComponent }

// ─── Layout Helper ────────────────────────────────────────────────────────────

function buildDagreLayout(
  visibleNodes: HuffmanNode[],
  highlightedIds: string[],
  rootId: string,
  swapped: boolean,
): { nodes: Node[]; edges: Edge[] } {
  if (visibleNodes.length === 0) return { nodes: [], edges: [] }

  const g = new dagre.graphlib.Graph()
  g.setGraph({ rankdir: 'TB', nodesep: 60, ranksep: 70, marginx: 20, marginy: 20 })
  g.setDefaultEdgeLabel(() => ({}))

  const flowNodes: Node[] = []
  const flowEdges: Edge[] = []

  visibleNodes.forEach((n) => {
    g.setNode(n.id, { width: NODE_W, height: NODE_H })

    const isLeaf = n.char !== null
    const isRoot = n.id === rootId
    const isHighlighted = highlightedIds.includes(n.id)

    const nodeData: NodeData = { char: n.char, prob: n.prob, isLeaf, isRoot, isHighlighted }

    flowNodes.push({
      id: n.id,
      type: 'huffman',
      position: { x: 0, y: 0 },
      data: nodeData,
    })
  })

  const visibleIds = new Set(visibleNodes.map((n) => n.id))
  visibleNodes.forEach((n) => {
    if (n.left && visibleIds.has(n.left)) {
      g.setEdge(n.id, n.left)
      flowEdges.push({
        id: `e-${n.id}-${n.left}`,
        source: n.id,
        target: n.left,
        label: swapped ? '1' : '0',
        labelStyle: { fontWeight: 700, fontSize: 12, fill: NAVY },
        labelBgStyle: { fill: ICE_BG, opacity: 0.85 },
        style: { stroke: NAVY, strokeWidth: 2 },
        markerEnd: { type: MarkerType.ArrowClosed, color: NAVY },
      })
    }
    if (n.right && visibleIds.has(n.right)) {
      g.setEdge(n.id, n.right)
      flowEdges.push({
        id: `e-${n.id}-${n.right}`,
        source: n.id,
        target: n.right,
        label: swapped ? '0' : '1',
        labelStyle: { fontWeight: 700, fontSize: 12, fill: NAVY },
        labelBgStyle: { fill: ICE_BG, opacity: 0.85 },
        style: { stroke: NAVY, strokeWidth: 2 },
        markerEnd: { type: MarkerType.ArrowClosed, color: NAVY },
      })
    }
  })

  dagre.layout(g)

  const positioned = flowNodes.map((n) => {
    const pos = g.node(n.id)
    return { ...n, position: { x: pos.x - NODE_W / 2, y: pos.y - NODE_H / 2 } }
  })

  return { nodes: positioned, edges: flowEdges }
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
    const { nodes: n, edges: e } = buildDagreLayout(visibleNodes, highlightedIds, rootId, swapped)
    setNodes(n)
    setEdges(e)
  }, [visibleNodes, highlightedIds, rootId, swapped, setNodes, setEdges])

  useEffect(() => {
    applyLayout()
  }, [applyLayout])

  return (
    <Box>
      <Stack sx={{ flexDirection: 'row', gap: 1, mb: 1, alignItems: 'center', flexWrap: 'wrap' }}>
        <Chip
          icon={<span style={{ fontSize: 12, paddingLeft: 4 }}>🌿</span>}
          label="Hoja (símbolo)"
          size="small"
          sx={{ bgcolor: TEAL, color: '#fff', fontWeight: 600 }}
        />
        <Chip
          label="Nodo interno"
          size="small"
          sx={{ bgcolor: ICE, color: NAVY, border: `1.5px solid ${NAVY}`, fontWeight: 600 }}
        />
        <Chip
          label="Raíz"
          size="small"
          sx={{ bgcolor: NAVY, color: '#fff', fontWeight: 600 }}
        />
        <Chip
          label="Activo"
          size="small"
          sx={{ bgcolor: AMBER, color: '#fff', fontWeight: 600 }}
        />

        <Box sx={{ flexGrow: 1 }} />

        <Tooltip title="Convención actual: izq=0, der=1. Clic para invertir.">
          <IconButton
            size="small"
            onClick={() => setSwapped((s) => !s)}
            sx={{ border: '1px solid', borderColor: 'divider' }}
          >
            <SwapHorizIcon fontSize="small" />
          </IconButton>
        </Tooltip>
        <Chip
          label={swapped ? 'izq=1 / der=0' : 'izq=0 / der=1'}
          size="small"
          variant="outlined"
          sx={{ fontFamily: 'monospace', fontWeight: 700 }}
        />
      </Stack>

      <Box
        sx={{
          height: 380,
          bgcolor: ICE_BG,
          borderRadius: 2,
          border: '1px solid',
          borderColor: 'divider',
          overflow: 'hidden',
        }}
      >
        <ReactFlow
          key={fitKey}
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.2 }}
          proOptions={{ hideAttribution: true }}
          nodesDraggable={true}
          nodesConnectable={false}
          elementsSelectable={false}
        >
          <Background color="#CADCFC" gap={20} />
          <Controls showInteractive={false} />
        </ReactFlow>
      </Box>

      {visibleNodes.length === 0 && (
        <Box sx={{ textAlign: 'center', py: 3 }}>
          <span style={{ color: '#6B7280', fontSize: 14 }}>
            El árbol aparecerá a medida que avancen los pasos de fusión.
          </span>
        </Box>
      )}
    </Box>
  )
}
