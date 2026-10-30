/**
 * GraphCanvas — visualización reutilizable de un `Grafo` usando React Flow + dagre.
 *
 * Recibe el modelo puro (`Grafo`) y lo pinta con auto-layout (dagre). Al cambiar
 * la topología (p. ej. tras aplicar una operación) se reorganiza y se reencuadra
 * automáticamente, sin necesidad de mover el grafo a mano.
 */
import { useEffect, useMemo, useState } from 'react'
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  Controls,
  Handle,
  Position,
  useReactFlow,
  useNodesState,
  useEdgesState,
  type Node,
  type Edge,
  type NodeProps,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import dagre from '@dagrejs/dagre'
import { Box, Typography } from '@mui/material'
import { ParallelEdge } from './ParallelEdge'
import { claveArista, type Grafo } from '../../algorithms/grafosOperaciones'

// Secuencia de offsets alternados: 0, 1, -1, 2, -2… para separar aristas paralelas.
function offsetAlternado(i: number): number {
  if (i === 0) return 0
  const paso = Math.ceil(i / 2)
  return i % 2 === 1 ? paso : -paso
}

// Paleta coherente con GraphDemo / docs 05-diseño-ui
const NAVY = '#1E2761'
const ICE = '#8497B0'
const MUTED = '#9AA3B2'

// Nodo circular de tamaño fijo (evita el estiramiento del nodo por defecto).
function VerticeNode({ data }: NodeProps) {
  const label = (data as { label: string }).label
  return (
    <Box
      sx={{
        width: 46,
        height: 46,
        borderRadius: '50%',
        bgcolor: NAVY,
        color: '#fff',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontWeight: 700,
        fontSize: 12,
        boxShadow: '0 3px 8px rgba(26,26,46,0.25)',
        border: '2px solid #fff',
        userSelect: 'none',
        px: 0.5,
        overflow: 'hidden',
        whiteSpace: 'nowrap',
      }}
    >
      <Handle type="target" position={Position.Top} style={{ opacity: 0 }} />
      {label}
      <Handle type="source" position={Position.Bottom} style={{ opacity: 0 }} />
    </Box>
  )
}

const nodeTypes = { vertice: VerticeNode }
const edgeTypes = { paralela: ParallelEdge }

// Colores para las conexiones generadas por la operación "suma".
const PALETA_SUMA = [
  '#1F4E79', '#8E24AA', '#0B8043', '#C62828', '#EF6C00',
  '#1565C0', '#6A1B9A', '#2E7D32', '#AD1457', '#283593',
]

function calcularLayout(nodos: Node[], aristas: Edge[]): Node[] {
  const g = new dagre.graphlib.Graph()
  g.setGraph({ rankdir: 'TB', nodesep: 50, ranksep: 70 })
  g.setDefaultEdgeLabel(() => ({}))

  nodos.forEach((n) => g.setNode(n.id, { width: 56, height: 48 }))
  aristas.forEach((e) => g.setEdge(e.source, e.target))
  dagre.layout(g)

  return nodos.map((n) => {
    const { x, y } = g.node(n.id)
    return { ...n, position: { x: x - 28, y: y - 24 } }
  })
}

interface GraphCanvasProps {
  grafo: Grafo
  /** Colorea las conexiones añadidas por la operación "suma". */
  colorearSuma?: boolean
  /** Mensaje cuando el grafo está vacío. */
  vacioLabel?: string
  height?: number
}

function GraphCanvasInner({ grafo, colorearSuma = false, height = 320 }: GraphCanvasProps) {
  const { fitView } = useReactFlow()

  // Firma estable que cambia solo cuando cambia la topología del grafo.
  const firma = useMemo(
    () =>
      JSON.stringify({
        v: grafo.vertices,
        a: grafo.aristas.map((e) => [e.nombre, e.inicio, e.fin]),
      }),
    [grafo],
  )

  const { nodosLayout, edgesCalc } = useMemo(() => {
    const coloresSuma = new Map<string, string>()
    const colorSuma = (grupo: string) => {
      if (!coloresSuma.has(grupo)) {
        coloresSuma.set(grupo, PALETA_SUMA[coloresSuma.size % PALETA_SUMA.length])
      }
      return coloresSuma.get(grupo)!
    }

    const visibles = grafo.aristas.filter(
      (a) => grafo.vertices.includes(a.inicio) && grafo.vertices.includes(a.fin),
    )
    const contador = new Map<string, number>()
    const edges: Edge[] = visibles.map((a, i) => {
      const color = colorearSuma && a.esConexionSuma ? colorSuma(a.grupoSuma || 's') : ICE
      const k = claveArista(a.inicio, a.fin)
      const posEnGrupo = contador.get(k) ?? 0
      contador.set(k, posEnGrupo + 1)
      return {
        id: `${a.nombre}-${i}`,
        source: a.inicio,
        target: a.fin,
        type: 'paralela',
        label: a.nombre,
        data: {
          nombre: a.nombre,
          color,
          parallelIndex: offsetAlternado(posEnGrupo),
        },
      }
    })

    const nodes: Node[] = grafo.vertices.map((v) => ({
      id: v,
      type: 'vertice',
      data: { label: v },
      position: { x: 0, y: 0 },
      width: 46,
      height: 46,
    }))

    return { nodosLayout: calcularLayout(nodes, edges), edgesCalc: edges }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firma, colorearSuma])

  const [nodos, setNodos, onNodesChange] = useNodesState(nodosLayout)
  const [edges, setEdges] = useEdgesState(edgesCalc)

  // Al cambiar la topología: nuevo layout + reencuadre automático.
  useEffect(() => {
    setNodos(nodosLayout)
    setEdges(edgesCalc)
    window.requestAnimationFrame(() => fitView({ padding: 0.25, duration: 300 }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firma, colorearSuma])

  return (
    <Box sx={{ height, bgcolor: '#20263B', borderRadius: 2, overflow: 'hidden', border: '1px solid', borderColor: 'divider' }}>
      <ReactFlow
        nodes={nodos}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodesChange={onNodesChange}
        fitView
        fitViewOptions={{ padding: 0.25 }}
        proOptions={{ hideAttribution: true }}
      >
        <Background color={MUTED} gap={20} />
        <Controls showInteractive={false} />
      </ReactFlow>
    </Box>
  )
}

export function GraphCanvas({
  grafo,
  colorearSuma = false,
  vacioLabel = 'Sin vértices para visualizar',
  height = 320,
}: GraphCanvasProps) {
  // Clave que fuerza remount al cambiar la topología, garantizando layout limpio + fit.
  const firma = useMemo(
    () => JSON.stringify({ v: grafo.vertices, a: grafo.aristas.map((e) => [e.nombre, e.inicio, e.fin]) }),
    [grafo],
  )
  const [key, setKey] = useState(firma)
  useEffect(() => setKey(firma), [firma])

  if (!grafo.vertices.length) {
    return (
      <Box
        sx={{
          height,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: 'background.default',
          borderRadius: 2,
          border: '1px dashed',
          borderColor: 'divider',
        }}
      >
        <Typography variant="body2" color="text.secondary">
          {vacioLabel}
        </Typography>
      </Box>
    )
  }

  return (
    <ReactFlowProvider>
      <GraphCanvasInner key={key} grafo={grafo} colorearSuma={colorearSuma} height={height} />
    </ReactFlowProvider>
  )
}
