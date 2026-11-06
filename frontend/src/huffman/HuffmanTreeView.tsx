/**
 * HuffmanTreeView — lienzo del árbol de Huffman con Cytoscape.js (antes React Flow).
 *
 * Motivo del cambio: unificar el visualizador con el resto del módulo de grafos,
 * que ya usa Cytoscape (ver components/grafos/GraphCanvas.tsx y cytoStyle.ts).
 * Cytoscape dibuja las aristas, las etiquetas de bit y el layout jerárquico de
 * forma nativa; aquí reaprovechamos el mismo ciclo de vida (crear → batch add →
 * layout → fit → ResizeObserver → destroy).
 *
 * El árbol respeta EXACTAMENTE la forma de las notas de clase: la posición de
 * cada nodo se calcula con `computePositions` (DFS in-order, igual que antes) y
 * se inyecta como layout `preset`, de modo que el hijo izquierdo (0) queda a la
 * izquierda y el derecho (1) a la derecha, sin que un layout automático altere
 * el orden.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react'
import cytoscape, { type Core } from 'cytoscape'
import { Box, Chip, Stack, Tooltip, IconButton } from '@mui/material'
import SwapHorizIcon from '@mui/icons-material/SwapHoriz'
import type { HuffmanNode } from './huffmanTypes'

// ─── Paleta ─────────────────────────────────────────────────────────────────

const NAVY        = '#1E2761'
const NAVY_DARK   = '#141A47'
const TEAL        = '#00C2A8'
const AMBER       = '#F5A623'
const AMBER_LIGHT = '#FFF3D4'
const PURPLE      = '#6C63FF'
const PURPLE_DARK = '#4B45CC'
const PURPLE_LIGHT= '#EAE8FF'
const GRAY_LIGHT  = '#E2E8F0'
const EDGE_ZERO   = '#3B82F6'
const EDGE_ONE    = '#EC4899'
const CANVAS_BG   = '#F4F7FF'

const NODE_SIZE = 64
const H_GAP     = 46   // separación horizontal extra entre hojas
const V_GAP     = 130  // separación vertical entre niveles

// ─── Layout determinista (DFS in-order → garantiza izq=0, der=1) ─────────────

function computePositions(
  visibleNodes: HuffmanNode[],
  rootId: string,
): Map<string, { x: number; y: number }> {
  const nodeMap = new Map<string, HuffmanNode>(visibleNodes.map((n) => [n.id, n]))
  const visibleIds = new Set(visibleNodes.map((n) => n.id))

  const getLeft  = (id: string) => { const n = nodeMap.get(id); return n?.left  && visibleIds.has(n.left)  ? n.left  : null }
  const getRight = (id: string) => { const n = nodeMap.get(id); return n?.right && visibleIds.has(n.right) ? n.right : null }

  // 1. Asignar "slots" horizontales a las hojas por recorrido in-order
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

  // 2. Asignar profundidad (y) por BFS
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

  const step = NODE_SIZE + H_GAP
  const positions = new Map<string, { x: number; y: number }>()
  visibleNodes.forEach((n) => {
    const slot  = slotMap.get(n.id) ?? 0
    const depth = depthMap.get(n.id) ?? 0
    positions.set(n.id, { x: slot * step, y: depth * V_GAP })
  })

  return positions
}

// ─── Hoja de estilos de Cytoscape para el árbol ──────────────────────────────

function huffmanStylesheet(): cytoscape.StylesheetJson {
  return [
    {
      // Nodo interno (por defecto): círculo lila con la probabilidad.
      selector: 'node',
      style: {
        width: NODE_SIZE,
        height: NODE_SIZE,
        shape: 'ellipse',
        'background-color': PURPLE_LIGHT,
        'border-color': PURPLE,
        'border-width': 2.5,
        label: 'data(label)',
        color: PURPLE_DARK,
        'font-size': 12,
        'font-weight': 800,
        'text-valign': 'center',
        'text-halign': 'center',
        'text-wrap': 'wrap',
      },
    },
    {
      // Hojas: cuadrado redondeado teal con la letra + probabilidad.
      selector: 'node.leaf',
      style: {
        shape: 'round-rectangle',
        'background-color': TEAL,
        'border-color': '#ffffff',
        'border-width': 2,
        color: '#ffffff',
        'font-size': 13,
      },
    },
    {
      // Raíz: círculo navy con borde ámbar.
      selector: 'node.root',
      style: {
        shape: 'ellipse',
        'background-color': NAVY,
        'border-color': AMBER,
        'border-width': 3.5,
        color: '#ffffff',
        'font-size': 12,
      },
    },
    {
      // Nodo activo en el paso actual.
      selector: 'node.highlight',
      style: {
        'background-color': AMBER,
        'border-color': '#F97316',
        'border-width': 3.5,
        color: '#ffffff',
      },
    },
    {
      selector: 'edge',
      style: {
        width: 2.6,
        'curve-style': 'straight',
        'line-color': EDGE_ZERO,
        'target-arrow-shape': 'none',
        label: 'data(bit)',
        color: '#ffffff',
        'font-size': 11,
        'font-weight': 800,
        'font-family': 'monospace',
        'text-background-color': EDGE_ZERO,
        'text-background-opacity': 1,
        'text-background-padding': '3px',
        'text-background-shape': 'roundrectangle',
        'text-border-color': '#ffffff',
        'text-border-width': 1.5,
        'text-border-opacity': 1,
      },
    },
    {
      // Arista con bit 1.
      selector: 'edge.bit1',
      style: {
        'line-color': EDGE_ONE,
        'text-background-color': EDGE_ONE,
      },
    },
  ]
}

// ─── Construcción de elementos de Cytoscape ───────────────────────────────────

interface ElementBundle {
  nodes: cytoscape.ElementDefinition[]
  edges: cytoscape.ElementDefinition[]
}

function buildElements(
  visibleNodes: HuffmanNode[],
  highlightedIds: string[],
  rootId: string,
  swapped: boolean,
  totalLen: number,
): ElementBundle {
  const positions = computePositions(visibleNodes, rootId)
  const visibleIds = new Set(visibleNodes.map((n) => n.id))
  const highlightSet = new Set(highlightedIds)

  const nodes: cytoscape.ElementDefinition[] = visibleNodes.map((n) => {
    const isLeaf = n.char !== null
    const isRoot = n.id === rootId
    // Probabilidad como fracción n/totalLen (p. ej. 8/8, 4/8), no decimal.
    const numerador = Math.round(n.prob * totalLen)
    const frac = `${numerador}/${totalLen}`
    const label = isLeaf ? `${n.char}\n${frac}` : (isRoot ? `raíz\n${frac}` : frac)

    const classes: string[] = []
    if (isRoot) classes.push('root')
    else if (isLeaf) classes.push('leaf')
    if (highlightSet.has(n.id)) classes.push('highlight')

    const pos = positions.get(n.id) ?? { x: 0, y: 0 }
    return {
      group: 'nodes',
      data: { id: n.id, label },
      position: { x: pos.x, y: pos.y },
      classes: classes.join(' ') || undefined,
    }
  })

  const edges: cytoscape.ElementDefinition[] = []
  visibleNodes.forEach((n) => {
    const addEdge = (childId: string | null, isLeftChild: boolean) => {
      if (!childId || !visibleIds.has(childId)) return
      // hijo izquierdo → '0' (o '1' si está invertido); derecho → al revés
      const bit = (isLeftChild !== swapped) ? '0' : '1'
      edges.push({
        group: 'edges',
        data: { id: `e-${n.id}-${childId}`, source: n.id, target: childId, bit },
        classes: bit === '1' ? 'bit1' : undefined,
      })
    }
    addEdge(n.left, true)
    addEdge(n.right, false)
  })

  return { nodes, edges }
}

// ─── Componente ───────────────────────────────────────────────────────────────

interface HuffmanTreeViewProps {
  allNodes: HuffmanNode[]
  visibleNodeIds: string[]
  highlightedIds?: string[]
  rootId: string
  totalLen: number
  fitKey?: number
}

export const HuffmanTreeView: React.FC<HuffmanTreeViewProps> = ({
  allNodes,
  visibleNodeIds,
  highlightedIds = [],
  rootId,
  totalLen,
  fitKey = 0,
}) => {
  const [swapped, setSwapped] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const cyRef = useRef<Core | null>(null)

  const visibleNodes = useMemo(
    () => allNodes.filter((n) => visibleNodeIds.includes(n.id)),
    [allNodes, visibleNodeIds],
  )

  // Firma estable: solo recrea elementos cuando cambia algo relevante.
  const firma = useMemo(
    () =>
      JSON.stringify({
        ids: visibleNodes.map((n) => n.id),
        hl: [...highlightedIds].sort(),
        rootId,
        swapped,
        totalLen,
      }),
    [visibleNodes, highlightedIds, rootId, swapped, totalLen],
  )

  // Instancia única de Cytoscape (se crea una vez por montaje del canvas).
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const cy = cytoscape({
      container,
      style: huffmanStylesheet(),
      minZoom: 0.2,
      maxZoom: 2,
      wheelSensitivity: 0.2,
      boxSelectionEnabled: false,
      autounselectify: true,
    })
    cyRef.current = cy

    return () => {
      cy.destroy()
      cyRef.current = null
    }
  }, [])

  // Sincroniza elementos + layout cuando cambia la firma.
  useEffect(() => {
    const cy = cyRef.current
    if (!cy || cy.destroyed()) return

    const { nodes, edges } = buildElements(visibleNodes, highlightedIds, rootId, swapped, totalLen)

    cy.batch(() => {
      cy.elements().remove()
      cy.add(nodes)
      cy.add(edges)
    })

    // `preset` respeta las posiciones calculadas a mano (izq=0, der=1).
    cy.layout({ name: 'preset', padding: 24, animate: false }).run()
    cy.resize()
    cy.fit(undefined, 28)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firma, fitKey])

  // Reajuste al redimensionar el contenedor.
  useEffect(() => {
    const container = containerRef.current
    if (!container || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => {
      const cy = cyRef.current
      if (cy && !cy.destroyed()) {
        cy.resize()
        cy.fit(undefined, 28)
      }
    })
    ro.observe(container)
    return () => ro.disconnect()
  }, [])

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
      {/* Leyenda + toggle */}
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

      {/* Lienzo de Cytoscape */}
      <Box sx={{
        height: 440,
        borderRadius: 3,
        overflow: 'hidden',
        border: '1.5px solid',
        borderColor: 'divider',
        bgcolor: CANVAS_BG,
        boxShadow: 'inset 0 2px 8px rgba(30,39,97,0.06)',
      }}>
        <Box ref={containerRef} sx={{ width: '100%', height: '100%' }} />
      </Box>
    </Box>
  )
}
