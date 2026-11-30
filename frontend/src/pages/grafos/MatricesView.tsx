/**
 * MatricesView — Tema "Matrices" del Módulo de Grafos.
 *
 * Sub-vistas:
 *   - Con peso:  distancias (Floyd, radio, diámetro, centro, mediana, cintura),
 *                circuitos simples, circuitos fundamentales (Kruskal, cuerdas),
 *                cortes minimales y cortes fundamentales (ramas).
 *   - Sin peso:  matrices de incidencia de vértices y aristas,
 *                con soporte para grafos dirigidos y no dirigidos.
 *
 * Construcción MANUAL interactiva sobre el lienzo (InteractiveDirectedGraphEditor):
 *   - Clic en zona vacía -> nuevo vértice (A, B, C...).
 *   - Arrastrar nodo a nodo -> nueva arista (con peso si aplica).
 *   - Clic derecho -> renombrar / editar peso / eliminar.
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
  FormControlLabel,
  Grid,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import PlayArrowIcon from '@mui/icons-material/PlayArrow'
import RestartAltIcon from '@mui/icons-material/RestartAlt'
import { GraphCanvas } from '../../components/grafos/GraphCanvas'
import { aGrafoOperaciones } from '../../algorithms/grafosPersistencia'
import {
  InteractiveDirectedGraphEditor,
  type EditorGrafo,
  type Posiciones,
} from '../../components/grafos/InteractiveDirectedGraphEditor'
import {
  calcularMatrizPeso,
  calcularMatrizSimple,
  DESCRIPCION_PESO,
  DESCRIPCION_SIMPLE,
  notacionPeso,
  notacionSimple,
  siguienteEtiqueta,
  type GrafoPeso,
  type GrafoSimple,
  type MatrizResultado,
  type ModoPeso,
  type SalidaMatriz,
} from '../../algorithms/grafosMatrices'

type Mensaje = { tipo: 'success' | 'warning' | 'error' | 'info'; texto: string } | null

// ---------------------------------------------------------------------------
// Notación de conjuntos G = (S, A)
// ---------------------------------------------------------------------------
function NotacionBox({
  titulo,
  s,
  a,
  donde,
}: {
  titulo: string
  s: string
  a: string
  donde: string
}) {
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
      <Typography sx={{ fontWeight: 700, color: 'primary.main', mb: 0.5 }}>
        {titulo} = (S, A)
      </Typography>
      <Typography variant="body2" sx={{ fontFamily: 'var(--font-mono)', wordBreak: 'break-word' }}>
        S = {s}
      </Typography>
      <Typography variant="body2" sx={{ fontFamily: 'var(--font-mono)', wordBreak: 'break-word' }}>
        A = {a}
      </Typography>
      {donde ? (
        <Typography
          variant="body2"
          sx={{ fontFamily: 'var(--font-mono)', wordBreak: 'break-word', mt: 0.5, color: 'text.secondary' }}
        >
          {donde}
        </Typography>
      ) : null}
    </Box>
  )
}

// ---------------------------------------------------------------------------
// Tabla para renderizar una MatrizResultado
// ---------------------------------------------------------------------------
type CeldaMatriz = { fila: number; columna: number }

function MatrizTabla({ matriz, seleccion, onSeleccionar }: {
  matriz: MatrizResultado
  seleccion?: CeldaMatriz
  onSeleccionar?: (celda: CeldaMatriz) => void
}) {
  return (
    <Box sx={{ mb: 2.5 }}>
      <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1, color: 'primary.main' }}>
        {matriz.titulo}
      </Typography>
      <TableContainer
        component={Box}
        sx={{
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 2,
          overflowX: 'auto',
          maxHeight: 380,
        }}
      >
        <Table size="small" stickyHeader>
          <TableHead>
            <TableRow>
              <TableCell sx={{ fontWeight: 700, bgcolor: 'action.hover', whiteSpace: 'nowrap' }} />
              {matriz.columnas.map((col, idx) => (
                <TableCell
                  key={`${col}-${idx}`}
                  align="center"
                  sx={{ fontWeight: 700, bgcolor: 'action.hover', whiteSpace: 'nowrap' }}
                >
                  {col}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {matriz.celdas.map((fila, i) => (
              <TableRow key={matriz.filas[i] ?? i} hover>
                <TableCell sx={{ fontWeight: 700, bgcolor: 'action.hover', whiteSpace: 'nowrap' }}>
                  {matriz.filas[i]}
                </TableCell>
                {fila.map((celda, j) => (
                  <TableCell
                    key={`${i}-${j}`}
                    align="center"
                    sx={{ fontFamily: 'var(--font-mono)', whiteSpace: 'nowrap', p: onSeleccionar ? 0.25 : undefined }}
                  >
                    {onSeleccionar ? (
                      <Button
                        size="small"
                        aria-label={`${matriz.filas[i]}, ${matriz.columnas[j]}: ${celda}`}
                        aria-pressed={seleccion?.fila === i && seleccion.columna === j}
                        variant={seleccion?.fila === i && seleccion.columna === j ? 'contained' : 'text'}
                        onClick={() => onSeleccionar({ fila: i, columna: j })}
                        sx={{ minWidth: 36, fontFamily: 'inherit', textTransform: 'none' }}
                      >
                        {celda}
                      </Button>
                    ) : celda}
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

function ResultadoMatrices({ resultado, grafo, posiciones, dirigido, tipo }: {
  resultado: SalidaMatriz
  grafo: EditorGrafo
  posiciones: Posiciones
  dirigido: boolean
  tipo: 'incidencia' | 'distancias' | 'otros'
}) {
  const [indice, setIndice] = useState(0)
  const [consulta, setConsulta] = useState<{ matriz: MatrizResultado; celda: CeldaMatriz }>()
  const { matrices, resumen, resaltarAristas } = resultado
  const matriz = matrices[indice] ?? matrices[0]
  const seleccion = consulta?.matriz === matriz ? consulta?.celda : undefined
  const consultable = tipo !== 'otros'
  const aristas = new Map(resaltarAristas?.map(id => [id, '#0B8043']))
  const vertices = new Map<string, string>()
  let detalle: string | undefined

  if (matriz && seleccion) {
    const fila = matriz.filas[seleccion.fila]
    const columna = matriz.columnas[seleccion.columna]
    const valor = matriz.celdas[seleccion.fila][seleccion.columna]
    if (tipo === 'incidencia') {
      const [vertice, arista] = indice === 0 ? [fila, columna] : [columna, fila]
      vertices.set(vertice, '#0B8043')
      aristas.set(arista, '#0B8043')
      detalle = `Vértice ${vertice} · Arista ${arista} · Incidencia ${valor}`
    } else {
      const destino = columna.slice(2)
      vertices.set(fila, '#0B8043')
      vertices.set(destino, '#0B8043')
      const distancia = fila === destino ? '0' : valor
      detalle = `${fila} → ${destino} · Distancia ${distancia}`
    }
  }

  return (
    <Stack spacing={1.5}>
      {resumen.length > 0 && (
        <Box component="details" open={resumen.length <= 5}>
          <Box component="summary" sx={{ cursor: 'pointer', fontWeight: 700 }}>Resumen</Box>
          <Box component="ul" sx={{ my: 1, pl: 3, maxHeight: 180, overflow: 'auto' }}>
            {resumen.map((item, i) => <Typography component="li" variant="body2" key={i}>{item}</Typography>)}
          </Box>
        </Box>
      )}
      {matrices.length > 1 && (
        <TextField
          select size="small" label="Matriz" value={indice}
          onChange={e => {
            setIndice(Number(e.target.value))
            setConsulta(undefined)
          }}
        >
          {matrices.map((m, i) => <MenuItem key={m.titulo} value={i}>{m.titulo}</MenuItem>)}
        </TextField>
      )}
      {detalle && <Typography variant="body2" aria-live="polite">{detalle}</Typography>}
      {(consultable || aristas.size > 0) && (
        <GraphCanvas
          grafo={aGrafoOperaciones(grafo)}
          posiciones={posiciones}
          dirigido={dirigido}
          height={240}
          coloresVertices={vertices}
          coloresAristas={aristas}
          etiquetasAristas={tipo === 'incidencia' ? undefined : new Map(grafo.aristas.map(a => [a.id, `${a.id} (${a.peso ?? 1})${aristas.has(a.id) ? ' ★' : ''}`]))}
        />
      )}
      {matriz && (
        <MatrizTabla
          matriz={matriz}
          seleccion={seleccion}
          onSeleccionar={consultable ? celda => setConsulta({ matriz, celda }) : undefined}
        />
      )}
    </Stack>
  )
}

// ---------------------------------------------------------------------------
// Sub-vista 1: Grafos CON peso
// ---------------------------------------------------------------------------
const MODOS_PESO: { value: ModoPeso; label: string }[] = [
  { value: 'distancias', label: 'Distancias y métricas (Floyd)' },
  { value: 'circuitos', label: 'Circuitos simples' },
  { value: 'circuitosFundamentales', label: 'Circuitos fundamentales (Kruskal, no dirigido)' },
  { value: 'cortes', label: 'Conjuntos de corte (no dirigido)' },
  { value: 'cortesFundamentales', label: 'Conjuntos de corte fundamentales (no dirigido)' },
]

const GRAFO_PESO_INICIAL_EDITOR: EditorGrafo = {
  vertices: ['A', 'B', 'C', 'D'],
  aristas: [
    { id: 'a', inicio: 'A', fin: 'B', peso: 3 },
    { id: 'b', inicio: 'B', fin: 'C', peso: 1 },
    { id: 'c', inicio: 'C', fin: 'D', peso: 4 },
    { id: 'd', inicio: 'A', fin: 'D', peso: 2 },
    { id: 'e', inicio: 'A', fin: 'C', peso: 5 },
  ],
}

const POSICIONES_PESO_INICIAL: Posiciones = {
  A: { x: 80, y: 60 },
  B: { x: 280, y: 60 },
  C: { x: 280, y: 220 },
  D: { x: 80, y: 220 },
}

function ConPesoPanel({ onMensaje }: { onMensaje: (m: Mensaje) => void }) {
  const [grafo, setGrafo] = useState<EditorGrafo>(GRAFO_PESO_INICIAL_EDITOR)
  const [posiciones, setPosiciones] = useState<Posiciones>(POSICIONES_PESO_INICIAL)
  const [dirigido, setDirigido] = useState<boolean>(false)
  const [modo, setModo] = useState<ModoPeso>('distancias')
  const [resultado, setResultado] = useState<SalidaMatriz | null>(null)

  const handleChange = (g: EditorGrafo) => {
    setGrafo(g)
    setResultado(null)
    onMensaje(null)
  }

  const toggleDirigido = (nuevoDirigido: boolean) => {
    setDirigido(nuevoDirigido)
    setResultado(null)
    onMensaje(null)
  }

  // Mapeo EditorGrafo -> GrafoPeso
  const grafoPeso = useMemo<GrafoPeso>(() => {
    return {
      vertices: grafo.vertices,
      aristas: grafo.aristas.map((a) => ({
        inicio: a.inicio,
        fin: a.fin,
        peso: a.peso ?? 1,
        etiqueta: a.id,
      })),
      dirigido,
    }
  }, [grafo, dirigido])

  const notacion = useMemo(() => notacionPeso(grafoPeso), [grafoPeso])

  const calcular = () => {
    try {
      const res = calcularMatrizPeso(grafoPeso, modo)
      setResultado(res)
      onMensaje(null)
    } catch (e) {
      setResultado(null)
      onMensaje({ tipo: 'warning', texto: (e as Error).message })
    }
  }

  const limpiar = () => {
    setGrafo({ vertices: [], aristas: [] })
    setPosiciones({})
    setResultado(null)
    onMensaje(null)
  }

  const cargarEjemplo = () => {
    setGrafo(GRAFO_PESO_INICIAL_EDITOR)
    setPosiciones(POSICIONES_PESO_INICIAL)
    setResultado(null)
    onMensaje(null)
  }

  return (
    <Grid container spacing={3}>
      <Grid size={{ xs: 12, md: 6 }}>
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1.5 }}>
              Construcción manual del Grafo con Peso
            </Typography>
            <InteractiveDirectedGraphEditor
              grafo={grafo}
              onChange={handleChange}
              onError={(texto) => onMensaje({ tipo: 'warning', texto })}
              posiciones={posiciones}
              onPosiciones={setPosiciones}
              dirigido={dirigido}
              ponderado
              siguienteArista={(aristas) => siguienteEtiqueta(aristas.map((a) => a.id))}
              height={380}
            />
            <ArchivosGrafo
              origen="matrices-con-peso"
              entradas={[{ grafo, posiciones, dirigido, ponderado: true }]}
              destino={{ dirigido: 'cualquiera', ponderado: true }}
              onCargar={([entrada]) => {
                handleChange(entrada.grafo)
                setPosiciones(entrada.posiciones)
                setDirigido(entrada.dirigido)
              }}
            />
            <Box sx={{ mt: 2 }}>
              <NotacionBox titulo="Grafo con peso G" s={notacion.s} a={notacion.a} donde={notacion.donde} />
            </Box>
          </CardContent>
        </Card>
      </Grid>

      <Grid size={{ xs: 12, md: 6 }}>
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1.5 }}>
              Configuración y Cálculo
            </Typography>

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 1.5, alignItems: { sm: 'center' } }}>
              <FormControl size="small" fullWidth>
                <InputLabel>Modo de análisis</InputLabel>
                <Select
                  label="Modo de análisis"
                  value={modo}
                  onChange={(e) => {
                    setModo(e.target.value as ModoPeso)
                    setResultado(null)
                  }}
                >
                  {MODOS_PESO.map((m) => (
                    <MenuItem key={m.value} value={m.value}>
                      {m.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <FormControlLabel
                control={
                  <Switch
                    checked={dirigido}
                    onChange={(e) => toggleDirigido(e.target.checked)}
                    color="primary"
                  />
                }
                label={dirigido ? 'Dirigido' : 'No dirigido'}
                sx={{ whiteSpace: 'nowrap' }}
              />
            </Stack>

            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              {DESCRIPCION_PESO[modo]}
            </Typography>

            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <Button
                variant="contained"
                color="primary"
                startIcon={<PlayArrowIcon />}
                onClick={calcular}
              >
                Calcular
              </Button>
              <Button
                variant="outlined"
                color="warning"
                startIcon={<RestartAltIcon />}
                onClick={limpiar}
              >
                Limpiar
              </Button>
              <Button
                variant="text"
                size="small"
                onClick={cargarEjemplo}
                sx={{ ml: 'auto !important' }}
              >
                Cargar ejemplo
              </Button>
            </Stack>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>
              Resultado
            </Typography>

            {resultado ? (
              <ResultadoMatrices resultado={resultado} grafo={grafo} posiciones={posiciones} dirigido={dirigido} tipo={modo === 'distancias' ? 'distancias' : 'otros'} />
            ) : (
              <Typography variant="body2" color="text.secondary">
                Configure el grafo y pulse «Calcular» para obtener las matrices y propiedades métricas.
              </Typography>
            )}
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  )
}

// ---------------------------------------------------------------------------
// Sub-vista 2: Grafos SIN peso
// ---------------------------------------------------------------------------
const GRAFO_SIMPLE_INICIAL_EDITOR: EditorGrafo = {
  vertices: ['A', 'B', 'C', 'D'],
  aristas: [
    { id: 'a', inicio: 'A', fin: 'B' },
    { id: 'b', inicio: 'B', fin: 'C' },
    { id: 'c', inicio: 'C', fin: 'D' },
    { id: 'd', inicio: 'A', fin: 'D' },
  ],
}

const POSICIONES_SIMPLE_INICIAL: Posiciones = {
  A: { x: 80, y: 60 },
  B: { x: 280, y: 60 },
  C: { x: 280, y: 220 },
  D: { x: 80, y: 220 },
}

function SinPesoPanel({ onMensaje }: { onMensaje: (m: Mensaje) => void }) {
  const [grafo, setGrafo] = useState<EditorGrafo>(GRAFO_SIMPLE_INICIAL_EDITOR)
  const [posiciones, setPosiciones] = useState<Posiciones>(POSICIONES_SIMPLE_INICIAL)
  const [dirigido, setDirigido] = useState<boolean>(false)
  const [resultado, setResultado] = useState<SalidaMatriz | null>(null)

  const handleChange = (g: EditorGrafo) => {
    setGrafo(g)
    setResultado(null)
    onMensaje(null)
  }

  const toggleDirigido = (nuevoDirigido: boolean) => {
    setDirigido(nuevoDirigido)
    setResultado(null)
    onMensaje(null)
  }

  // Mapeo EditorGrafo -> GrafoSimple
  const grafoSimple = useMemo<GrafoSimple>(() => {
    return {
      vertices: grafo.vertices,
      aristas: grafo.aristas.map((a) => ({
        inicio: a.inicio,
        fin: a.fin,
        etiqueta: a.id,
      })),
      dirigido,
    }
  }, [grafo, dirigido])

  const notacion = useMemo(() => notacionSimple(grafoSimple), [grafoSimple])

  const calcular = () => {
    try {
      const res = calcularMatrizSimple(grafoSimple, 'incidencia')
      setResultado(res)
      onMensaje(null)
    } catch (e) {
      setResultado(null)
      onMensaje({ tipo: 'warning', texto: (e as Error).message })
    }
  }

  const limpiar = () => {
    setGrafo({ vertices: [], aristas: [] })
    setPosiciones({})
    setResultado(null)
    onMensaje(null)
  }

  const cargarEjemplo = () => {
    setGrafo(GRAFO_SIMPLE_INICIAL_EDITOR)
    setPosiciones(POSICIONES_SIMPLE_INICIAL)
    setResultado(null)
    onMensaje(null)
  }

  return (
    <Grid container spacing={3}>
      <Grid size={{ xs: 12, md: 6 }}>
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1.5 }}>
              Construcción manual del Grafo Simple
            </Typography>
            <InteractiveDirectedGraphEditor
              grafo={grafo}
              onChange={handleChange}
              onError={(texto) => onMensaje({ tipo: 'warning', texto })}
              posiciones={posiciones}
              onPosiciones={setPosiciones}
              dirigido={dirigido}
              ponderado={false}
              siguienteArista={(aristas) => siguienteEtiqueta(aristas.map((a) => a.id))}
              height={380}
            />
            <ArchivosGrafo
              origen="matrices-sin-peso"
              entradas={[{ grafo, posiciones, dirigido, ponderado: false }]}
              destino={{ dirigido: 'cualquiera', ponderado: false }}
              onCargar={([entrada]) => {
                handleChange(entrada.grafo)
                setPosiciones(entrada.posiciones)
                setDirigido(entrada.dirigido)
              }}
            />
            <Box sx={{ mt: 2 }}>
              <NotacionBox titulo="Grafo simple G" s={notacion.s} a={notacion.a} donde={notacion.donde} />
            </Box>
          </CardContent>
        </Card>
      </Grid>

      <Grid size={{ xs: 12, md: 6 }}>
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1.5 }}>
              Configuración y Cálculo
            </Typography>

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 1.5, alignItems: { sm: 'center' } }}>
              <FormControlLabel
                control={
                  <Switch
                    checked={dirigido}
                    onChange={(e) => toggleDirigido(e.target.checked)}
                    color="primary"
                  />
                }
                label={dirigido ? 'Dirigido' : 'No dirigido'}
                sx={{ whiteSpace: 'nowrap' }}
              />
            </Stack>

            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              {DESCRIPCION_SIMPLE.incidencia}
            </Typography>

            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <Button
                variant="contained"
                color="primary"
                startIcon={<PlayArrowIcon />}
                onClick={calcular}
              >
                Calcular
              </Button>
              <Button
                variant="outlined"
                color="warning"
                startIcon={<RestartAltIcon />}
                onClick={limpiar}
              >
                Limpiar
              </Button>
              <Button
                variant="text"
                size="small"
                onClick={cargarEjemplo}
                sx={{ ml: 'auto !important' }}
              >
                Cargar ejemplo
              </Button>
            </Stack>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>
              Resultado
            </Typography>

            {resultado ? (
              <ResultadoMatrices resultado={resultado} grafo={grafo} posiciones={posiciones} dirigido={dirigido} tipo="incidencia" />
            ) : (
              <Typography variant="body2" color="text.secondary">
                Configure el grafo y pulse «Calcular» para obtener las matrices.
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
export interface MatricesViewProps {
  onVolver: () => void
}

export const MatricesView: React.FC<MatricesViewProps> = ({ onVolver }) => {
  const [tab, setTab] = useState<'peso' | 'simple'>('peso')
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
          Matrices de Grafos
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Construye el grafo y analiza sus matrices de distancias mínimas (Floyd), circuitos, cortes e incidencia.
        </Typography>
      </Box>

      <Stack direction="row" spacing={1} sx={{ mb: 3 }}>
        <Button
          variant={tab === 'peso' ? 'contained' : 'outlined'}
          color="primary"
          onClick={() => {
            setTab('peso')
            setMensaje(null)
          }}
        >
          Con peso
        </Button>
        <Button
          variant={tab === 'simple' ? 'contained' : 'outlined'}
          color="primary"
          onClick={() => {
            setTab('simple')
            setMensaje(null)
          }}
        >
          Sin peso
        </Button>
      </Stack>

      {mensaje && (
        <Alert severity={mensaje.tipo} sx={{ mb: 2 }} onClose={() => setMensaje(null)}>
          {mensaje.texto}
        </Alert>
      )}

      {tab === 'peso' ? <ConPesoPanel onMensaje={setMensaje} /> : <SinPesoPanel onMensaje={setMensaje} />}
    </Container>
  )
}

export default MatricesView
