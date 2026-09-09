import React, { useState, useMemo, useEffect, useCallback } from 'react'
import {
  Box, Card, CardContent, Container, Grid, IconButton, Stack, Typography,
  Alert, Tooltip, Snackbar, type AlertColor
} from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import HelpOutlinedIcon from '@mui/icons-material/HelpOutlined'
import SaveIcon from '@mui/icons-material/Save'
import RestoreIcon from '@mui/icons-material/Restore'

import { buildDigitalTree, buildRadixTree, type DigitalNode, type RadixNode } from '../algorithms/digitalTrees'
import { ReactFlow, Background, BackgroundVariant, Controls, useNodesState, useEdgesState, type Node, type Edge, MarkerType, Handle, Position } from '@xyflow/react'
import dagre from '@dagrejs/dagre'
import '@xyflow/react/dist/style.css'

import { ConfigForm } from '../components/busqueda/ConfigForm'
import { InsertForm } from '../components/busqueda/InsertForm'
import { OperationsPanel } from '../components/busqueda/OperationsPanel'
import { HelpDialog } from '../components/busqueda/HelpDialog'
import type { ConfigEstructura, EtapaVista, PasoArbol } from '../algorithms/types'

interface DigitalTreesViewProps {
  tipo: 'arbol_digital' | 'arbol_residuo'
  onVolver: () => void
}

const NODE_W = 75
const NODE_H = 75

// Layout for binary digital tree
function buildDigitalLayout(allNodes: DigitalNode[], rootId: string | null, activeNodeId?: string | null, fase?: string): { nodes: Node[]; edges: Edge[] } {
  if (!rootId || allNodes.length === 0) return { nodes: [], edges: [] }
  const g = new dagre.graphlib.Graph()
  g.setGraph({ rankdir: 'TB', nodesep: 80, ranksep: 100, align: 'UL' })
  g.setDefaultEdgeLabel(() => ({}))

  const flowNodes: Node[] = []
  const flowEdges: Edge[] = []

  allNodes.forEach((n) => {
    g.setNode(n.id, { width: NODE_W, height: NODE_H })
    const isActive = n.id === activeNodeId
    const isMatch = isActive && fase === 'coincidencia'
    const isEliminado = isActive && fase === 'eliminado'
    flowNodes.push({
      id: n.id,
      position: { x: 0, y: 0 },
      data: { label: n.key.toString(), binaryStr: n.binaryStr, isRoot: n.id === rootId, isActive, isMatch, isEliminado, type: 'digital' },
      type: 'customNode',
    })
    if (n.left) {
      g.setEdge(n.id, n.left)
      flowEdges.push({
        id: `e-${n.id}-${n.left}`, source: n.id, target: n.left,
        label: '0',
        markerEnd: { type: MarkerType.ArrowClosed, color: '#3B82F6' },
        style: { stroke: '#3B82F6', strokeWidth: 2, opacity: isActive ? 0.3 : 1 },
        labelStyle: { fill: '#3B82F6', fontWeight: 800, fontSize: 14 },
        labelBgStyle: { fill: '#fff', fillOpacity: 0.8 },
      })
    }
    if (n.right) {
      g.setEdge(n.id, n.right)
      flowEdges.push({
        id: `e-${n.id}-${n.right}`, source: n.id, target: n.right,
        label: '1',
        markerEnd: { type: MarkerType.ArrowClosed, color: '#EC4899' },
        style: { stroke: '#EC4899', strokeWidth: 2, opacity: isActive ? 0.3 : 1 },
        labelStyle: { fill: '#EC4899', fontWeight: 800, fontSize: 14 },
        labelBgStyle: { fill: '#fff', fillOpacity: 0.8 },
      })
    }
  })

  dagre.layout(g)

  allNodes.forEach((n) => {
    if (n.left && n.right) {
      const lPos = g.node(n.left)
      const rPos = g.node(n.right)
      if (lPos && rPos && lPos.x > rPos.x) {
        const tmp = lPos.x; lPos.x = rPos.x; rPos.x = tmp
      }
    }
  })

  return { 
    nodes: flowNodes.map((n) => {
      const pos = g.node(n.id)
      return { ...n, position: { x: pos.x - NODE_W / 2, y: pos.y - NODE_H / 2 } }
    }), 
    edges: flowEdges 
  }
}

// Layout for radix tree
function buildRadixLayout(allNodes: RadixNode[], rootId: string | null, activeNodeId?: string | null, fase?: string): { nodes: Node[]; edges: Edge[] } {
  if (!rootId || allNodes.length === 0) return { nodes: [], edges: [] }
  const g = new dagre.graphlib.Graph()
  g.setGraph({ rankdir: 'TB', nodesep: 60, ranksep: 100, align: 'UL' })
  g.setDefaultEdgeLabel(() => ({}))

  const flowNodes: Node[] = []
  const flowEdges: Edge[] = []
  const colors = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444']
  const labels = ['00', '01', '10', '11']

  allNodes.forEach((n) => {
    g.setNode(n.id, { width: NODE_W, height: NODE_H })
    const isActive = n.id === activeNodeId
    const isMatch = isActive && fase === 'coincidencia'
    const isEliminado = isActive && fase === 'eliminado'
    flowNodes.push({
      id: n.id,
      position: { x: 0, y: 0 },
      data: { label: n.key.toString(), binaryStr: n.binaryStr, isRoot: n.id === rootId, isActive, isMatch, isEliminado, type: 'radix' },
      type: 'customNode',
    })
    n.children.forEach((childId, idx) => {
      if (childId) {
        g.setEdge(n.id, childId)
        flowEdges.push({
          id: `e-${n.id}-${childId}`, source: n.id, target: childId,
          label: labels[idx],
          markerEnd: { type: MarkerType.ArrowClosed, color: colors[idx] },
          style: { stroke: colors[idx], strokeWidth: 2, opacity: isActive ? 0.3 : 1 },
          labelStyle: { fill: colors[idx], fontWeight: 800, fontSize: 13 },
          labelBgStyle: { fill: '#fff', fillOpacity: 0.8 },
        })
      }
    })
  })

  dagre.layout(g)

  allNodes.forEach((n) => {
    const activeChildren = n.children.map((cId, idx) => cId ? { id: cId, idx } : null).filter(Boolean) as {id:string, idx:number}[]
    if (activeChildren.length > 1) {
      const positions = activeChildren.map(c => g.node(c.id).x).sort((a,b) => a - b)
      activeChildren.sort((a,b) => a.idx - b.idx)
      activeChildren.forEach((c, i) => {
        g.node(c.id).x = positions[i]
      })
    }
  })

  return { 
    nodes: flowNodes.map((n) => {
      const pos = g.node(n.id)
      return { ...n, position: { x: pos.x - NODE_W / 2, y: pos.y - NODE_H / 2 } }
    }), 
    edges: flowEdges 
  }
}

const CustomNodeComponent = ({ data }: { data: any }) => {
  let borderColor = data.isRoot ? '#F5A623' : '#1E2761'
  let bgColor = data.isRoot ? '#1E2761' : '#fff'
  let shadow = '0 4px 10px rgba(0,0,0,0.1)'
  let textColor = data.isRoot ? '#fff' : '#1E2761'

  if (data.isMatch) {
    borderColor = '#10B981' // Green
    bgColor = '#D1FAE5'
    shadow = '0 0 15px rgba(16, 185, 129, 0.8)'
    textColor = '#065F46'
  } else if (data.isEliminado) {
    borderColor = '#EF4444' // Red
    bgColor = '#FEE2E2'
    shadow = '0 0 15px rgba(239, 68, 68, 0.8)'
    textColor = '#991B1B'
  } else if (data.isActive) {
    borderColor = '#F5A623' // Yellow
    bgColor = '#FFFBEB'
    shadow = '0 0 15px rgba(245,166,35,0.8)'
    textColor = '#B45309'
  }

  return (
    <div style={{
      width: NODE_W, height: NODE_H, borderRadius: '50%',
      background: bgColor,
      border: `4px solid ${borderColor}`,
      boxShadow: shadow,
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      color: textColor,
      transition: 'all 0.3s ease',
      position: 'relative',
    }}>
      {!data.isRoot && <Handle type="target" position={Position.Top} style={{ visibility: 'hidden' }} />}
      <div style={{ fontSize: 20, fontWeight: 900 }}>{data.label}</div>
      <div style={{ fontSize: 10, fontFamily: 'monospace', opacity: 0.8 }}>{data.binaryStr}</div>
      <Handle type="source" position={Position.Bottom} style={{ visibility: 'hidden' }} />
    </div>
  )
}
const nodeTypes = { customNode: CustomNodeComponent }

export const DigitalTreesView: React.FC<DigitalTreesViewProps> = ({ tipo, onVolver }) => {
  const isDigital = tipo === 'arbol_digital'
  const title = isDigital ? 'Árbol Digital de Búsqueda' : 'Árbol de Residuo Múltiple (Radix 4)'
  const subtitle = isDigital ? 'Ramificación bit a bit (0/1)' : 'Ramificación por pares de bits (00/01/10/11)'

  const [etapa, setEtapa] = useState<EtapaVista>('config')
  const [config, setConfig] = useState<ConfigEstructura | null>(null)
  const [slots, setSlots] = useState<(number | null)[]>([]) // To keep array form consistent for operations
  
  const [helpOpen, setHelpOpen] = useState(false)
  const [snackbar, setSnackbar] = useState<{ open: boolean; msg: string; sev: AlertColor }>({ open: false, msg: '', sev: 'info' })
  const [pasoActual, setPasoActual] = useState<PasoArbol | undefined>()

  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([])
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([])

  const closeSnack = () => setSnackbar(s => ({ ...s, open: false }))
  const showSnack = (msg: string, sev: AlertColor = 'error') => setSnackbar({ open: true, msg, sev })

  const validKeys = useMemo(() => slots.filter((v): v is number => v !== null), [slots])

  const treeResult = useMemo(() => {
    return isDigital ? buildDigitalTree(validKeys) : buildRadixTree(validKeys)
  }, [isDigital, validKeys])

  const applyLayout = useCallback(() => {
    let layout;
    if (isDigital) {
      layout = buildDigitalLayout(treeResult.allNodes as DigitalNode[], treeResult.rootId, pasoActual?.nodoActualId, pasoActual?.fase)
    } else {
      layout = buildRadixLayout(treeResult.allNodes as RadixNode[], treeResult.rootId, pasoActual?.nodoActualId, pasoActual?.fase)
    }
    setNodes(layout.nodes)
    setEdges(layout.edges)
  }, [treeResult, isDigital, setNodes, setEdges, pasoActual])

  useEffect(() => {
    applyLayout()
  }, [applyLayout])

  const handleConfig = (cfg: ConfigEstructura) => {
    setConfig(cfg)
    setSlots(Array(cfg.n).fill(null))
    setEtapa('estructura')
    setPasoActual(undefined)
  }

  const handleInsertar = (clave: number) => {
    if (!config) return
    if (clave < 0 || clave > 255) {
      showSnack('En estos árboles solo se admiten valores entre 0 y 255.', 'warning')
      return
    }
    if (validKeys.includes(clave)) {
      showSnack(`El valor ${clave} ya existe en el árbol.`, 'warning')
      return
    }
    if (validKeys.length >= config.n) {
      showSnack('La estructura alcanzó la cantidad máxima permitida.', 'error')
      return
    }
    
    // We add to slots simply by replacing a null
    const newSlots = [...slots]
    const idx = newSlots.indexOf(null)
    if (idx !== -1) {
      newSlots[idx] = clave
    } else {
      newSlots.push(clave)
    }
    setSlots(newSlots)
    setPasoActual(undefined)
  }

  const handleLlenarAleatorio = () => {
    if (!config) return
    const libres = config.n - validKeys.length
    if (libres === 0) {
      showSnack('La estructura está llena.', 'warning')
      return
    }
    const maxVal = Math.min(255, Math.pow(10, config.longitud) - 1)
    
    // Custom generator to ensure we stay within 0-255
    const nuevos: number[] = []
    let attempts = 0
    while (nuevos.length < libres && attempts < 1000) {
      attempts++
      const val = Math.floor(Math.random() * (maxVal + 1))
      if (!validKeys.includes(val) && !nuevos.includes(val)) {
        nuevos.push(val)
      }
    }
    
    let newSlots = [...slots]
    let idxNuevo = 0
    for (let i = 0; i < newSlots.length; i++) {
      if (newSlots[i] === null && idxNuevo < nuevos.length) {
        newSlots[i] = nuevos[idxNuevo++]
      }
    }
    setSlots(newSlots)
    setPasoActual(undefined)
    showSnack(`Se insertaron ${nuevos.length} valores aleatorios.`, 'success')
  }

  const handleEliminarArray = (clave: number) => {
    const newSlots = slots.map(v => v === clave ? null : v)
    setSlots(newSlots)
    setPasoActual(undefined)
  }

  const handleLimpiarTodo = () => {
    if (!config) return
    setSlots(Array(config.n).fill(null))
    setPasoActual(undefined)
    showSnack('Se ha limpiado el árbol.', 'success')
  }

  const guardar = () => {
    if (!config) return
    localStorage.setItem(`novastudent_${tipo}`, JSON.stringify({ config, slots }))
    showSnack('Estado guardado.', 'success')
  }

  const recuperar = () => {
    const raw = localStorage.getItem(`novastudent_${tipo}`)
    if (!raw) { showSnack('No hay estado guardado.', 'warning'); return }
    const { config: cfg, slots: sl } = JSON.parse(raw)
    setConfig(cfg)
    setSlots(sl)
    setEtapa('estructura')
    setPasoActual(undefined)
    showSnack('Estado recuperado.', 'success')
  }

  if (etapa === 'config') {
    return (
      <>
        <Box sx={{ borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', px: 2, py: 1 }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <IconButton onClick={onVolver} size="small" color="primary"><ArrowBackIcon /></IconButton>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>Búsquedas / {title}</Typography>
          </Stack>
        </Box>
        <ConfigForm tipo={tipo} onConfirmar={handleConfig} onAyuda={() => setHelpOpen(true)} />
        <HelpDialog open={helpOpen} onClose={() => setHelpOpen(false)} tipoInicial={tipo} />
      </>
    )
  }

  const slotsLibres = config ? config.n - validKeys.length : 0

  return (
    <>
      <Box sx={{ borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', px: 3, py: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <IconButton onClick={() => { setEtapa('config'); setConfig(null); setSlots([]) }} size="small" color="primary"><ArrowBackIcon /></IconButton>
          <Typography variant="body2" color="text.secondary">Búsquedas / {title} / Interacción</Typography>
        </Stack>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <Tooltip title="Ayuda contextual"><IconButton size="small" onClick={() => setHelpOpen(true)}><HelpOutlinedIcon sx={{ fontSize: 20 }} /></IconButton></Tooltip>
          <Tooltip title="Guardar estado"><IconButton size="small" onClick={guardar}><SaveIcon sx={{ fontSize: 20 }} /></IconButton></Tooltip>
          <Tooltip title="Recuperar estado guardado"><IconButton size="small" onClick={recuperar}><RestoreIcon sx={{ fontSize: 20 }} /></IconButton></Tooltip>
        </Stack>
      </Box>

      <Container maxWidth="xl" sx={{ py: 3, pb: 6 }}>
        <Stack direction="row" spacing={1} sx={{ mb: 2, flexWrap: 'wrap' }}>
          <Typography variant="caption" sx={{ bgcolor: 'action.selected', px: 1.5, py: 0.5, borderRadius: 99, fontFamily: 'monospace' }}>n = {config?.n}</Typography>
          <Typography variant="caption" sx={{ bgcolor: 'rgba(0,194,168,0.15)', color: 'secondary.main', px: 1.5, py: 0.5, borderRadius: 99, fontWeight: 700 }}>
            {validKeys.length} / {config?.n} nodos
          </Typography>
        </Stack>

        <Grid container spacing={3}>
          <Grid size={{ xs: 12, lg: 4 }}>
            <Stack spacing={3}>
              <Card>
                <CardContent>
                  <Typography variant="h6" sx={{ color: 'primary.main', mb: 1, fontWeight: 700 }}>Insertar Datos</Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>{subtitle}</Typography>
                  <InsertForm longitud={config?.longitud || 3} slotsLibres={slotsLibres} onInsertar={handleInsertar} onLlenarAleatorio={handleLlenarAleatorio} />
                </CardContent>
              </Card>

              <Card>
                <CardContent>
                  <Typography variant="h6" color="primary.main" sx={{ mb: 2 }}>Operaciones</Typography>
                  <OperationsPanel
                    tipo={tipo}
                    config={config!}
                    slots={slots}
                    onEliminarArray={handleEliminarArray}
                    onLimpiarTodo={handleLimpiarTodo}
                    onPasoChange={(p) => setPasoActual(p as PasoArbol | undefined)}
                  />
                </CardContent>
              </Card>
            </Stack>
          </Grid>

          <Grid size={{ xs: 12, lg: 8 }}>
            <Card>
              <Box sx={{ height: 600, bgcolor: '#F8FAFC', borderRadius: 1 }}>
                {nodes.length > 0 ? (
                  <ReactFlow nodes={nodes} edges={edges} onNodesChange={onNodesChange} onEdgesChange={onEdgesChange} nodeTypes={nodeTypes} fitView fitViewOptions={{ padding: 0.2 }} proOptions={{ hideAttribution: true }}>
                    <Background variant={BackgroundVariant.Dots} gap={20} size={1} />
                    <Controls showInteractive={false} />
                  </ReactFlow>
                ) : (
                  <Box sx={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Alert severity="info">Ingresa al menos un valor para visualizar el árbol.</Alert>
                  </Box>
                )}
              </Box>
            </Card>
          </Grid>
        </Grid>
      </Container>

      <HelpDialog open={helpOpen} onClose={() => setHelpOpen(false)} tipoInicial={tipo} />
      <Snackbar open={snackbar.open} autoHideDuration={4000} onClose={closeSnack} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert severity={snackbar.sev} onClose={closeSnack} variant="filled">{snackbar.msg}</Alert>
      </Snackbar>
    </>
  )
}
