/**
 * OperacionesView — Tema "Operaciones" del Módulo de Grafos.
 *
 * Sub-vistas:
 *   - Un Grafo:  fusión, adición/eliminación de vértices y aristas, contracción, complemento.
 *   - Dos Grafos: unión, intersección, suma anillo, suma, productos y composición.
 *
 * Creación/edición MANUAL e interactiva sobre el lienzo (InteractiveGraphEditor):
 *   - Clic en vacío -> nuevo vértice (autonombrado).
 *   - Arrastrar nodo a nodo -> nueva arista (autonombrada).
 *   - Clic derecho -> renombrar / eliminar vértice o arista.
 * El grafo resultante reutiliza las posiciones del editor cuando tiene vértices de origen.
 */
import ArchivosGrafo from '../../components/grafos/ArchivosGrafo'
import { aGrafoEditor, aGrafoOperaciones } from '../../algorithms/grafosPersistencia'
import React, { useMemo, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Container,
  FormControl,
  Grid,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import PlayArrowIcon from '@mui/icons-material/PlayArrow'
import RestartAltIcon from '@mui/icons-material/RestartAlt'
import { GraphCanvas } from '../../components/grafos/GraphCanvas'
import { InteractiveGraphEditor } from '../../components/grafos/InteractiveGraphEditor'
import {
  grafoVacio,
  notacionConjuntos,
  operarDosGrafos,
  operarUnGrafo,
  type Grafo,
  type OperacionDosGrafos,
  type OperacionUnGrafo,
} from '../../algorithms/grafosOperaciones'

type Mensaje = { tipo: 'success' | 'warning' | 'error' | 'info'; texto: string } | null
type Posiciones = Record<string, { x: number; y: number }>

// ---------------------------------------------------------------------------
// Notación de conjuntos G = (S, A)
// ---------------------------------------------------------------------------
function NotacionBox({ grafo, nombre }: { grafo: Grafo; nombre: string }) {
  const { titulo, s, a, incidencias } = notacionConjuntos(grafo, nombre)
  return (
    <Box
      sx={{
        bgcolor: 'background.default',
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 2,
        p: 1.5,
        minHeight: 78,
        fontSize: 13,
      }}
    >
      <Typography sx={{ fontWeight: 700, color: 'primary.main', mb: 0.5 }}>{titulo} = (S, A)</Typography>
      <Typography variant="body2" sx={{ fontFamily: 'var(--font-mono)', wordBreak: 'break-word' }}>
        S = {s}
      </Typography>
      <Typography variant="body2" sx={{ fontFamily: 'var(--font-mono)', wordBreak: 'break-word' }}>
        A = {a}
      </Typography>
      {incidencias && (
        <Typography variant="body2" sx={{ fontFamily: 'var(--font-mono)', wordBreak: 'break-word', mt: 0.5, color: 'text.secondary' }}>
          {incidencias}
        </Typography>
      )}
    </Box>
  )
}

// ---------------------------------------------------------------------------
// Sub-vista: Un Grafo
// ---------------------------------------------------------------------------
const OPS_UN: { value: OperacionUnGrafo; label: string }[] = [
  { value: 'fusion_vertices', label: 'Fusión de vértices' },
  { value: 'adicion_vertices', label: 'Adición de vértice' },
  { value: 'eliminacion_vertice', label: 'Eliminación de vértice' },
  { value: 'contraccion_arista', label: 'Contracción de arista' },
  { value: 'adicion_arista', label: 'Adición de arista' },
  { value: 'eliminacion_arista', label: 'Eliminación de arista' },
  { value: 'complemento', label: 'Complemento' },
]

function UnGrafoPanel({ onMensaje }: { onMensaje: (m: Mensaje) => void }) {
  const [grafo, setGrafo] = useState<Grafo>(grafoVacio())
  const [pos, setPos] = useState<Posiciones>({})
  const [resultado, setResultado] = useState<Grafo>(grafoVacio())
  const [op, setOp] = useState<OperacionUnGrafo>('fusion_vertices')

  const [p1, setP1] = useState('')
  const [p2, setP2] = useState('')
  const [pArista, setPArista] = useState('')

  const handleChange = (g: Grafo) => {
    setGrafo(g)
    setResultado(grafoVacio())
  }

  const operar = () => {
    try {
      const params =
        op === 'fusion_vertices'
          ? { v1: p1, v2: p2 }
          : op === 'adicion_vertices'
          ? { vertice: p1 }
          : op === 'eliminacion_vertice'
          ? { vertice: p1 }
          : op === 'contraccion_arista'
          ? { nombreArista: pArista }
          : op === 'adicion_arista'
          ? { inicio: p1, fin: p2 }
          : op === 'eliminacion_arista'
          ? { nombre: pArista }
          : {}
      setResultado(operarUnGrafo(grafo, op, params))
      onMensaje(null)
    } catch (e) {
      onMensaje({ tipo: 'warning', texto: (e as Error).message })
    }
  }

  const limpiar = () => {
    setGrafo(grafoVacio())
    setPos({})
    setResultado(grafoVacio())
    setP1('')
    setP2('')
    setPArista('')
    onMensaje(null)
  }

  const selVertice = (label: string, value: string, set: (v: string) => void) => (
    <FormControl size="small" fullWidth>
      <InputLabel>{label}</InputLabel>
      <Select label={label} value={value} onChange={(e) => set(e.target.value)}>
        {grafo.vertices.map((v) => (
          <MenuItem key={v} value={v}>
            {v}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  )

  const selArista = (label: string, value: string, set: (v: string) => void) => (
    <FormControl size="small" fullWidth>
      <InputLabel>{label}</InputLabel>
      <Select label={label} value={value} onChange={(e) => set(e.target.value)}>
        {grafo.aristas.map((a) => (
          <MenuItem key={a.nombre} value={a.nombre}>
            {a.nombre} ({a.inicio}—{a.fin})
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  )

  const params = useMemo(() => {
    switch (op) {
      case 'fusion_vertices':
        return (
          <Stack direction="row" spacing={1}>
            {selVertice('Vértice 1', p1, setP1)}
            {selVertice('Vértice 2', p2, setP2)}
          </Stack>
        )
      case 'adicion_vertices':
        return <TextField size="small" fullWidth label="Nombre (opcional)" value={p1} onChange={(e) => setP1(e.target.value)} />
      case 'eliminacion_vertice':
        return selVertice('Vértice a eliminar', p1, setP1)
      case 'contraccion_arista':
        return selArista('Arista a contraer', pArista, setPArista)
      case 'adicion_arista':
        return (
          <Stack direction="row" spacing={1}>
            {selVertice('Inicio', p1, setP1)}
            {selVertice('Fin', p2, setP2)}
          </Stack>
        )
      case 'eliminacion_arista':
        return selArista('Arista a eliminar', pArista, setPArista)
      default:
        return (
          <Typography variant="body2" color="text.secondary">
            Esta operación no requiere parámetros.
          </Typography>
        )
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [op, p1, p2, pArista, grafo])

  return (
    <Grid container spacing={3}>
      <Grid size={{ xs: 12, md: 7 }}>
        <Card>
          <CardContent>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>
              Grafo G — construcción manual
            </Typography>
            <InteractiveGraphEditor
              grafo={grafo}
              onChange={handleChange}
              onError={(texto) => onMensaje({ tipo: 'warning', texto })}
              posiciones={pos}
              onPosiciones={setPos}
            />
            <ArchivosGrafo
              origen="operaciones-grafo"
              entradas={[{ grafo: aGrafoEditor(grafo), posiciones: pos, dirigido: false, ponderado: false }]}
              destino={{ dirigido: false, ponderado: false, admiteMultigrafo: true }}
              onCargar={([entrada]) => {
                handleChange(aGrafoOperaciones(entrada.grafo))
                setPos(entrada.posiciones)
                setP1('')
                setP2('')
                setPArista('')
                onMensaje(null)
              }}
            />
            <Box sx={{ mt: 2 }}>
              <NotacionBox grafo={grafo} nombre="G inicial" />
            </Box>
          </CardContent>
        </Card>
      </Grid>

      <Grid size={{ xs: 12, md: 5 }}>
        <Card>
          <CardContent>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>
              Operación
            </Typography>
            <FormControl size="small" fullWidth sx={{ mb: 1.5 }}>
              <InputLabel>Tipo</InputLabel>
              <Select label="Tipo" value={op} onChange={(e) => setOp(e.target.value as OperacionUnGrafo)}>
                {OPS_UN.map((o) => (
                  <MenuItem key={o.value} value={o.value}>
                    {o.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <Box sx={{ mb: 2 }}>{params}</Box>
            <Stack direction="row" spacing={1}>
              <Button variant="contained" color="primary" startIcon={<PlayArrowIcon />} onClick={operar}>
                Operar
              </Button>
              <Button variant="outlined" color="warning" startIcon={<RestartAltIcon />} onClick={limpiar}>
                Limpiar
              </Button>
            </Stack>
          </CardContent>
        </Card>

        <Box sx={{ mt: 3 }}>
          <NotacionBox grafo={resultado} nombre="G resultado" />
          <Box sx={{ mt: 1 }}>
            <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>
              GRAFO RESULTANTE
            </Typography>
            <GraphCanvas grafo={resultado} posiciones={pos} vacioLabel="Ejecute una operación" height={300} />
          </Box>
        </Box>
      </Grid>
    </Grid>
  )
}

// ---------------------------------------------------------------------------
// Sub-vista: Dos Grafos
// ---------------------------------------------------------------------------
const OPS_DOS: { value: OperacionDosGrafos; label: string }[] = [
  { value: 'union', label: 'Unión' },
  { value: 'interseccion', label: 'Intersección' },
  { value: 'suma_anillo', label: 'Suma anillo' },
  { value: 'suma', label: 'Suma' },
  { value: 'producto_cartesiano', label: 'Producto cartesiano' },
  { value: 'producto_tensorial', label: 'Producto tensorial' },
  { value: 'composicion', label: 'Composición' },
]

function posicionesResultadoDosGrafos(
  resultado: Grafo, operacion: OperacionDosGrafos,
  g1: Grafo, pos1: Posiciones, g2: Grafo, pos2: Posiciones,
): Posiciones | undefined {
  if (operacion === 'producto_cartesiano' || operacion === 'producto_tensorial' || operacion === 'composicion') return undefined

  const nombres = new Set(resultado.vertices)
  const porOrigen = (vertices: string[], posiciones: Posiciones, nombresSalida: string[]) =>
    vertices.flatMap((v, i) => {
      const nombre = nombresSalida[i]
      return nombres.has(nombre) && Object.hasOwn(posiciones, v) ? [[nombre, posiciones[v]] as const] : []
    })

  // La suma conserva el orden de cada entrada al renombrar los vértices repetidos.
  const esSuma = operacion === 'suma'
  const puntos1 = porOrigen(g1.vertices, pos1, esSuma ? resultado.vertices.slice(0, g1.vertices.length) : g1.vertices)
  const puntos2 = porOrigen(g2.vertices, pos2, esSuma ? resultado.vertices.slice(g1.vertices.length) : g2.vertices)
  const enPrimerGrafo = new Set(puntos1.map(([v]) => v))
  const exclusivos = puntos2.filter(([v]) => !enPrimerGrafo.has(v))

  if (puntos1.length && exclusivos.length) {
    const derecha = Math.max(...puntos1.map(([, p]) => p.x))
    const izquierda = Math.min(...exclusivos.map(([, p]) => p.x))
    const haySolapamiento = exclusivos.some(([, p]) => puntos1.some(([, q]) =>
      Math.abs(p.x - q.x) < 60 && Math.abs(p.y - q.y) < 60))
    if (haySolapamiento) {
      return Object.fromEntries([...puntos1, ...exclusivos.map(([v, p]) => [v, { x: p.x + derecha - izquierda + 120, y: p.y }] as const)])
    }
  }
  return Object.fromEntries([...puntos1, ...exclusivos])
}

function DosGrafosPanel({ onMensaje }: { onMensaje: (m: Mensaje) => void }) {
  const [g1, setG1] = useState<Grafo>(grafoVacio())
  const [g2, setG2] = useState<Grafo>(grafoVacio())
  const [pos1, setPos1] = useState<Posiciones>({})
  const [pos2, setPos2] = useState<Posiciones>({})
  const [resultado, setResultado] = useState<Grafo>(grafoVacio())
  const [op, setOp] = useState<OperacionDosGrafos>('union')
  const [operacionAplicada, setOperacionAplicada] = useState(op)
  const posicionesResultado = useMemo(
    () => posicionesResultadoDosGrafos(resultado, operacionAplicada, g1, pos1, g2, pos2),
    [resultado, operacionAplicada, g1, pos1, g2, pos2],
  )

  const operar = () => {
    try {
      setResultado(operarDosGrafos(g1, g2, op))
      setOperacionAplicada(op)
      onMensaje(null)
    } catch (e) {
      onMensaje({ tipo: 'warning', texto: (e as Error).message })
    }
  }

  const limpiar = () => {
    setG1(grafoVacio())
    setG2(grafoVacio())
    setPos1({})
    setPos2({})
    setResultado(grafoVacio())
    onMensaje(null)
  }

  const onError = (texto: string) => onMensaje({ tipo: 'warning', texto })

  return (
    <Grid container spacing={3}>
      <Grid size={{ xs: 12, md: 6 }}>
        <Card>
          <CardContent>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>
              Grafo G1 — construcción manual
            </Typography>
            <InteractiveGraphEditor
              grafo={g1}
              onChange={(g) => {
                setG1(g)
                setResultado(grafoVacio())
              }}
              onError={onError}
              posiciones={pos1}
              onPosiciones={setPos1}
              height={300}
            />
            <Box sx={{ mt: 1.5 }}>
              <NotacionBox grafo={g1} nombre="G1" />
            </Box>
          </CardContent>
        </Card>
      </Grid>

      <Grid size={{ xs: 12, md: 6 }}>
        <Card>
          <CardContent>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>
              Grafo G2 — construcción manual
            </Typography>
            <InteractiveGraphEditor
              grafo={g2}
              onChange={(g) => {
                setG2(g)
                setResultado(grafoVacio())
              }}
              onError={onError}
              posiciones={pos2}
              onPosiciones={setPos2}
              height={300}
            />
            <Box sx={{ mt: 1.5 }}>
              <NotacionBox grafo={g2} nombre="G2" />
            </Box>
          </CardContent>
        </Card>
      </Grid>

      <Grid size={{ xs: 12 }}>
        <ArchivosGrafo
          origen="operaciones-grafos"
          entradas={[
            { grafo: aGrafoEditor(g1), posiciones: pos1, dirigido: false, ponderado: false },
            { grafo: aGrafoEditor(g2), posiciones: pos2, dirigido: false, ponderado: false },
          ]}
          destino={{ dirigido: false, ponderado: false, admiteMultigrafo: true }}
          nombres={['G1', 'G2']}
          onCargar={(entradas, indice) => {
            entradas.forEach((entrada, i) => {
              const primero = indice + i === 0
              const setGrafo = primero ? setG1 : setG2
              const setPosiciones = primero ? setPos1 : setPos2
              setGrafo(aGrafoOperaciones(entrada.grafo))
              setPosiciones(entrada.posiciones)
            })
            setResultado(grafoVacio())
            onMensaje(null)
          }}
        />
        <Card>
          <CardContent>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ alignItems: { sm: 'center' } }}>
              <FormControl size="small" sx={{ minWidth: 240 }}>
                <InputLabel>Operación</InputLabel>
                <Select label="Operación" value={op} onChange={(e) => setOp(e.target.value as OperacionDosGrafos)}>
                  {OPS_DOS.map((o) => (
                    <MenuItem key={o.value} value={o.value}>
                      {o.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <Button variant="contained" color="primary" startIcon={<PlayArrowIcon />} onClick={operar}>
                Operar
              </Button>
              <Button variant="outlined" color="warning" startIcon={<RestartAltIcon />} onClick={limpiar}>
                Limpiar
              </Button>
            </Stack>
          </CardContent>
        </Card>
      </Grid>

      <Grid size={{ xs: 12 }}>
        <NotacionBox grafo={resultado} nombre="G resultado" />
        <Box sx={{ mt: 1 }}>
          <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>
            GRAFO RESULTANTE
          </Typography>
          <GraphCanvas grafo={resultado} posiciones={posicionesResultado} colorearSuma={operacionAplicada === 'suma'} vacioLabel="Ejecute una operación" height={340} />
        </Box>
      </Grid>
    </Grid>
  )
}

// ---------------------------------------------------------------------------
// Vista principal
// ---------------------------------------------------------------------------
interface OperacionesViewProps {
  onVolver: () => void
}

export const OperacionesView: React.FC<OperacionesViewProps> = ({ onVolver }) => {
  const [sub, setSub] = useState<'un' | 'dos'>('un')
  const [mensaje, setMensaje] = useState<Mensaje>(null)

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Stack direction="row" spacing={2} sx={{ alignItems: 'center', mb: 2.5 }}>
        <Button
          variant="outlined"
          size="small"
          startIcon={<ArrowBackIcon />}
          onClick={onVolver}
          sx={{ textTransform: 'none', fontWeight: 600 }}
        >
          Volver a Grafos
        </Button>
      </Stack>

      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" sx={{ fontFamily: 'var(--font-title)', color: 'primary.main', mb: 0.5 }}>
          Operaciones con Grafos
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Construye los grafos a mano en el lienzo: clic para crear un vértice, arrastra de un nodo a otro para unir y
          clic derecho para renombrar o eliminar.
        </Typography>
      </Box>

      <Stack direction="row" spacing={1} sx={{ mb: 3 }}>
        <Button variant={sub === 'un' ? 'contained' : 'outlined'} color="primary" onClick={() => setSub('un')}>
          Un Grafo
        </Button>
        <Button variant={sub === 'dos' ? 'contained' : 'outlined'} color="primary" onClick={() => setSub('dos')}>
          Dos Grafos
        </Button>
      </Stack>

      {mensaje && (
        <Alert severity={mensaje.tipo} sx={{ mb: 2 }} onClose={() => setMensaje(null)}>
          {mensaje.texto}
        </Alert>
      )}

      {sub === 'un' ? <UnGrafoPanel onMensaje={setMensaje} /> : <DosGrafosPanel onMensaje={setMensaje} />}
    </Container>
  )
}

export default OperacionesView
