/**
 * InteractiveDirectedGraphEditor — edición MANUAL sobre el lienzo de un grafo
 * que puede ser DIRIGIDO y/o PONDERADO. Es la versión general del
 * InteractiveGraphEditor (que es no dirigido y sin peso), para reutilizarla en
 * los temas de Algoritmos y Matrices manteniendo el estándar de la app:
 *
 *   - Clic en zona vacía  -> crea un vértice (A, B, C…) en esa posición.
 *   - Arrastrar de un nodo a otro -> crea una arista (pregunta el peso si aplica).
 *   - Arrastrar un nodo -> lo reposiciona.
 *   - Clic derecho sobre nodo/arista -> menú (Renombrar / Editar peso / Eliminar).
 *
 * Trabaja sobre un modelo genérico y neutro (`EditorGrafo`) y notifica cambios
 * por `onChange`, para que cada vista lo adapte a su tipo propio (GrafoDir,
 * GrafoPeso, GrafoSimple…).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  Controls,
  ControlButton,
  ConnectionMode,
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
import { DirectedParallelEdge } from './DirectedParallelEdge'

const NAVY = '#1E2761'
const ICE = '#8497B0'
const MUTED = '#9AA3B2'

// ---------------------------------------------------------------------------
// Modelo neutro del editor (independiente de los tipos de cada vista)
// ---------------------------------------------------------------------------
export interface EditorArista {
  /** Identificador/etiqueta única de la arista. */
  id: string
  inicio: string
  fin: string
  /** Peso opcional (solo si el editor es ponderado). */
  peso?: number
}

export interface EditorGrafo {
  vertices: string[]
  aristas: EditorArista[]
}

export type Posiciones = Record<string, { x: number; y: number }>

// ---------------------------------------------------------------------------
// Nodo circular con handles en todo el borde
// ---------------------------------------------------------------------------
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
      <Handle
        type="target"
        position={Position.Top}
        id="t"
        style={{ opacity: 0, width: 46, height: 46, borderRadius: '50%', left: 0, top: 0, transform: 'none' }}
      />
      <Handle
        type="source"
        position={Position.Top}
        id="s"
        style={{ opacity: 0, width: 46, height: 46, borderRadius: '50%', left: 0, top: 0, transform: 'none', zIndex: 1 }}
      />
      {label}
    </Box>
  )
}

const nodeTypes = { vertice: VerticeNode }
const edgeTypes = { dirigida: DirectedParallelEdge }

type MenuState =
  | { tipo: 'nodo'; id: string; x: number; y: number }
  | { tipo: 'arista'; id: string; x: number; y: number }
  | null

interface Props {
  grafo: EditorGrafo
  onChange: (g: EditorGrafo) => void
  onError: (texto: string) => void
  posiciones: Posiciones
  onPosiciones: (p: Posiciones) => void
  /** Si el editor es dirigido, dibuja flechas. */
  dirigido?: boolean
  /** Si es ponderado, pide/edita el peso de cada arista. */
  ponderado?: boolean
  /** Genera el siguiente nombre de vértice disponible. */
  siguienteVertice: (vertices: string[]) => string
  /** Genera el siguiente id/etiqueta de arista disponible. */
  siguienteArista: (aristas: EditorArista[]) => string
  height?: number
}

function claveUnd(a: string, b: string): string {
  return a < b ? `${a}::${b}` : `${b}::${a}`
}

function offsetAlternado(i: number): number {
  if (i === 0) return 0
  const paso = Math.ceil(i / 2)
  return i % 2 === 1 ? paso : -paso
}

function EditorInterno({
  grafo,
  onChange,
  onError,
  posiciones,
  onPosiciones,
  dirigido = false,
  ponderado = false,
  siguienteVertice,
  siguienteArista,
  height = 380,
}: Props) {
  const { screenToFlowPosition } = useReactFlow()
  const wrapperRef = useRef<HTMLDivElement>(null)
  const connectStartRef = useRef<string | null>(null)
  const [menu, setMenu] = useState<MenuState>(null)
  const [modoEdicion, setModoEdicion] = useState(true)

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
    const visibles = grafo.aristas.filter((a) => grafo.vertices.includes(a.inicio) && grafo.vertices.includes(a.fin))
    // Agrupamos por par NO dirigido para separar tanto las paralelas como los
    // pares opuestos (a→b y b→a). El signo del offset depende del sentido para
    // que a→b y b→a se curven a lados contrarios y no se solapen.
    const contador = new Map<string, number>()
    return visibles.map((a, i) => {
      const k = claveUnd(a.inicio, a.fin)
      const posEnGrupo = contador.get(k) ?? 0
      contador.set(k, posEnGrupo + 1)
      const sentido = a.inicio <= a.fin ? 1 : -1
      const base = offsetAlternado(posEnGrupo)
      const parallelIndex = base === 0 ? (dirigido ? sentido * 0.9 : 0) : base
      const etiqueta = ponderado && a.peso !== undefined ? `${a.id} (${a.peso})` : a.id
      return {
        id: `${a.id}-${i}`,
        source: a.inicio,
        target: a.fin,
        sourceHandle: 's',
        targetHandle: 't',
        label: etiqueta,
        type: 'dirigida',
        data: { parallelIndex, directed: dirigido, color: ICE },
      }
    })
  }, [grafo.aristas, grafo.vertices, dirigido, ponderado])

  const [nodes, setNodes] = useNodesState(nodosCalculados)
  const [edges, setEdges] = useEdgesState(edgesCalculados)

  const firmaVertices = useMemo(() => grafo.vertices.join('|'), [grafo.vertices])
  useEffect(() => {
    setNodes(nodosCalculados)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firmaVertices])
  useEffect(() => {
    setEdges(edgesCalculados)
  }, [edgesCalculados, setEdges])

  const onNodesChange = useCallback(
    (changes: NodeChange[]) => setNodes((nds) => applyNodeChanges(changes, nds)),
    [setNodes],
  )

  const pedirPeso = useCallback(
    (actual?: number): number | null => {
      const txt = window.prompt('Peso de la arista (número positivo):', actual != null ? String(actual) : '1')
      if (txt == null) return null
      const p = Number(txt)
      if (!Number.isFinite(p) || p <= 0) {
        onError('El peso debe ser un número positivo.')
        return null
      }
      return p
    },
    [onError],
  )

  // --- Crear vértice al hacer clic en zona vacía ---
  const onPaneClick = useCallback(
    (evt: React.MouseEvent | MouseEvent) => {
      setMenu(null)
      if (!modoEdicion) return
      const pos = screenToFlowPosition({ x: evt.clientX, y: evt.clientY })
      try {
        const nombre = siguienteVertice(grafo.vertices)
        if (grafo.vertices.includes(nombre)) throw new Error('El vértice ya existe.')
        onPosiciones({ ...posiciones, [nombre]: { x: pos.x - 23, y: pos.y - 23 } })
        onChange({ vertices: [...grafo.vertices, nombre], aristas: grafo.aristas })
      } catch (e) {
        onError((e as Error).message)
      }
    },
    [modoEdicion, grafo, posiciones, onChange, onPosiciones, onError, screenToFlowPosition, siguienteVertice],
  )

  // --- Crear arista al conectar dos nodos ---
  // `onConnectStart` recuerda el nodo donde EMPEZÓ el arrastre; así forzamos que
  // ese nodo sea el ORIGEN (a→b si arrastro de a hacia b), evitando la flecha
  // invertida que produce ConnectionMode.Loose cuando se suelta sobre otro nodo.
  const onConnectStart = useCallback(
    (_: unknown, params: { nodeId: string | null }) => {
      connectStartRef.current = params.nodeId ?? null
    },
    [],
  )

  const onConnect = useCallback(
    (conn: Connection) => {
      if (!conn.source || !conn.target) return
      try {
        const origen = connectStartRef.current
        // Forzamos el sentido según dónde empezó el arrastre.
        let u = conn.source
        let v = conn.target
        if (origen) {
          if (origen === conn.target) {
            u = conn.target
            v = conn.source
          } else {
            u = origen
            v = conn.source === origen ? conn.target : conn.source
          }
        }
        if (u === v) throw new Error('No se permiten lazos.')
        const existe = grafo.aristas.some((a) =>
          dirigido ? a.inicio === u && a.fin === v : claveUnd(a.inicio, a.fin) === claveUnd(u, v),
        )
        if (existe) throw new Error('La arista ya existe.')
        let peso: number | undefined
        if (ponderado) {
          const p = pedirPeso()
          if (p === null) return
          peso = p
        }
        const id = siguienteArista(grafo.aristas)
        onChange({ vertices: grafo.vertices, aristas: [...grafo.aristas, { id, inicio: u, fin: v, peso }] })
      } catch (e) {
        onError((e as Error).message)
      }
    },
    [grafo, dirigido, ponderado, onChange, onError, pedirPeso, siguienteArista],
  )

  const onNodeDragStop = useCallback(
    (_: unknown, node: Node) => {
      onPosiciones({ ...posiciones, [node.id]: node.position })
    },
    [posiciones, onPosiciones],
  )

  const abrirMenuNodo = useCallback((evt: React.MouseEvent | MouseEvent, node: Node) => {
    evt.preventDefault()
    setMenu({ tipo: 'nodo', id: node.id, x: evt.clientX, y: evt.clientY })
  }, [])

  const abrirMenuArista = useCallback((evt: React.MouseEvent | MouseEvent, edge: Edge) => {
    evt.preventDefault()
    // El id visual es `${a.id}-${i}`; recuperamos el id lógico quitando el sufijo.
    const idLogico = String(edge.id).replace(/-\d+$/, '')
    setMenu({ tipo: 'arista', id: idLogico, x: evt.clientX, y: evt.clientY })
  }, [])

  const cerrarMenu = () => setMenu(null)

  const eliminarSeleccion = () => {
    if (!menu) return
    try {
      if (menu.tipo === 'nodo') {
        const copia = { ...posiciones }
        delete copia[menu.id]
        onPosiciones(copia)
        onChange({
          vertices: grafo.vertices.filter((v) => v !== menu.id),
          aristas: grafo.aristas.filter((a) => a.inicio !== menu.id && a.fin !== menu.id),
        })
      } else {
        onChange({ vertices: grafo.vertices, aristas: grafo.aristas.filter((a) => a.id !== menu.id) })
      }
    } catch (e) {
      onError((e as Error).message)
    } finally {
      cerrarMenu()
    }
  }

  const renombrarSeleccion = () => {
    if (!menu) return
    const actual = menu.id
    const nuevo = window.prompt(menu.tipo === 'nodo' ? 'Nuevo nombre del vértice:' : 'Nueva etiqueta de la arista:', actual)
    if (nuevo == null) return cerrarMenu()
    const limpio = nuevo.trim()
    if (!limpio || limpio === actual) return cerrarMenu()
    try {
      if (menu.tipo === 'nodo') {
        if (grafo.vertices.includes(limpio)) throw new Error('Ya existe un vértice con ese nombre.')
        const copia = { ...posiciones }
        if (copia[actual]) {
          copia[limpio] = copia[actual]
          delete copia[actual]
        }
        onPosiciones(copia)
        onChange({
          vertices: grafo.vertices.map((v) => (v === actual ? limpio : v)),
          aristas: grafo.aristas.map((a) => ({
            ...a,
            inicio: a.inicio === actual ? limpio : a.inicio,
            fin: a.fin === actual ? limpio : a.fin,
          })),
        })
      } else {
        if (grafo.aristas.some((a) => a.id === limpio)) throw new Error('Ya existe una arista con esa etiqueta.')
        onChange({
          vertices: grafo.vertices,
          aristas: grafo.aristas.map((a) => (a.id === actual ? { ...a, id: limpio } : a)),
        })
      }
    } catch (e) {
      onError((e as Error).message)
    } finally {
      cerrarMenu()
    }
  }

  const editarPeso = () => {
    if (!menu || menu.tipo !== 'arista') return
    const arista = grafo.aristas.find((a) => a.id === menu.id)
    if (!arista) return cerrarMenu()
    const p = pedirPeso(arista.peso)
    if (p === null) return cerrarMenu()
    onChange({
      vertices: grafo.vertices,
      aristas: grafo.aristas.map((a) => (a.id === menu.id ? { ...a, peso: p } : a)),
    })
    cerrarMenu()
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
        connectionMode={ConnectionMode.Loose}
        nodesConnectable={modoEdicion}
        onNodesChange={onNodesChange}
        onConnect={onConnect}
        onConnectStart={onConnectStart}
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
          <Tooltip
            title={modoEdicion ? 'Modo edición (clic para crear, arrastrar para unir)' : 'Modo vista (solo mover)'}
            placement="right"
          >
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
        {menu?.tipo === 'arista' && ponderado && <MenuItem onClick={editarPeso}>Editar peso</MenuItem>}
        <MenuItem onClick={eliminarSeleccion} sx={{ color: 'error.main' }}>
          Eliminar
        </MenuItem>
      </Menu>
    </Box>
  )
}

export function InteractiveDirectedGraphEditor(props: Props) {
  return (
    <ReactFlowProvider>
      <EditorInterno {...props} />
    </ReactFlowProvider>
  )
}

export default InteractiveDirectedGraphEditor
