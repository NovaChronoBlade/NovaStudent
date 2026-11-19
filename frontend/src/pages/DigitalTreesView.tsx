import React, { useState, useMemo, useEffect, useRef } from 'react'
import {
  Box, Card, CardContent, Container, Grid, IconButton, Stack, Typography,
  Alert, Tooltip, Snackbar, type AlertColor, TextField, Button
} from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import HelpOutlinedIcon from '@mui/icons-material/HelpOutlined'
import AddIcon from '@mui/icons-material/Add'
import { useTheme, type Theme } from '@mui/material/styles'
import cytoscape, { type Core, type ElementDefinition } from 'cytoscape'

import { buildDigitalTree, buildRadixTree, type DigitalNode, type RadixNode } from '../algorithms/digitalTrees'
import { OperationsPanel } from '../components/busqueda/OperationsPanel'
import { HelpDialog } from '../components/busqueda/HelpDialog'
import { GuardarCargarButtons } from '../components/shared/GuardarCargarButtons'
import type { PasoArbol, ConfigEstructura } from '../algorithms/types'
import type { ArchivoBusqueda } from '../algorithms/persistencia'

interface DigitalTreesViewProps {
  tipo: 'arbol_digital' | 'arbol_residuo'
  onVolver: () => void
}

const NODE_SIZE = 70

// Paleta de ramas por bit / cuadrante
const EDGE_DIGITAL = ['#3B82F6', '#EC4899'] // 0, 1
const EDGE_RADIX = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444'] // 00,01,10,11
const RADIX_LABELS = ['00', '01', '10', '11']

interface TreeElements {
  elements: ElementDefinition[]
}

// ── Layout del árbol digital binario (DFS in-order → izq=0, der=1) ───────────
function buildDigitalElements(
  allNodes: DigitalNode[],
  rootId: string | null,
  activeNodeId?: string | null,
  fase?: string,
): TreeElements {
  if (!rootId || allNodes.length === 0) return { elements: [] }

  const nodesMap = new Map<string, DigitalNode>()
  allNodes.forEach((n) => nodesMap.set(n.id, n))

  const xPos = new Map<string, number>()
  const yPos = new Map<string, number>()
  let currentX = 0
  const X_SPACING = 110
  const Y_SPACING = 130

  function inorder(nodeId: string | null, depth: number) {
    if (!nodeId) return
    const node = nodesMap.get(nodeId)!
    inorder(node.left, depth + 1)
    xPos.set(nodeId, currentX)
    yPos.set(nodeId, depth * Y_SPACING)
    currentX += X_SPACING
    inorder(node.right, depth + 1)
  }
  inorder(rootId, 0)

  const elements: ElementDefinition[] = []

  allNodes.forEach((n) => {
    const classes = nodeClasses(n.id === rootId, n.id === activeNodeId, fase)
    elements.push({
      group: 'nodes',
      data: { id: n.id, label: `${n.key}`, bin: n.binaryStr },
      position: { x: xPos.get(n.id)!, y: yPos.get(n.id)! },
      classes,
    })
    if (n.left) elements.push(edge(n.id, n.left, '0', EDGE_DIGITAL[0]))
    if (n.right) elements.push(edge(n.id, n.right, '1', EDGE_DIGITAL[1]))
  })

  return { elements }
}

// ── Layout del árbol radix-4 (cada nodo con hasta 4 hijos) ───────────────────
function buildRadixElements(
  allNodes: RadixNode[],
  rootId: string | null,
  activeNodeId?: string | null,
  fase?: string,
): TreeElements {
  if (!rootId || allNodes.length === 0) return { elements: [] }

  const nodesMap = new Map<string, RadixNode>()
  allNodes.forEach((n) => nodesMap.set(n.id, n))

  const xPos = new Map<string, number>()
  const yPos = new Map<string, number>()
  const X_SPACING = 95
  const Y_SPACING = 130

  const widths = new Map<string, number>()
  function getWidth(id: string | null): number {
    if (!id) return 1
    const node = nodesMap.get(id)!
    let w = 0
    let hasRealChild = false
    node.children.forEach((c) => {
      if (c) hasRealChild = true
      w += getWidth(c)
    })
    if (!hasRealChild) w = 4
    widths.set(id, w)
    return w
  }
  getWidth(rootId)

  function assignPos(id: string | null, startX: number, depth: number) {
    if (!id) return
    const node = nodesMap.get(id)!
    yPos.set(id, depth * Y_SPACING)
    let cx = startX
    const centers: number[] = []
    node.children.forEach((c) => {
      const w = c ? widths.get(c)! : 1
      if (c) {
        assignPos(c, cx, depth + 1)
        centers.push(xPos.get(c)!)
      } else {
        centers.push(cx + (w * X_SPACING) / 2)
      }
      cx += w * X_SPACING
    })
    xPos.set(id, (centers[0] + centers[3]) / 2)
  }
  assignPos(rootId, 0, 0)

  const elements: ElementDefinition[] = []
  allNodes.forEach((n) => {
    const classes = nodeClasses(n.id === rootId, n.id === activeNodeId, fase)
    elements.push({
      group: 'nodes',
      data: { id: n.id, label: `${n.key}`, bin: n.binaryStr },
      position: { x: xPos.get(n.id)!, y: yPos.get(n.id)! },
      classes,
    })
    n.children.forEach((childId, idx) => {
      if (childId) elements.push(edge(n.id, childId, RADIX_LABELS[idx], EDGE_RADIX[idx]))
    })
  })

  return { elements }
}

// Helpers de construcción de elementos
function nodeClasses(isRoot: boolean, isActive: boolean, fase?: string): string {
  const cls: string[] = []
  if (isActive && fase === 'coincidencia') cls.push('match')
  else if (isActive && fase === 'eliminado') cls.push('eliminado')
  else if (isActive) cls.push('active')
  else if (isRoot) cls.push('root')
  return cls.join(' ')
}

function edge(source: string, target: string, label: string, color: string): ElementDefinition {
  return {
    group: 'edges',
    data: { id: `e-${source}-${target}`, source, target, label, color },
  }
}

// Hoja de estilos del árbol
function treeStylesheet({ palette }: Theme): cytoscape.StylesheetJson {
  return [
    {
      selector: 'node',
      style: {
        width: NODE_SIZE,
        height: NODE_SIZE,
        shape: 'ellipse',
        'background-color': palette.background.paper,
        'border-color': palette.primary.main,
        'border-width': 4,
        label: 'data(label)',
        color: palette.text.primary,
        'font-size': 15,
        'font-weight': 900,
        'text-valign': 'center',
        'text-halign': 'center',
        'text-wrap': 'wrap',
        'text-max-width': `${NODE_SIZE - 8}px`,
      },
    },
    {
      selector: 'node.root',
      style: { 'background-color': palette.primary.main, 'border-color': '#F5A623', color: palette.primary.contrastText },
    },
    {
      selector: 'node.active',
      style: { 'background-color': '#FFFBEB', 'border-color': '#F5A623', color: '#B45309' },
    },
    {
      selector: 'node.match',
      style: { 'background-color': '#D1FAE5', 'border-color': '#10B981', color: '#065F46' },
    },
    {
      selector: 'node.eliminado',
      style: { 'background-color': '#FEE2E2', 'border-color': '#EF4444', color: '#991B1B' },
    },
    {
      selector: 'edge',
      style: {
        width: 2.4,
        'curve-style': 'straight',
        'line-color': 'data(color)',
        'target-arrow-color': 'data(color)',
        'target-arrow-shape': 'triangle',
        'arrow-scale': 1,
        label: 'data(label)',
        color: palette.text.primary,
        'font-size': 13,
        'font-weight': 800,
        'text-background-color': palette.background.paper,
        'text-background-opacity': 0.85,
        'text-background-padding': '2px',
        'text-background-shape': 'roundrectangle',
      },
    },
  ]
}

// ── Lienzo de Cytoscape para los árboles ─────────────────────────────────────
interface TreeCanvasProps {
  elements: ElementDefinition[]
}

const TreeCanvas: React.FC<TreeCanvasProps> = ({ elements }) => {
  const theme = useTheme()
  const containerRef = useRef<HTMLDivElement>(null)
  const cyRef = useRef<Core | null>(null)

  const firma = useMemo(
    () =>
      JSON.stringify(
        elements.map((e) =>
          e.group === 'nodes'
            ? ['n', e.data.id, e.position?.x, e.position?.y, e.classes]
            : ['e', e.data.id, e.data.label, e.data.color],
        ),
      ),
    [elements],
  )

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const cy = cytoscape({
      container,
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

  useEffect(() => {
    cyRef.current?.style(treeStylesheet(theme)).update()
  }, [theme])

  useEffect(() => {
    const cy = cyRef.current
    if (!cy || cy.destroyed()) return
    cy.batch(() => {
      cy.elements().remove()
      cy.add(elements)
    })
    cy.layout({ name: 'preset', padding: 24, animate: false }).run()
    cy.resize()
    cy.fit(undefined, 30)
  }, [firma, elements])

  useEffect(() => {
    const container = containerRef.current
    if (!container || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => {
      const cy = cyRef.current
      if (cy && !cy.destroyed()) {
        cy.resize()
        cy.fit(undefined, 30)
      }
    })
    ro.observe(container)
    return () => ro.disconnect()
  }, [])

  return <Box ref={containerRef} sx={{ width: '100%', height: '100%' }} />
}

export const DigitalTreesView: React.FC<DigitalTreesViewProps> = ({ tipo, onVolver }) => {
  const isDigital = tipo === 'arbol_digital'
  const title = isDigital ? 'Árbol Digital de Búsqueda' : 'Árbol de Residuo Múltiple (Radix 4)'
  const subtitle = isDigital ? 'Ramificación bit a bit (0/1) con ASCII' : 'Ramificación por pares de bits (00/01/10/11) con ASCII'

  const [keys, setKeys] = useState<string[]>([])
  const [inputValue, setInputValue] = useState('')

  const [helpOpen, setHelpOpen] = useState(false)
  const [snackbar, setSnackbar] = useState<{ open: boolean; msg: string; sev: AlertColor }>({ open: false, msg: '', sev: 'info' })
  const [pasoActual, setPasoActual] = useState<PasoArbol | undefined>()

  const closeSnack = () => setSnackbar(s => ({ ...s, open: false }))
  const showSnack = (msg: string, sev: AlertColor = 'error') => setSnackbar({ open: true, msg, sev })

  const treeResult = useMemo(() => {
    return isDigital ? buildDigitalTree(keys) : buildRadixTree(keys)
  }, [isDigital, keys])

  const elements = useMemo(() => {
    if (isDigital) {
      return buildDigitalElements(
        treeResult.allNodes as DigitalNode[],
        treeResult.rootId,
        pasoActual?.nodoActualId,
        pasoActual?.fase,
      ).elements
    }
    return buildRadixElements(
      treeResult.allNodes as RadixNode[],
      treeResult.rootId,
      pasoActual?.nodoActualId,
      pasoActual?.fase,
    ).elements
  }, [treeResult, isDigital, pasoActual])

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

  // Carga desde archivo .json (puede venir de arbol_digital o arbol_residuo).
  // Reconstruye el árbol con la misma lista de claves ASCII.
  const handleCargarArchivo = (archivo: ArchivoBusqueda) => {
    const claves = Array.from(new Set(archivo.claves.map(c => String(c)).filter(c => c.length > 0)))
    setKeys(claves)
    setPasoActual(undefined)
  }

  const mostrarMensaje = (msg: string, sev: 'success' | 'warning' | 'error') => showSnack(msg, sev)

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
          <GuardarCargarButtons
            tipo={tipo}
            claves={keys}
            guardarDeshabilitado={keys.length === 0}
            onCargar={handleCargarArchivo}
            onMensaje={mostrarMensaje}
          />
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
                    slots={keys as unknown as (number | null)[]}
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
              <Box sx={{ height: 600, bgcolor: 'background.default', borderRadius: 1, overflow: 'hidden' }}>
                {elements.length > 0 ? (
                  <TreeCanvas elements={elements} />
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
