import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ReactFlow,
  Background,
  Controls,
  useNodesState,
  useEdgesState,
  MarkerType,
  type Node,
  type Edge,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import dagre from '@dagrejs/dagre'
import {
  Box,
  Card,
  CardContent,
  IconButton,
  Slider,
  Stack,
  Typography,
  Chip,
} from '@mui/material'
import PlayArrowIcon from '@mui/icons-material/PlayArrow'
import PauseIcon from '@mui/icons-material/Pause'
import SkipPreviousIcon from '@mui/icons-material/SkipPrevious'
import SkipNextIcon from '@mui/icons-material/SkipNext'

// ---------------------------------------------------------------------------
// 1. DATOS DEL GRAFO (fuente de verdad, independiente de React Flow)
// ---------------------------------------------------------------------------
type AristaEntrada = { id: string; source: string; target: string; peso: number }

const NODOS_ENTRADA = ['A', 'B', 'C', 'D', 'E']
const ARISTAS_ENTRADA: AristaEntrada[] = [
  { id: 'A-B', source: 'A', target: 'B', peso: 4 },
  { id: 'A-D', source: 'A', target: 'D', peso: 2 },
  { id: 'B-C', source: 'B', target: 'C', peso: 5 },
  { id: 'B-D', source: 'B', target: 'D', peso: 3 },
  { id: 'D-E', source: 'D', target: 'E', peso: 6 },
  { id: 'C-E', source: 'C', target: 'E', peso: 1 },
  { id: 'B-E', source: 'B', target: 'E', peso: 7 },
]

// ---------------------------------------------------------------------------
// 2. ALGORITMO (Kruskal) — función pura que genera "pasos", NO dibuja nada.
//    Mismo patrón que docs/04-arquitectura.md usa para búsqueda binaria.
// ---------------------------------------------------------------------------
interface PasoKruskal {
  aristaEvaluada: string
  agregada: boolean
  mensaje: string
  enMst: string[] // ids de aristas ya confirmadas en el árbol hasta este paso
}

function kruskal(nodos: string[], aristas: AristaEntrada[]): PasoKruskal[] {
  const padre = new Map(nodos.map((n) => [n, n]))
  const find = (n: string): string => (padre.get(n) === n ? n : find(padre.get(n)!))

  const pasos: PasoKruskal[] = []
  const enMst: string[] = []
  const ordenadas = [...aristas].sort((a, b) => a.peso - b.peso)

  for (const arista of ordenadas) {
    const raizA = find(arista.source)
    const raizB = find(arista.target)
    const formaCiclo = raizA === raizB

    if (!formaCiclo) {
      padre.set(raizA, raizB)
      enMst.push(arista.id)
      pasos.push({
        aristaEvaluada: arista.id,
        agregada: true,
        mensaje: `Se agrega ${arista.id} (peso ${arista.peso}) — conecta dos componentes distintas.`,
        enMst: [...enMst],
      })
    } else {
      pasos.push({
        aristaEvaluada: arista.id,
        agregada: false,
        mensaje: `Se descarta ${arista.id} (peso ${arista.peso}) — formaría un ciclo.`,
        enMst: [...enMst],
      })
    }
  }
  return pasos
}

// ---------------------------------------------------------------------------
// 3. LAYOUT AUTOMÁTICO con dagre — se calcula una sola vez al montar.
//    A partir de ahí, arrastrar nodos es nativo de React Flow (onNodesChange).
// ---------------------------------------------------------------------------
function calcularLayout(nodos: Node[], aristas: Edge[]): Node[] {
  const g = new dagre.graphlib.Graph()
  g.setGraph({ rankdir: 'LR', nodesep: 60, ranksep: 110 })
  g.setDefaultEdgeLabel(() => ({}))

  nodos.forEach((n) => g.setNode(n.id, { width: 56, height: 56 }))
  aristas.forEach((e) => g.setEdge(e.source, e.target))
  dagre.layout(g)

  return nodos.map((n) => {
    const { x, y } = g.node(n.id)
    return { ...n, position: { x: x - 28, y: y - 28 } }
  })
}

// Colores según docs/05-diseño-ui.md
const NAVY = '#1E2761'
const TEAL = '#00C2A8'
const ICE = '#CADCFC'
const MUTED = '#9AA3B2'

function estiloNodo(activo: boolean): React.CSSProperties {
  return {
    width: 56,
    height: 56,
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: 700,
    color: '#fff',
    background: activo ? TEAL : NAVY,
    border: 'none',
    boxShadow: '0 3px 8px rgba(26,26,46,0.25)',
    transition: 'background 0.3s ease',
  }
}

export function GraphDemo() {
  const pasos = useMemo(() => kruskal(NODOS_ENTRADA, ARISTAS_ENTRADA), [])
  const [indice, setIndice] = useState(0)
  const [reproduciendo, setReproduciendo] = useState(false)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const pasoActual = pasos[indice]

  // Nodos/aristas base (sin estilo de "paso"), con layout de dagre calculado 1 vez
  const [nodosBase] = useState<Node[]>(() =>
    calcularLayout(
      NODOS_ENTRADA.map((id) => ({
        id,
        data: { label: id },
        position: { x: 0, y: 0 },
        style: estiloNodo(false),
      })),
      ARISTAS_ENTRADA
    )
  )

  const [nodos, setNodos, onNodesChange] = useNodesState(nodosBase)
  const [aristas, setAristas] = useEdgesState<Edge>(
    ARISTAS_ENTRADA.map((a) => ({
      id: a.id,
      source: a.source,
      target: a.target,
      label: String(a.peso),
      style: { stroke: ICE, strokeWidth: 2 },
      labelStyle: { fill: '#20263B', fontWeight: 600 },
      markerEnd: { type: MarkerType.ArrowClosed, color: ICE },
    }))
  )

  // Reaplica estilos cada vez que cambia el paso (patrón: paso -> estilo, sin re-layout)
  useEffect(() => {
    if (!pasoActual) return
    const nodosEnMst = new Set(
      pasoActual.enMst.flatMap((id) => {
        const a = ARISTAS_ENTRADA.find((x) => x.id === id)!
        return [a.source, a.target]
      })
    )

    setNodos((prev) =>
      prev.map((n) => ({ ...n, style: estiloNodo(nodosEnMst.has(n.id)) }))
    )

    setAristas((prev) =>
      prev.map((e) => {
        const enMst = pasoActual.enMst.includes(e.id)
        const esActual = e.id === pasoActual.aristaEvaluada
        const color = enMst ? TEAL : esActual && !pasoActual.agregada ? '#E74C3C' : ICE
        return {
          ...e,
          style: { stroke: color, strokeWidth: enMst || esActual ? 3 : 1.5 },
          markerEnd: { type: MarkerType.ArrowClosed, color },
        }
      })
    )
  }, [indice]) // eslint-disable-line react-hooks/exhaustive-deps

  // Reproducción automática
  useEffect(() => {
    if (reproduciendo) {
      intervalRef.current = setInterval(() => {
        setIndice((i) => {
          if (i >= pasos.length - 1) {
            setReproduciendo(false)
            return i
          }
          return i + 1
        })
      }, 1200)
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [reproduciendo, pasos.length])

  const irA = useCallback((i: number) => {
    setReproduciendo(false)
    setIndice(Math.max(0, Math.min(pasos.length - 1, i)))
  }, [pasos.length])

  return (
    <Card sx={{ maxWidth: 820, mx: 'auto', bgcolor: 'background.paper' }}>
      <CardContent>
        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
          <Box>
            <Typography variant="h6" color="primary.main">
              Árbol de expansión mínima — Kruskal
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Arrastra los nodos libremente. Los controles reproducen el algoritmo paso a paso.
            </Typography>
          </Box>
          <Chip
            label={pasoActual.agregada ? 'Arista agregada' : 'Arista descartada'}
            size="small"
            sx={{
              bgcolor: pasoActual.agregada ? TEAL : '#E74C3C',
              color: '#fff',
              fontWeight: 600,
            }}
          />
        </Stack>

        <Box sx={{ height: 320, bgcolor: '#F4F7FC', borderRadius: 2, overflow: 'hidden' }}>
          <ReactFlow
            nodes={nodos}
            edges={aristas}
            onNodesChange={onNodesChange}
            fitView
            proOptions={{ hideAttribution: true }}
          >
            <Background color={MUTED} gap={20} />
            <Controls showInteractive={false} />
          </ReactFlow>
        </Box>

        <Typography variant="body2" sx={{ mt: 2, minHeight: 24 }}>
          {pasoActual.mensaje}
        </Typography>

        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mt: 1 }}>
          <IconButton onClick={() => irA(indice - 1)} disabled={indice === 0} size="small">
            <SkipPreviousIcon />
          </IconButton>
          <IconButton
            onClick={() => setReproduciendo((r) => !r)}
            sx={{ bgcolor: 'primary.main', color: '#fff', '&:hover': { bgcolor: 'primary.main' } }}
            size="small"
          >
            {reproduciendo ? <PauseIcon /> : <PlayArrowIcon />}
          </IconButton>
          <IconButton
            onClick={() => irA(indice + 1)}
            disabled={indice === pasos.length - 1}
            size="small"
          >
            <SkipNextIcon />
          </IconButton>
          <Slider
            value={indice}
            min={0}
            max={pasos.length - 1}
            step={1}
            onChange={(_, v) => irA(v as number)}
            sx={{ color: 'secondary.main', mx: 1 }}
          />
          <Typography variant="caption" sx={{ color: 'text.secondary', minWidth: 54, textAlign: 'right' }}>
            {indice + 1} / {pasos.length}
          </Typography>
        </Stack>
      </CardContent>
    </Card>
  )
}