/**
 * InteractiveGraphEditor — edición MANUAL de un grafo directamente sobre el lienzo.
 *
 * Interacciones:
 *   - Clic en zona vacía  -> crea un vértice (nombre autogenerado A, B, C…) en esa posición.
 *   - Arrastrar desde el borde de un nodo hasta otro -> crea una arista (nombre e1, e2…).
 *   - Arrastrar un nodo -> lo reposiciona.
 *   - Clic derecho sobre un nodo o arista -> menú contextual (Eliminar / Renombrar).
 *
 * Mantiene sincronizado el modelo puro `Grafo` hacia afuera vía `onChange`,
 * de modo que cualquier teoría de grafos pueda leerlo por debajo.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  Controls,
  ControlButton,
  Handle,
  Position,
  useReactFlow,
  useNodesState,
  useEdgesState,
  applyNodeChanges,
  type Node,
  type Edge,
  type Connection,
  type NodeProps,
  type NodeChange,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { Box, Menu, MenuItem, Tooltip, Typography } from '@mui/material'
import EditIcon from '@mui/icons-material/Edit'
import PanToolAltIcon from '@mui/icons-material/PanToolAlt'
import { ParallelEdge } from './ParallelEdge'
import {
  agregarArista,
  agregarVertice,
  clonarGrafo,
  eliminarArista,
  eliminarVertice,
  claveArista,
  type Grafo,
} from '../../algorithms/grafosOperaciones'

const NAVY = '#1E2761'
const ICE = '#8497B0'
const MUTED = '#9AA3B2'

// Nodo redondo personalizado con handles para conectar en cualquier dirección.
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
        fontSize: 13,
        boxShadow: '0 3px 8px rgba(26,26,46,0.3)',
        border: '2px solid #fff',
        userSelect: 'none',
      }}
    >
      <Handle type="source" position={Position.Top} style={{ opacity: 0, width: 46, height: 46, borderRadius: '50%', left: 0, top: 0, transform: 'none' }} />
      <Handle type="target" position={Position.Top} style={{ opacity: 0, width: 46, height: 46, borderRadius: '50%', left: 0, top: 0, transform: 'none' }} id="t" />
      {label}
    </Box>
  )
}

const nodeTypes = { vertice: VerticeNode }
const edgeTypes = { paralela: ParallelEdge }

// Secuencia de offsets alternados: 0, 1, -1, 2, -2, 3, -3… para separar paralelas.
function offsetAlternado(i: number): number {
  if (i === 0) return 0
  const paso = Math.ceil(i / 2)
  return i % 2 === 1 ? paso : -paso
}

type MenuState =
  | { tipo: 'nodo'; id: string; x: number; y: number }
  | { tipo: 'arista'; id: string; x: number; y: number }
  | null

interface Props {
  grafo: Grafo
  onChange: (g: Grafo) => void
  onError: (texto: string) => void
  /** posiciones persistentes de cada vértice */
  posiciones: Record<string, { x: number; y: number }>
  onPosiciones: (p: Record<string, { x: number; y: number }>) => void
  height?: number
}

function EditorInterno({ grafo, onChange, onError, posiciones, onPosiciones, height = 380 }: Props) {
  const { screenToFlowPosition } = useReactFlow()
  const wrapperRef = useRef<HTMLDivElement>(null)
  const [menu, setMenu] = useState<MenuState>(null)
  const [modoEdicion, setModoEdicion] = useState(true)

  // Nodos calculados a partir del modelo + posiciones persistidas.
  const nodosCalculados: Node[] = useMemo(
    () =>
      grafo.vertices.map((v, i) => ({
        id: v,
        type: 'vertice',
        position: posiciones[v] ?? { x: 80 + (i % 5) * 110, y: 60 + Math.floor(i / 5) * 100 },
        data: { label: v },
      })),
    [grafo.vertices, posiciones],
  )

  const edgesCalculados: Edge[] = useMemo(() => {
    const visibles = grafo.aristas.filter(
      (a) => grafo.vertices.includes(a.inicio) && grafo.vertices.includes(a.fin),
    )
    // Agrupar por par de vértices (sin dirección) para separar las paralelas.
    const contador = new Map<string, number>()
    return visibles.map((a, i) => {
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
          color: a.esConexionSuma ? '#8E24AA' : ICE,
          parallelIndex: offsetAlternado(posEnGrupo),
        },
      }
    })
  }, [grafo.aristas, grafo.vertices])

  // Estado controlado por React Flow: permite arrastrar los nodos con fluidez
  // (sin "teletransporte"). Se re-sincroniza cuando cambia el modelo.
  const [nodes, setNodes] = useNodesState(nodosCalculados)
  const [edges, setEdges] = useEdgesState(edgesCalculados)

  // Firma de la topología: solo re-sincronizamos los nodos cuando cambia el
  // conjunto de vértices (no en cada arrastre, para no pisar el movimiento).
  const firmaVertices = useMemo(() => grafo.vertices.join('|'), [grafo.vertices])
  useEffect(() => {
    setNodes(nodosCalculados)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firmaVertices])
  useEffect(() => {
    setEdges(edgesCalculados)
  }, [edgesCalculados, setEdges])

  // Arrastre nativo de React Flow (actualiza posición en tiempo real).
  const onNodesChange = useCallback(
    (changes: NodeChange[]) => setNodes((nds) => applyNodeChanges(changes, nds)),
    [setNodes],
  )

  // --- Crear vértice al hacer clic en zona vacía (solo en modo edición) ---
  const onPaneClick = useCallback(
    (evt: React.MouseEvent | MouseEvent) => {
      setMenu(null)
      if (!modoEdicion) return
      const pos = screenToFlowPosition({ x: evt.clientX, y: evt.clientY })
      try {
        const g = clonarGrafo(grafo)
        const nombre = agregarVertice(g)
        onPosiciones({ ...posiciones, [nombre]: { x: pos.x - 23, y: pos.y - 23 } })
        onChange(g)
      } catch (e) {
        onError((e as Error).message)
      }
    },
    [modoEdicion, grafo, posiciones, onChange, onPosiciones, onError, screenToFlowPosition],
  )

  // --- Crear arista al conectar dos nodos ---
  const onConnect = useCallback(
    (conn: Connection) => {
      if (!conn.source || !conn.target) return
      try {
        const g = clonarGrafo(grafo)
        agregarArista(g, undefined, conn.source, conn.target)
        onChange(g)
      } catch (e) {
        onError((e as Error).message)
      }
    },
    [grafo, onChange, onError],
  )

  // --- Persistir posición al arrastrar ---
  const onNodeDragStop = useCallback(
    (_: unknown, node: Node) => {
      onPosiciones({ ...posiciones, [node.id]: node.position })
    },
    [posiciones, onPosiciones],
  )

  // --- Menú contextual (clic derecho) ---
  const abrirMenuNodo = useCallback((evt: React.MouseEvent | MouseEvent, node: Node) => {
    evt.preventDefault()
    setMenu({ tipo: 'nodo', id: node.id, x: evt.clientX, y: evt.clientY })
  }, [])

  const abrirMenuArista = useCallback(
    (evt: React.MouseEvent | MouseEvent, edge: Edge) => {
      evt.preventDefault()
      const nombre = (edge.data as { nombre: string })?.nombre ?? edge.label
      setMenu({ tipo: 'arista', id: String(nombre), x: evt.clientX, y: evt.clientY })
    },
    [],
  )

  const cerrarMenu = () => setMenu(null)

  const eliminarSeleccion = () => {
    if (!menu) return
    try {
      const g = clonarGrafo(grafo)
      if (menu.tipo === 'nodo') {
        eliminarVertice(g, menu.id)
        const copia = { ...posiciones }
        delete copia[menu.id]
        onPosiciones(copia)
      } else {
        eliminarArista(g, menu.id)
      }
      onChange(g)
    } catch (e) {
      onError((e as Error).message)
    } finally {
      cerrarMenu()
    }
  }

  const renombrarSeleccion = () => {
    if (!menu) return
    const actual = menu.id
    const nuevo = window.prompt(
      menu.tipo === 'nodo' ? 'Nuevo nombre del vértice:' : 'Nuevo nombre de la arista:',
      actual,
    )
    if (nuevo == null) return cerrarMenu()
    const limpio = nuevo.trim()
    if (!limpio || limpio === actual) return cerrarMenu()

    try {
      const g = clonarGrafo(grafo)
      if (menu.tipo === 'nodo') {
        if (g.vertices.includes(limpio)) throw new Error('Ya existe un vértice con ese nombre.')
        g.vertices = g.vertices.map((v) => (v === actual ? limpio : v))
        g.aristas = g.aristas.map((a) => ({
          ...a,
          inicio: a.inicio === actual ? limpio : a.inicio,
          fin: a.fin === actual ? limpio : a.fin,
        }))
        const copia = { ...posiciones }
        if (copia[actual]) {
          copia[limpio] = copia[actual]
          delete copia[actual]
        }
        onPosiciones(copia)
      } else {
        if (g.aristas.some((a) => a.nombre === limpio)) throw new Error('Ya existe una arista con ese nombre.')
        g.aristas = g.aristas.map((a) => (a.nombre === actual ? { ...a, nombre: limpio } : a))
      }
      onChange(g)
    } catch (e) {
      onError((e as Error).message)
    } finally {
      cerrarMenu()
    }
  }

  return (
    <Box
      ref={wrapperRef}
      sx={{
        height,
        bgcolor: '#20263B',
        borderRadius: 2,
        overflow: 'hidden',
        border: '1px solid',
        borderColor: 'divider',
        position: 'relative',
        // Cursor del pane según el modo (doc React Flow: sobrescribir con !important).
        // Edición -> crosshair (clic para crear vértice); Vista -> grab (solo mover/pan).
        '& .react-flow__pane': { cursor: `${modoEdicion ? 'crosshair' : 'grab'} !important` },
        '& .react-flow__pane.selection': { cursor: `${modoEdicion ? 'crosshair' : 'grab'} !important` },
        '& .react-flow__pane.dragging': { cursor: 'grabbing !important' },
        '& .react-flow__node': { cursor: 'grab !important' },
        '& .react-flow__node.dragging': { cursor: 'grabbing !important' },
      }}
    >
      {grafo.vertices.length === 0 && modoEdicion && (
        <Typography
          variant="caption"
          color="#CADCFC"
          sx={{ position: 'absolute', top: 10, left: 0, right: 0, textAlign: 'center', zIndex: 5, pointerEvents: 'none' }}
        >
          Haz clic en el lienzo para crear un vértice · arrastra de un nodo a otro para unir · clic derecho para editar
        </Typography>
      )}
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        nodesConnectable={modoEdicion}
        onNodesChange={onNodesChange}
        onConnect={onConnect}
        onPaneClick={onPaneClick}
        onNodeDragStop={onNodeDragStop}
        onNodeContextMenu={abrirMenuNodo}
        onEdgeContextMenu={abrirMenuArista}
        fitView
        fitViewOptions={{ padding: 0.3, maxZoom: 1 }}
        proOptions={{ hideAttribution: true }}
      >
        <Background color={MUTED} gap={20} />
        <Controls showInteractive={false}>
          <Tooltip title={modoEdicion ? 'Modo edición (clic para crear, arrastrar para unir)' : 'Modo vista (solo mover, sin unir por error)'} placement="right">
            <ControlButton onClick={() => setModoEdicion((m) => !m)} aria-label="Cambiar modo edición/vista">
              {modoEdicion ? <EditIcon sx={{ fontSize: 16 }} /> : <PanToolAltIcon sx={{ fontSize: 16 }} />}
            </ControlButton>
          </Tooltip>
        </Controls>
      </ReactFlow>

      <Menu
        open={menu != null}
        onClose={cerrarMenu}
        anchorReference="anchorPosition"
        anchorPosition={menu ? { top: menu.y, left: menu.x } : undefined}
      >
        <MenuItem disabled sx={{ fontWeight: 700, opacity: 1 }}>
          {menu?.tipo === 'nodo' ? `Vértice ${menu.id}` : `Arista ${menu?.id}`}
        </MenuItem>
        <MenuItem onClick={renombrarSeleccion}>Renombrar</MenuItem>
        <MenuItem onClick={eliminarSeleccion} sx={{ color: 'error.main' }}>
          Eliminar
        </MenuItem>
      </Menu>
    </Box>
  )
}

export function InteractiveGraphEditor(props: Props) {
  return (
    <ReactFlowProvider>
      <EditorInterno {...props} />
    </ReactFlowProvider>
  )
}
