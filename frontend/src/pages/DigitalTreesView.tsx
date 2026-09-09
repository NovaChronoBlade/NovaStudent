import React, { useState, useMemo, useEffect, useCallback } from 'react'
import {
  Box, Card, CardContent, Container, Grid, IconButton, Stack, Typography,
  Alert, Tooltip, Snackbar, type AlertColor, TextField, Button
} from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import HelpOutlinedIcon from '@mui/icons-material/HelpOutlined'
import SaveIcon from '@mui/icons-material/Save'
import RestoreIcon from '@mui/icons-material/Restore'
import AddIcon from '@mui/icons-material/Add'

import { buildDigitalTree, buildRadixTree, type DigitalNode, type RadixNode } from '../algorithms/digitalTrees'
import { ReactFlow, Background, BackgroundVariant, Controls, useNodesState, useEdgesState, type Node, type Edge, MarkerType, Handle, Position } from '@xyflow/react'
// import dagre from '@dagrejs/dagre'
import '@xyflow/react/dist/style.css'

import { OperationsPanel } from '../components/busqueda/OperationsPanel'
import { HelpDialog } from '../components/busqueda/HelpDialog'
import type { PasoArbol, ConfigEstructura } from '../algorithms/types'

interface DigitalTreesViewProps {
  tipo: 'arbol_digital' | 'arbol_residuo'
  onVolver: () => void
}

const NODE_W = 75
const NODE_H = 75

// Layout for binary digital tree
function buildDigitalLayout(allNodes: DigitalNode[], rootId: string | null, activeNodeId?: string | null, fase?: string): { nodes: Node[]; edges: Edge[] } {
  if (!rootId || allNodes.length === 0) return { nodes: [], edges: [] }

  const flowNodes: Node[] = []
  const flowEdges: Edge[] = []
  const nodesMap = new Map<string, DigitalNode>()
  allNodes.forEach(n => nodesMap.set(n.id, n))

  const xPositions = new Map<string, number>()
  const yPositions = new Map<string, number>()
  let currentX = 0
  const X_SPACING = 100
  const Y_SPACING = 120

  function traverseInorder(nodeId: string | null, depth: number) {
    if (!nodeId) return
    const node = nodesMap.get(nodeId)!
    traverseInorder(node.left, depth + 1)
    
    xPositions.set(nodeId, currentX)
    yPositions.set(nodeId, depth * Y_SPACING)
    currentX += X_SPACING
    
    traverseInorder(node.right, depth + 1)
  }

  traverseInorder(rootId, 0)

  allNodes.forEach((n) => {
    const isActive = n.id === activeNodeId
    const isMatch = isActive && fase === 'coincidencia'
    const isEliminado = isActive && fase === 'eliminado'
    
    const x = xPositions.get(n.id)!
    const y = yPositions.get(n.id)!

    flowNodes.push({
      id: n.id,
      position: { x, y },
      data: { label: n.key.toString(), binaryStr: n.binaryStr, isRoot: n.id === rootId, isActive, isMatch, isEliminado, type: 'digital' },
      type: 'customNode',
    })

    if (n.left) {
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

  return { nodes: flowNodes, edges: flowEdges }
}

// Layout for radix tree
function buildRadixLayout(allNodes: RadixNode[], rootId: string | null, activeNodeId?: string | null, fase?: string): { nodes: Node[]; edges: Edge[] } {
  if (!rootId || allNodes.length === 0) return { nodes: [], edges: [] }

  const flowNodes: Node[] = []
  const flowEdges: Edge[] = []
  const nodesMap = new Map<string, RadixNode>()
  allNodes.forEach(n => nodesMap.set(n.id, n))

  const xPositions = new Map<string, number>()
  const yPositions = new Map<string, number>()
  const X_SPACING = 90
  const Y_SPACING = 120

  const widths = new Map<string, number>()
  function getWidth(id: string | null): number {
    if (!id) return 1 // 1 slot for missing child to keep symmetry
    const node = nodesMap.get(id)!
    let w = 0
    let hasRealChild = false
    node.children.forEach(c => {
      if (c) hasRealChild = true
      w += getWidth(c)
    })
    if (!hasRealChild) w = 4 // If leaf, treat as 4 slots to balance future branches
    widths.set(id, w)
    return w
  }

  getWidth(rootId)

  function assignPos(id: string | null, startX: number, depth: number) {
    if (!id) return
    const node = nodesMap.get(id)!
    yPositions.set(id, depth * Y_SPACING)

    let currentX = startX
    const centers: number[] = []
    node.children.forEach(c => {
      const w = c ? widths.get(c)! : 1
      if (c) {
        assignPos(c, currentX, depth + 1)
        centers.push(xPositions.get(c)!)
      } else {
        centers.push(currentX + (w * X_SPACING) / 2)
      }
      currentX += w * X_SPACING
    })

    // Parent is centered over its 4 logical quadrant slots
    xPositions.set(id, (centers[0] + centers[3]) / 2)
  }

  assignPos(rootId, 0, 0)

  const colors = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444']
  const labels = ['00', '01', '10', '11']

  allNodes.forEach((n) => {
    const isActive = n.id === activeNodeId
    const isMatch = isActive && fase === 'coincidencia'
    const isEliminado = isActive && fase === 'eliminado'

    const x = xPositions.get(n.id)!
    const y = yPositions.get(n.id)!

    flowNodes.push({
      id: n.id,
      position: { x, y },
      data: { label: n.key.toString(), binaryStr: n.binaryStr, isRoot: n.id === rootId, isActive, isMatch, isEliminado, type: 'radix' },
      type: 'customNode',
    })

    n.children.forEach((childId, idx) => {
      if (childId) {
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

  return { nodes: flowNodes, edges: flowEdges }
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
      <div style={{ fontSize: 16, fontWeight: 900, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '80%' }} title={data.label}>{data.label}</div>
      <div style={{ fontSize: 8, fontFamily: 'monospace', opacity: 0.8, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '80%' }} title={data.binaryStr}>{data.binaryStr}</div>
      <Handle type="source" position={Position.Bottom} style={{ visibility: 'hidden' }} />
    </div>
  )
}
const nodeTypes = { customNode: CustomNodeComponent }

export const DigitalTreesView: React.FC<DigitalTreesViewProps> = ({ tipo, onVolver }) => {
  const isDigital = tipo === 'arbol_digital'
  const title = isDigital ? 'Árbol Digital de Búsqueda' : 'Árbol de Residuo Múltiple (Radix 4)'
  const subtitle = isDigital ? 'Ramificación bit a bit (0/1) con ASCII' : 'Ramificación por pares de bits (00/01/10/11) con ASCII'

  const [keys, setKeys] = useState<string[]>([])
  const [inputValue, setInputValue] = useState('')
  
  const [helpOpen, setHelpOpen] = useState(false)
  const [snackbar, setSnackbar] = useState<{ open: boolean; msg: string; sev: AlertColor }>({ open: false, msg: '', sev: 'info' })
  const [pasoActual, setPasoActual] = useState<PasoArbol | undefined>()

  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([])
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([])

  const closeSnack = () => setSnackbar(s => ({ ...s, open: false }))
  const showSnack = (msg: string, sev: AlertColor = 'error') => setSnackbar({ open: true, msg, sev })

  const treeResult = useMemo(() => {
    return isDigital ? buildDigitalTree(keys) : buildRadixTree(keys)
  }, [isDigital, keys])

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

  const handleInsertar = (e?: React.FormEvent) => {
    e?.preventDefault()
    const clave = inputValue.trim()
    if (!clave) return
    if (keys.includes(clave)) {
      showSnack(`El valor "${clave}" ya existe en el árbol.`, 'warning')
      return
    }
    
    setKeys([...keys, clave])
    setInputValue('')
    setPasoActual(undefined)
  }

  const handleEliminarArray = (clave: string | number) => {
    const c = String(clave)
    setKeys(keys.filter(v => v !== c))
    setPasoActual(undefined)
  }

  const handleLimpiarTodo = () => {
    setKeys([])
    setPasoActual(undefined)
    showSnack('Se ha limpiado el árbol.', 'success')
  }

  const guardar = () => {
    localStorage.setItem(`novastudent_${tipo}`, JSON.stringify({ keys }))
    showSnack('Estado guardado.', 'success')
  }

  const recuperar = () => {
    const raw = localStorage.getItem(`novastudent_${tipo}`)
    if (!raw) { showSnack('No hay estado guardado.', 'warning'); return }
    const { keys: sl } = JSON.parse(raw)
    setKeys(sl || [])
    setPasoActual(undefined)
    showSnack('Estado recuperado.', 'success')
  }

  // Dummy config for OperationsPanel to avoid errors since it expects one.
  const dummyConfig: ConfigEstructura = { n: keys.length, longitud: 0 }

  return (
    <>
      <Box sx={{ borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', px: 3, py: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <IconButton onClick={onVolver} size="small" color="primary"><ArrowBackIcon /></IconButton>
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
          <Typography variant="caption" sx={{ bgcolor: 'rgba(0,194,168,0.15)', color: 'secondary.main', px: 1.5, py: 0.5, borderRadius: 99, fontWeight: 700 }}>
            {keys.length} nodos insertados
          </Typography>
        </Stack>

        <Grid container spacing={3}>
          <Grid size={{ xs: 12, lg: 4 }}>
            <Stack spacing={3}>
              <Card>
                <CardContent>
                  <Typography variant="h6" sx={{ color: 'primary.main', mb: 1, fontWeight: 700 }}>Insertar Datos (ASCII)</Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>{subtitle}</Typography>
                  <Box component="form" onSubmit={handleInsertar} sx={{ display: 'flex', gap: 1 }}>
                    <TextField
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                      label="Clave (letras, números, etc.)"
                      size="small"
                      fullWidth
                      helperText="Admite caracteres ASCII"
                    />
                    <Button
                      type="submit"
                      variant="contained"
                      color="primary"
                      startIcon={<AddIcon />}
                      sx={{ textTransform: 'none', fontWeight: 600, height: 40 }}
                      disabled={!inputValue.trim()}
                    >
                      Insertar
                    </Button>
                  </Box>
                </CardContent>
              </Card>

              <Card>
                <CardContent>
                  <Typography variant="h6" color="primary.main" sx={{ mb: 2 }}>Operaciones</Typography>
                  <OperationsPanel
                    tipo={tipo}
                    config={dummyConfig}
                    slots={keys as any}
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

