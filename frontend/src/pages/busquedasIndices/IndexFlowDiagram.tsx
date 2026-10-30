import React, { useMemo } from 'react'
import {
  ReactFlow,
  Background,
  Controls,
  BackgroundVariant,
  MarkerType,
  Handle,
  Position,
  type Node,
  type Edge,
  type NodeProps,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { Box, Chip, Paper, Typography } from '@mui/material'
import type { UnNivelCalculo, MultinivelCalculo, RutaBusquedaRegistro } from './types'

// Nodo Personalizado para Bloque de Índice
function BloqueIndiceNode({ data }: NodeProps) {
  const d = data as {
    titulo: string
    subtitulo: string
    numero: number
    esRaiz?: boolean
    esRuta?: boolean
    registros: string[]
  }

  return (
    <Paper
      elevation={d.esRuta ? 4 : 1}
      sx={{
        width: 190,
        borderRadius: 2,
        overflow: 'hidden',
        border: '2px solid',
        borderColor: d.esRuta ? 'secondary.main' : d.esRaiz ? 'primary.main' : '#94A3B8',
        bgcolor: 'background.paper',
        boxShadow: d.esRuta ? '0 0 12px rgba(0, 194, 168, 0.4)' : undefined,
      }}
    >
      <Handle type="target" position={Position.Left} style={{ background: '#00C2A8' }} />

      <Box
        sx={{
          bgcolor: d.esRuta ? 'secondary.main' : d.esRaiz ? 'primary.main' : '#475569',
          color: '#ffffff',
          px: 1.5,
          py: 0.6,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <Typography variant="caption" sx={{ fontWeight: 800 }}>
          {d.titulo}
        </Typography>
        <Chip
          size="small"
          label={`B${d.numero}`}
          sx={{
            height: 18,
            fontSize: '9.5px',
            bgcolor: 'rgba(255,255,255,0.2)',
            color: '#fff',
            fontWeight: 700,
          }}
        />
      </Box>

      <Box sx={{ p: 1 }}>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5, fontSize: '10px' }}>
          {d.subtitulo}
        </Typography>
        {d.registros.map((reg, idx) => (
          <Box
            key={idx}
            sx={{
              fontSize: '11px',
              fontFamily: 'var(--font-mono)',
              py: 0.2,
              px: 0.5,
              borderRadius: 0.5,
              bgcolor: 'action.hover',
              my: 0.3,
            }}
          >
            {reg}
          </Box>
        ))}
      </Box>

      <Handle type="source" position={Position.Right} style={{ background: '#00C2A8' }} />
    </Paper>
  )
}

// Nodo Personalizado para Bloque de Datos
function BloqueDatoNode({ data }: NodeProps) {
  const d = data as {
    numero: number
    esRuta?: boolean
    registros: string[]
  }

  return (
    <Paper
      elevation={d.esRuta ? 4 : 1}
      sx={{
        width: 190,
        borderRadius: 2,
        overflow: 'hidden',
        border: '2px solid',
        borderColor: d.esRuta ? 'secondary.main' : '#00C2A8',
        bgcolor: 'background.paper',
        boxShadow: d.esRuta ? '0 0 12px rgba(0, 194, 168, 0.4)' : undefined,
      }}
    >
      <Handle type="target" position={Position.Left} style={{ background: '#00C2A8' }} />

      <Box
        sx={{
          bgcolor: d.esRuta ? 'secondary.main' : '#00C2A8',
          color: '#ffffff',
          px: 1.5,
          py: 0.6,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <Typography variant="caption" sx={{ fontWeight: 800 }}>
          Bloque Datos
        </Typography>
        <Chip
          size="small"
          label={`B${d.numero}`}
          sx={{
            height: 18,
            fontSize: '9.5px',
            bgcolor: 'rgba(255,255,255,0.25)',
            color: '#fff',
            fontWeight: 700,
          }}
        />
      </Box>

      <Box sx={{ p: 1 }}>
        {d.registros.map((reg, idx) => (
          <Box
            key={idx}
            sx={{
              fontSize: '11px',
              fontFamily: 'var(--font-mono)',
              py: 0.2,
              px: 0.5,
              borderRadius: 0.5,
              bgcolor: 'action.hover',
              my: 0.3,
            }}
          >
            {reg}
          </Box>
        ))}
      </Box>
    </Paper>
  )
}

const nodeTypes = {
  bloqueIndice: BloqueIndiceNode,
  bloqueDato: BloqueDatoNode,
}

interface IndexFlowDiagramProps {
  calculo: UnNivelCalculo | MultinivelCalculo
  tipoVista: 'un-nivel' | 'multinivel'
  ruta?: RutaBusquedaRegistro | null
}

export const IndexFlowDiagram: React.FC<IndexFlowDiagramProps> = ({
  calculo,
  tipoVista,
  ruta,
}) => {
  const esUnNivel = tipoVista === 'un-nivel'
  const unNivel = calculo as UnNivelCalculo
  const multi = calculo as MultinivelCalculo

  const { nodes, edges } = useMemo(() => {
    const rawNodes: Node[] = []
    const rawEdges: Edge[] = []

    const xGap = 280
    const yGap = 160

    if (esUnNivel) {
      // Nodos Índice
      const numBloquesIndice = Math.min(3, unNivel.bi)
      for (let i = 1; i <= numBloquesIndice; i++) {
        const esRuta = ruta && ruta.pasos[0]?.bloque === i
        const inicio = (i - 1) * unNivel.bfri + 1
        const fin = Math.min(i * unNivel.bfri, unNivel.ri)
        const regs = [`Entrada ${inicio} → Ptr`, `...`, `Entrada ${fin} → Ptr`]

        rawNodes.push({
          id: `idx-${i}`,
          type: 'bloqueIndice',
          position: { x: 40, y: 40 + (i - 1) * yGap },
          data: {
            titulo: 'Índice de 1 Nivel',
            subtitulo: `${unNivel.tipo === 'primario' ? 'No Denso' : 'Denso'}`,
            numero: i,
            esRaiz: true,
            esRuta,
            registros: regs,
          },
        })
      }

      // Nodos Datos
      const numBloquesDatos = Math.min(3, unNivel.b)
      for (let i = 1; i <= numBloquesDatos; i++) {
        const esRuta = ruta && ruta.bloqueDato === i
        const inicio = (i - 1) * unNivel.bfr + 1
        const fin = Math.min(i * unNivel.bfr, unNivel.r)
        const regs = [`Reg. ${inicio}`, `...`, `Reg. ${fin}`]

        rawNodes.push({
          id: `dat-${i}`,
          type: 'bloqueDato',
          position: { x: 40 + xGap, y: 40 + (i - 1) * yGap },
          data: {
            numero: i,
            esRuta,
            registros: regs,
          },
        })
      }

      // Conexiones de ejemplo / ruta
      for (let i = 1; i <= Math.min(numBloquesIndice, numBloquesDatos); i++) {
        const esRutaEdge = Boolean(ruta && ruta.pasos[0]?.bloque === i && ruta.bloqueDato === i)
        rawEdges.push({
          id: `e-idx-${i}-dat-${i}`,
          source: `idx-${i}`,
          target: `dat-${i}`,
          animated: esRutaEdge,
          style: {
            stroke: esRutaEdge ? '#00C2A8' : '#94A3B8',
            strokeWidth: esRutaEdge ? 3 : 1.5,
          },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: esRutaEdge ? '#00C2A8' : '#94A3B8',
          },
        })
      }
    } else {
      // Multinivel
      const nivelesVisuales = [...multi.niveles].reverse()

      nivelesVisuales.forEach((niv, colIdx) => {
        const numNivel = multi.t - colIdx
        const esRaiz = numNivel === multi.t
        const bloquesVisibles = Math.min(esRaiz ? 1 : 2, niv.bloques)

        for (let b = 1; b <= bloquesVisibles; b++) {
          const pasoRuta = ruta?.pasos.find((p) => p.nivel.includes(`Nivel ${numNivel}`))
          const esRuta = pasoRuta ? pasoRuta.bloque === b : false

          rawNodes.push({
            id: `lvl-${numNivel}-${b}`,
            type: 'bloqueIndice',
            position: { x: 40 + colIdx * xGap, y: 40 + (b - 1) * yGap },
            data: {
              titulo: esRaiz ? `Nivel ${numNivel} (Raíz)` : `Nivel ${numNivel}`,
              subtitulo: `fo = ${multi.fo}`,
              numero: b,
              esRaiz,
              esRuta,
              registros: [`Ptr 1 → B1`, `Ptr 2 → B2`],
            },
          })
        }
      })

      // Columna de Datos
      const datosColIdx = nivelesVisuales.length
      const bloquesDatosVisibles = Math.min(2, multi.b)
      for (let b = 1; b <= bloquesDatosVisibles; b++) {
        const esRuta = ruta && ruta.bloqueDato === b
        rawNodes.push({
          id: `dat-${b}`,
          type: 'bloqueDato',
          position: { x: 40 + datosColIdx * xGap, y: 40 + (b - 1) * yGap },
          data: {
            numero: b,
            esRuta,
            registros: [`Reg. ${(b - 1) * multi.bfr + 1}`, `...`],
          },
        })
      }

      // Aristas jerárquicas
      for (let c = 0; c < nivelesVisuales.length - 1; c++) {
        const numOrigen = multi.t - c
        const numDestino = numOrigen - 1
        rawEdges.push({
          id: `e-lvl-${numOrigen}-lvl-${numDestino}`,
          source: `lvl-${numOrigen}-1`,
          target: `lvl-${numDestino}-1`,
          animated: true,
          style: { stroke: '#00C2A8', strokeWidth: 2 },
          markerEnd: { type: MarkerType.ArrowClosed, color: '#00C2A8' },
        })
      }

      // Arista al nivel de datos
      const ultimoNivel = 1
      rawEdges.push({
        id: `e-lvl-1-dat-1`,
        source: `lvl-${ultimoNivel}-1`,
        target: `dat-1`,
        animated: true,
        style: { stroke: '#00C2A8', strokeWidth: 2 },
        markerEnd: { type: MarkerType.ArrowClosed, color: '#00C2A8' },
      })
    }

    return { nodes: rawNodes, edges: rawEdges }
  }, [esUnNivel, unNivel, multi, ruta])

  return (
    <Box
      sx={{
        width: '100%',
        height: 440,
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 3,
        overflow: 'hidden',
        bgcolor: 'background.paper',
        mb: 3,
      }}
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        fitView
        attributionPosition="bottom-right"
      >
        <Background variant={BackgroundVariant.Dots} gap={16} size={1} />
        <Controls />
      </ReactFlow>
    </Box>
  )
}
