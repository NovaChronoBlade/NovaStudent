/**
 * AlgoritmosView — Tema "Algoritmos" del Módulo de Grafos.
 *
 * Sub-vistas (una por algoritmo sobre grafos DIRIGIDOS PONDERADOS):
 *   - Función Ordinal: etiquetado topológico de los vértices.
 *   - Bellman: camino mínimo desde una fuente (Bellman-Ford).
 *   - Dijkstra: camino mínimo con etiquetas temporales/definitivas.
 *   - Floyd: caminos mínimos entre todos los pares (matrices por iteración).
 *
 * Construcción del grafo de forma MANUAL sobre el lienzo (estándar de la app):
 * clic para crear vértice, arrastrar para unir, clic derecho para editar. La
 * lógica vive en `../../algorithms/grafosAlgoritmos.ts` (pura, sin UI).
 */
import ArchivosGrafo from '../../components/grafos/ArchivosGrafo'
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
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import PlayArrowIcon from '@mui/icons-material/PlayArrow'
import RestartAltIcon from '@mui/icons-material/RestartAlt'
import {
  InteractiveDirectedGraphEditor,
  type EditorArista,
  type EditorGrafo,
  type Posiciones,
} from '../../components/grafos/InteractiveDirectedGraphEditor'
import {
  bellman,
  dijkstra,
  floyd,
  funcionOrdinal,
  siguienteVerticeDir,
  type AristaDir,
  type GrafoDir,
} from '../../algorithms/grafosAlgoritmos'

type Mensaje = { tipo: 'success' | 'warning' | 'error' | 'info'; texto: string } | null
type Algoritmo = 'ordinal' | 'bellman' | 'dijkstra' | 'floyd'

const ALGS: { id: Algoritmo; label: string }[] = [
  { id: 'ordinal', label: 'Función Ordinal' },
  { id: 'bellman', label: 'Bellman' },
  { id: 'dijkstra', label: 'Dijkstra' },
  { id: 'floyd', label: 'Floyd' },
]

function fmt(v: number): string {
  return Number.isFinite(v) ? String(v) : '∞'
}

// ---------------------------------------------------------------------------
// Mapeo entre el modelo del editor y el modelo de algoritmos (GrafoDir)
// ---------------------------------------------------------------------------
function aGrafoDir(g: EditorGrafo, conPeso: boolean): GrafoDir {
  return {
    vertices: g.vertices,
    aristas: g.aristas.map<AristaDir>((a) => ({
      inicio: a.inicio,
      fin: a.fin,
      peso: conPeso ? (a.peso ?? 1) : 1,
    })),
  }
}

function siguienteVerticeNombre(vertices: string[]): string {
  return siguienteVerticeDir({ vertices, aristas: [] })
}

function siguienteAristaId(aristas: EditorArista[]): string {
  const usados = new Set(aristas.map((a) => a.id))
  let i = 1
  while (usados.has(`e${i}`)) i += 1
  return `e${i}`
}

// ---------------------------------------------------------------------------
// Editor de grafo dirigido (manual sobre el lienzo — estándar de la app)
// ---------------------------------------------------------------------------
interface EditorProps {
  grafo: EditorGrafo
  posiciones: Posiciones
  onChange: (g: EditorGrafo) => void
  onPosiciones: (p: Posiciones) => void
  onError: (texto: string) => void
  conPeso?: boolean
  pesoMinimo?: number
}

function EditorGrafoDir({ grafo, posiciones, onChange, onPosiciones, onError, conPeso = true, pesoMinimo }: EditorProps) {
  return (
    <InteractiveDirectedGraphEditor
      grafo={grafo}
      onChange={onChange}
      onError={onError}
      posiciones={posiciones}
      onPosiciones={onPosiciones}
      dirigido
      ponderado={conPeso}
      pesoMinimo={pesoMinimo}
      siguienteVertice={siguienteVerticeNombre}
      siguienteArista={siguienteAristaId}
      height={360}
    />
  )
}

// ---------------------------------------------------------------------------
// Tabla genérica para matrices (Floyd) y resultados tabulares
// ---------------------------------------------------------------------------
function MatrizTabla({ titulo, filas, columnas, celdas }: { titulo: string; filas: string[]; columnas: string[]; celdas: string[][] }) {
  return (
    <Box sx={{ mb: 2 }}>
      <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>
        {titulo}
      </Typography>
      <TableContainer component={Box} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2, mt: 0.5 }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell sx={{ fontWeight: 700, bgcolor: 'action.hover' }} />
              {columnas.map((c) => (
                <TableCell key={c} align="center" sx={{ fontWeight: 700, bgcolor: 'action.hover' }}>
                  {c}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {celdas.map((fila, i) => (
              <TableRow key={filas[i] ?? i}>
                <TableCell sx={{ fontWeight: 700, bgcolor: 'action.hover' }}>{filas[i]}</TableCell>
                {fila.map((v, j) => (
                  <TableCell key={`${i}-${j}`} align="center" sx={{ fontFamily: 'var(--font-mono)' }}>
                    {v}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  )
}

// ---------------------------------------------------------------------------
// Resultado por algoritmo
// ---------------------------------------------------------------------------
interface MatrizData {
  titulo: string
  filas: string[]
  columnas: string[]
  celdas: string[][]
}

type ResultadoDatos =
  | { tipo: 'vacio' }
  | { tipo: 'error'; severidad: 'warning' | 'error'; mensaje: string }
  | { tipo: 'ordinal'; avisos: string[]; matrices: MatrizData[] }
  | { tipo: 'floyd'; avisos: string[]; matrices: MatrizData[] }
  | { tipo: 'camino'; fuente: string; destino: string; matrices: MatrizData[]; camino: string; costo: number | null }

function ResultadoAlgoritmo({ alg, grafo, fuente, destino }: { alg: Algoritmo; grafo: GrafoDir; fuente: string; destino: string }) {
  // Se computa un DESCRIPTOR de datos (no JSX) dentro del try/catch, y la vista
  // se construye fuera: así los errores de cálculo se capturan de verdad y se
  // respeta la regla react-hooks/error-boundaries.
  const datos = useMemo<ResultadoDatos>(() => {
    if (!grafo.vertices.length) {
      return { tipo: 'vacio' }
    }
    try {
      if (alg === 'ordinal') {
        const r = funcionOrdinal(grafo)
        const ids = [...r.orden, ...grafo.vertices.filter((v) => r.mapa[v] === undefined)]
        return {
          tipo: 'ordinal',
          avisos: r.tieneCiclo ? ['El grafo contiene ciclos. Solo se asignan ordinales a los vértices procesados por Kahn.'] : [],
          matrices: [
            { titulo: 'Número ordinal por vértice', filas: ['Ordinal'], columnas: ids, celdas: [ids.map((v) => String(r.mapa[v] ?? '—'))] },
          ],
        }
      }
      if (alg === 'bellman') {
        const r = bellman(grafo, fuente, destino)
        if (r.tieneCicloNegativo) {
          return { tipo: 'error', severidad: 'error', mensaje: 'Se detectó un ciclo de peso negativo alcanzable desde la fuente. Se interrumpió el cálculo.' }
        }
        return {
          tipo: 'camino',
          fuente: r.fuente,
          destino: r.destino,
          matrices: [
            { titulo: 'Distancia mínima λ desde la fuente', filas: ['λ'], columnas: grafo.vertices, celdas: [grafo.vertices.map((v) => fmt(r.dist[v]))] },
          ],
          camino: r.camino ? r.camino.nodos.join(' → ') : 'inalcanzable',
          costo: r.camino && Number.isFinite(r.dist[r.destino]) ? r.dist[r.destino] : null,
        }
      }
      if (alg === 'dijkstra') {
        const r = dijkstra(grafo, fuente, destino)
        return {
          tipo: 'camino',
          fuente: r.fuente,
          destino: r.destino,
          matrices: [
            {
              titulo: 'Etiqueta definitiva [distancia, predecesor]',
              filas: ['Etiqueta'],
              columnas: grafo.vertices,
              celdas: [
                grafo.vertices.map((v) => {
                  if (!Number.isFinite(r.dist[v])) return '—'
                  const p = r.pred[v] ?? '-'
                  return `[${r.dist[v]}, ${p}]${r.fijo[v] ? '*' : ''}`
                }),
              ],
            },
          ],
          camino: r.camino ? r.camino.nodos.join(' → ') : 'inalcanzable',
          costo: r.camino && Number.isFinite(r.dist[r.destino]) ? r.dist[r.destino] : null,
        }
      }
      const r = floyd(grafo)
      return {
        tipo: 'floyd',
        avisos: [],
        matrices: r.pasos.map((p) => ({
          titulo: p.nombre,
          filas: r.ids,
          columnas: r.ids,
          celdas: p.valores.map((fila) => fila.map(fmt)),
        })),
      }
    } catch (e) {
      return { tipo: 'error', severidad: 'warning', mensaje: (e as Error).message }
    }
  }, [alg, grafo, fuente, destino])

  if (datos.tipo === 'vacio') {
    return (
      <Typography variant="body2" color="text.secondary">
        Agregue al menos un vértice y pulse «Aplicar algoritmo».
      </Typography>
    )
  }
  if (datos.tipo === 'error') {
    return <Alert severity={datos.severidad}>{datos.mensaje}</Alert>
  }

  return (
    <Box>
      {'avisos' in datos &&
        datos.avisos.map((a, i) => (
          <Alert key={i} severity="warning" sx={{ mb: 1 }}>
            {a}
          </Alert>
        ))}
      {datos.tipo === 'camino' && (
        <Typography variant="body2" sx={{ mb: 1 }}>
          Fuente <b>{datos.fuente}</b> → destino <b>{datos.destino}</b>
        </Typography>
      )}
      {datos.matrices.map((m) => (
        <MatrizTabla key={m.titulo} titulo={m.titulo} filas={m.filas} columnas={m.columnas} celdas={m.celdas} />
      ))}
      {datos.tipo === 'camino' && (
        <Typography variant="body2">
          Camino mínimo: <b>{datos.camino}</b>
          {datos.costo !== null ? `  (costo ${datos.costo})` : ''}
        </Typography>
      )}
    </Box>
  )
}

// ---------------------------------------------------------------------------
// Panel por algoritmo
// ---------------------------------------------------------------------------
function PanelAlgoritmo({ alg, onMensaje }: { alg: Algoritmo; onMensaje: (m: Mensaje) => void }) {
  const [grafo, setGrafo] = useState<EditorGrafo>({ vertices: [], aristas: [] })
  const [posiciones, setPosiciones] = useState<Posiciones>({})
  const [fuente, setFuente] = useState('')
  const [destino, setDestino] = useState('')
  const [aplicado, setAplicado] = useState<{ grafo: GrafoDir; fuente: string; destino: string } | null>(null)

  const conPeso = alg !== 'ordinal'
  const pesoMinimo = alg === 'dijkstra' ? 0 : Number.NEGATIVE_INFINITY
  const usaFuenteDestino = alg === 'bellman' || alg === 'dijkstra'

  const handleChange = (g: EditorGrafo) => {
    setGrafo(g)
    setAplicado(null)
    if (fuente && !g.vertices.includes(fuente)) setFuente('')
    if (destino && !g.vertices.includes(destino)) setDestino('')
  }

  const aplicar = () => {
    if (!grafo.vertices.length) {
      onMensaje({ tipo: 'warning', texto: 'Agregue al menos un vértice en el lienzo.' })
      return
    }
    setAplicado({ grafo: aGrafoDir(grafo, conPeso), fuente, destino })
    onMensaje(null)
  }

  const limpiar = () => {
    setGrafo({ vertices: [], aristas: [] })
    setPosiciones({})
    setFuente('')
    setDestino('')
    setAplicado(null)
    onMensaje(null)
  }

  return (
    <Grid container spacing={3}>
      <Grid size={{ xs: 12, md: 7 }}>
        <Card>
          <CardContent>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1.5 }}>
              Grafo dirigido {alg !== 'ordinal' ? 'ponderado' : ''}
            </Typography>
            <EditorGrafoDir
              grafo={grafo}
              posiciones={posiciones}
              onChange={handleChange}
              onPosiciones={setPosiciones}
              onError={(t) => onMensaje({ tipo: 'warning', texto: t })}
              conPeso={conPeso}
              pesoMinimo={pesoMinimo}
            />
            <ArchivosGrafo
              origen={`algoritmos-${alg}`}
              entradas={[{ grafo, posiciones, dirigido: true, ponderado: alg !== 'ordinal' }]}
              destino={{ dirigido: true, ponderado: conPeso, pesoMinimo }}
              onCargar={([entrada]) => {
                handleChange(entrada.grafo)
                setPosiciones(entrada.posiciones)
                onMensaje(null)
              }}
            />

            {usaFuenteDestino && (
              <Stack direction="row" spacing={2} sx={{ mt: 2 }}>
                <FormControl size="small" fullWidth>
                  <InputLabel>Fuente</InputLabel>
                  <Select label="Fuente" value={fuente} onChange={(e) => setFuente(e.target.value)}>
                    <MenuItem value="">
                      <em>(automático)</em>
                    </MenuItem>
                    {grafo.vertices.map((v) => (
                      <MenuItem key={v} value={v}>
                        {v}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <FormControl size="small" fullWidth>
                  <InputLabel>Destino</InputLabel>
                  <Select label="Destino" value={destino} onChange={(e) => setDestino(e.target.value)}>
                    <MenuItem value="">
                      <em>(automático)</em>
                    </MenuItem>
                    {grafo.vertices.map((v) => (
                      <MenuItem key={v} value={v}>
                        {v}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Stack>
            )}

            <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
              <Button variant="contained" color="primary" startIcon={<PlayArrowIcon />} onClick={aplicar}>
                Aplicar algoritmo
              </Button>
              <Button variant="outlined" color="warning" startIcon={<RestartAltIcon />} onClick={limpiar}>
                Limpiar
              </Button>
            </Stack>
          </CardContent>
        </Card>
      </Grid>

      <Grid size={{ xs: 12, md: 5 }}>
        <Card sx={{ height: '100%' }}>
          <CardContent>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1.5 }}>
              Resultado
            </Typography>
            {aplicado ? (
              <ResultadoAlgoritmo alg={alg} grafo={aplicado.grafo} fuente={aplicado.fuente} destino={aplicado.destino} />
            ) : (
              <Typography variant="body2" color="text.secondary">
                Pulse «Aplicar algoritmo» para ver el resultado.
              </Typography>
            )}
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  )
}

// ---------------------------------------------------------------------------
// Vista principal
// ---------------------------------------------------------------------------
interface AlgoritmosViewProps {
  onVolver: () => void
}

export const AlgoritmosView: React.FC<AlgoritmosViewProps> = ({ onVolver }) => {
  const [alg, setAlg] = useState<Algoritmo>('ordinal')
  const [mensaje, setMensaje] = useState<Mensaje>(null)

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Stack direction="row" spacing={2} sx={{ alignItems: 'center', mb: 2.5 }}>
        <Button variant="outlined" size="small" startIcon={<ArrowBackIcon />} onClick={onVolver} sx={{ textTransform: 'none', fontWeight: 600 }}>
          Volver a Grafos
        </Button>
      </Stack>

      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" sx={{ fontFamily: 'var(--font-title)', color: 'primary.main', mb: 0.5 }}>
          Algoritmos de Grafos
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Construye un grafo dirigido (ponderado para Bellman, Dijkstra y Floyd) y aplica los algoritmos de camino mínimo y
          etiquetado ordinal.
        </Typography>
      </Box>

      <Stack direction="row" spacing={1} sx={{ mb: 3, flexWrap: 'wrap' }}>
        {ALGS.map((a) => (
          <Button
            key={a.id}
            variant={alg === a.id ? 'contained' : 'outlined'}
            color="primary"
            onClick={() => {
              setAlg(a.id)
              setMensaje(null)
            }}
          >
            {a.label}
          </Button>
        ))}
      </Stack>

      {mensaje && (
        <Alert severity={mensaje.tipo} sx={{ mb: 2 }} onClose={() => setMensaje(null)}>
          {mensaje.texto}
        </Alert>
      )}

      {/* key fuerza remount al cambiar de algoritmo (estado limpio por pestaña) */}
      <PanelAlgoritmo key={alg} alg={alg} onMensaje={setMensaje} />
    </Container>
  )
}

export default AlgoritmosView
