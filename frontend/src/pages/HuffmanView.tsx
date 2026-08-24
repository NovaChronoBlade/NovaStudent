import React, { useState, useMemo, useEffect } from 'react'
import {
  Box,
  Card,
  CardContent,
  Container,
  IconButton,
  Stack,
  TextField,
  Typography,
  Button,
} from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import {
  ReactFlow,
  Background,
  Controls,
  useNodesState,
  useEdgesState,
  type Node,
  type Edge,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import dagre from '@dagrejs/dagre'
import { buildHuffmanSteps, PSEUDO_HUFFMAN } from '../algorithms/huffman'
import { CodePanel } from '../components/shared/CodePanel'
import { SimulationControls } from '../components/shared/SimulationControls'

interface HuffmanViewProps {
  onVolver: () => void
}

const NAVY = '#1E2761'
const TEAL = '#00C2A8'
const ICE = '#CADCFC'
const MUTED = '#9AA3B2'
const AMBER = '#F5A623'

function estiloNodo(activo: boolean, isLeaf: boolean): React.CSSProperties {
  return {
    width: 60,
    height: 60,
    borderRadius: isLeaf ? '8px' : '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: 700,
    color: activo ? '#fff' : (isLeaf ? '#fff' : NAVY),
    background: activo ? AMBER : (isLeaf ? TEAL : ICE),
    border: '2px solid',
    borderColor: activo ? AMBER : NAVY,
    boxShadow: '0 3px 8px rgba(26,26,46,0.15)',
    transition: 'all 0.3s ease',
  }
}

// Custom Node to show Char and Freq
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const CustomHuffmanNode = ({ data }: any) => {
  return (
    <div style={{ textAlign: 'center', lineHeight: 1.2 }}>
      {data.char && <div style={{ fontSize: '18px', fontWeight: 900 }}>{data.char}</div>}
      <div style={{ fontSize: '12px' }}>freq: {data.freq}</div>
    </div>
  )
}

const nodeTypes = { custom: CustomHuffmanNode }

export const HuffmanView: React.FC<HuffmanViewProps> = ({ onVolver }) => {
  const [textInput, setTextInput] = useState('NOVASTUDENT')
  const [simText, setSimText] = useState('')

  const pasos = useMemo(() => buildHuffmanSteps(simText), [simText])
  
  const [indice, setIndice] = useState(0)
  const [reproduciendo, setReproduciendo] = useState(false)
  const [velocidad, setVelocidad] = useState(1200)

  const pasoActual = pasos[indice]

  const [nodos, setNodos, onNodesChange] = useNodesState<Node>([])
  const [aristas, setAristas, onEdgesChange] = useEdgesState<Edge>([])

  const handleStart = () => {
    if (textInput.trim() === '') return
    setSimText(textInput)
    setIndice(0)
    setReproduciendo(true)
  }

  // Effect for Dagre Layout
  useEffect(() => {
    if (!pasoActual) {
      setNodos([])
      setAristas([])
      return
    }

    const g = new dagre.graphlib.Graph()
    g.setGraph({ rankdir: 'TB', nodesep: 50, ranksep: 60 })
    g.setDefaultEdgeLabel(() => ({}))

    const nodesToAdd: Node[] = []
    const edgesToAdd: Edge[] = []

    pasoActual.allNodes.forEach(nodeData => {
      const isEvaluado = pasoActual.evaluados.includes(nodeData.id)
      const isLeaf = nodeData.char !== null
      
      nodesToAdd.push({
        id: nodeData.id,
        type: 'custom',
        data: { char: nodeData.char, freq: nodeData.freq },
        position: { x: 0, y: 0 },
        style: estiloNodo(isEvaluado, isLeaf),
      })

      if (nodeData.left) {
        edgesToAdd.push({
          id: `${nodeData.id}-${nodeData.left}`,
          source: nodeData.id,
          target: nodeData.left,
          label: '0',
          style: { stroke: NAVY, strokeWidth: 2 },
          animated: true,
        })
      }
      if (nodeData.right) {
        edgesToAdd.push({
          id: `${nodeData.id}-${nodeData.right}`,
          source: nodeData.id,
          target: nodeData.right,
          label: '1',
          style: { stroke: NAVY, strokeWidth: 2 },
          animated: true,
        })
      }
    })

    nodesToAdd.forEach(n => g.setNode(n.id, { width: 60, height: 60 }))
    edgesToAdd.forEach(e => g.setEdge(e.source, e.target))
    
    dagre.layout(g)

    const positionedNodes = nodesToAdd.map(n => {
      const { x, y } = g.node(n.id)
      return { ...n, position: { x: x - 30, y: y - 30 } }
    })

    setNodos(positionedNodes)
    setAristas(edgesToAdd)
  }, [pasoActual, setNodos, setAristas])

  useEffect(() => {
    if (reproduciendo && pasos.length > 0) {
      const timer = setInterval(() => {
        setIndice((i) => {
          if (i >= pasos.length - 1) {
            setReproduciendo(false)
            return i
          }
          return i + 1
        })
      }, velocidad)
      return () => clearInterval(timer)
    }
  }, [reproduciendo, velocidad, pasos.length])

  return (
    <>
      <Box sx={{ borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', px: 2, py: 1 }}>
        <Stack sx={{ flexDirection: 'row', alignItems: 'center', gap: 1 }}>
          <IconButton onClick={onVolver} size="small" color="primary"><ArrowBackIcon /></IconButton>
          <Typography variant="body2" color="text.secondary">
            Búsquedas por Residuos / Árboles Huffman
          </Typography>
        </Stack>
      </Box>

      <Container maxWidth="lg" sx={{ py: 3, pb: 15 }}>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 360px' }, gap: 3 }}>
          {/* Main Visualizer */}
          <Box>
            <Card sx={{ mb: 3 }}>
              <CardContent>
                <Typography variant="h6" color="primary.main" sx={{ mb: 2 }}>
                  Configuración
                </Typography>
                <Stack direction="row" spacing={2} alignItems="center">
                  <TextField 
                    label="Texto para procesar" 
                    value={textInput} 
                    onChange={e => setTextInput(e.target.value.toUpperCase())} 
                    fullWidth 
                    size="small"
                  />
                  <Button variant="contained" color="secondary" onClick={handleStart} sx={{ color: 'white', fontWeight: 'bold' }}>
                    Construir
                  </Button>
                </Stack>
              </CardContent>
            </Card>

            <Card>
              <CardContent>
                <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
                  <Typography variant="h6" color="primary.main">
                    Visualización del Árbol
                  </Typography>
                </Stack>
                
                <Box sx={{ height: 400, bgcolor: '#F4F7FC', borderRadius: 2, overflow: 'hidden' }}>
                  <ReactFlow
                    nodes={nodos}
                    edges={aristas}
                    onNodesChange={onNodesChange}
                    onEdgesChange={onEdgesChange}
                    nodeTypes={nodeTypes}
                    fitView
                    proOptions={{ hideAttribution: true }}
                  >
                    <Background color={MUTED} gap={20} />
                    <Controls showInteractive={false} />
                  </ReactFlow>
                </Box>
                {pasoActual && (
                  <Box sx={{ mt: 2, p: 2, bgcolor: 'rgba(0,194,168,0.1)', borderLeft: '4px solid', borderColor: 'secondary.main' }}>
                    <Typography variant="body1" fontWeight={500}>
                      {pasoActual.mensaje}
                    </Typography>
                  </Box>
                )}
              </CardContent>
            </Card>
          </Box>

          {/* Sidebar */}
          <Box>
            <Card sx={{ position: 'sticky', top: 16 }}>
              <CardContent>
                <CodePanel
                  titulo="Algoritmo Huffman"
                  lineas={PSEUDO_HUFFMAN}
                  lineaActiva={pasoActual?.lineaPseudocodigo}
                />
              </CardContent>
            </Card>
          </Box>
        </Box>
      </Container>

      {pasos.length > 0 && (
        <SimulationControls
          indice={indice}
          maxPasos={pasos.length}
          reproduciendo={reproduciendo}
          velocidad={velocidad}
          onSetIndice={setIndice}
          onSetReproduciendo={setReproduciendo}
          onSetVelocidad={setVelocidad}
        />
      )}
    </>
  )
}

