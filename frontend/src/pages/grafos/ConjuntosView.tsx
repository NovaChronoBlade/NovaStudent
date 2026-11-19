/**
 * ConjuntosView — Tema "Conjuntos" del Módulo de Grafos.
 *
 * Sub-vistas (sobre grafos NO dirigidos y sin peso):
 *   - Independencia: conjuntos independientes de vértices y de aristas
 *     (número de independencia, número de pareamiento, maximales).
 *   - Dominancia: conjuntos dominantes, número de dominación, dominantes
 *     mínimos / independientes / conexos y el dominante máximo.
 *   - Pareamiento: pareamientos posibles, máximos, maximales y perfectos.
 *
 * Construcción del grafo de forma MANUAL sobre el lienzo (estándar de la app):
 * clic para crear vértice, arrastrar para unir, clic derecho para editar. La
 * lógica vive en `../../algorithms/grafosConjuntos.ts` (pura, sin UI).
 *
 * El estado de cada pestaña (grafo, posiciones y resultado) se mantiene de
 * forma independiente al cambiar de tema. Guardar/Cargar usan el mismo JSON
 * `conjuntos_grafo` del prototipo de camilo. La enumeración es exponencial, por
 * lo que «Calcular» valida un presupuesto de búsqueda antes de ejecutarse.
 */
import React, { useMemo, useRef, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  Divider,
  Grid,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import PlayArrowIcon from '@mui/icons-material/PlayArrow'
import RestartAltIcon from '@mui/icons-material/RestartAlt'
import SaveIcon from '@mui/icons-material/Save'
import FileUploadIcon from '@mui/icons-material/FileUpload'
import { GraphCanvas } from '../../components/grafos/GraphCanvas'
import { InteractiveGraphEditor } from '../../components/grafos/InteractiveGraphEditor'
import { notacionConjuntos, type Arista, type Grafo } from '../../algorithms/grafosOperaciones'
import {
  analizarDominancia,
  analizarIndependencia,
  analizarPareamiento,
  verificarPresupuesto,
} from '../../algorithms/grafosConjuntos'
import {
  descargarArchivoConjuntos,
  leerArchivoConjuntos,
  type Posiciones,
} from '../../algorithms/conjuntosPersistencia'

type Mensaje = { tipo: 'success' | 'warning' | 'error' | 'info'; texto: string } | null
type Tema = 'independencia' | 'dominancia' | 'pareamiento'

/** Estado persistente por pestaña. */
interface EstadoTema {
  grafo: Grafo
  posiciones: Posiciones
  aplicado: Grafo | null
}

const TEMAS: { id: Tema; label: string }[] = [
  { id: 'independencia', label: 'Independencia' },
  { id: 'dominancia', label: 'Dominancia' },
  { id: 'pareamiento', label: 'Pareamiento' },
]

function estadoInicial(): EstadoTema {
  return { grafo: { vertices: [], aristas: [] }, posiciones: {}, aplicado: null }
}

function clonarGrafo(g: Grafo): Grafo {
  return { vertices: [...g.vertices], aristas: g.aristas.map((a) => ({ ...a })) }
}

// Formateadores de conjuntos --------------------------------------------------
function fmtVertices(set: string[]): string {
  return set.length ? `{${set.join(', ')}}` : '∅'
}

function fmtAristas(set: Arista[]): string {
  return set.length ? `{${set.map((e) => `(${e.inicio}, ${e.fin})`).join(', ')}}` : '∅'
}

// Lista de conjuntos con etiqueta tipo C₁, C₂... ------------------------------
type ElementoConjunto = string | Arista
type SeleccionarConjunto = (elementos: ElementoConjunto[]) => void
type ResultadoProps = { grafo: Grafo; onSeleccionar: SeleccionarConjunto }

function ListaConjuntos({ prefijo, items, onSeleccionar }: {
  prefijo: string
  items: ElementoConjunto[][]
  onSeleccionar: SeleccionarConjunto
}) {
  const [pagina, setPagina] = useState(0)
  const inicio = pagina * 25
  if (!items.length) {
    return (
      <Typography variant="body2" color="text.secondary">
        Sin conjuntos.
      </Typography>
    )
  }
  return (
    <Stack spacing={0.3} sx={{ mt: 0.5 }}>
      {items.slice(inicio, inicio + 25).map((elementos, i) => (
        <Button key={inicio + i} size="small" onClick={() => onSeleccionar(elementos)}
          sx={{ justifyContent: 'flex-start', textAlign: 'left', textTransform: 'none', fontFamily: 'var(--font-mono)' }}>
          <span>{prefijo}{items.length > 1 ? <sub>{inicio + i + 1}</sub> : null} = {
            typeof elementos[0] === 'string' ? fmtVertices(elementos as string[]) : fmtAristas(elementos as Arista[])
          }</span>
        </Button>
      ))}
      {items.length > 25 && (
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <Button size="small" disabled={!pagina} onClick={() => setPagina(pagina - 1)}>Anterior</Button>
          <Typography variant="caption">{inicio + 1}–{Math.min(inicio + 25, items.length)} de {items.length}</Typography>
          <Button size="small" disabled={inicio + 25 >= items.length} onClick={() => setPagina(pagina + 1)}>Siguiente</Button>
        </Stack>
      )}
    </Stack>
  )
}

function SeccionResultado({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <Box sx={{ mb: 1.5 }}>
      <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>
        {titulo}
      </Typography>
      {children}
    </Box>
  )
}

// Notación G = (S, A) ---------------------------------------------------------
function NotacionGrafo({ grafo }: { grafo: Grafo }) {
  const n = notacionConjuntos(grafo, 'G')
  return (
    <Box
      sx={{
        p: 1.5,
        mb: 1.5,
        borderRadius: 2,
        border: '1px solid',
        borderColor: 'divider',
        bgcolor: 'action.hover',
        fontFamily: 'var(--font-mono)',
      }}
    >
      <Typography variant="body2" sx={{ fontFamily: 'inherit' }}>
        G = (S, A)
      </Typography>
      <Typography variant="body2" sx={{ fontFamily: 'inherit' }}>
        S = {n.s || '{}'}
      </Typography>
      <Typography variant="body2" sx={{ fontFamily: 'inherit' }}>
        A = {n.a || '{}'}
      </Typography>
    </Box>
  )
}

// ---------------------------------------------------------------------------
// Resultado por tema
// ---------------------------------------------------------------------------
function ResultadoIndependencia({ grafo, onSeleccionar }: ResultadoProps) {
  const r = useMemo(() => analizarIndependencia(grafo), [grafo])
  return (
    <Box>
      <SeccionResultado titulo="Conjuntos independientes (vértices)">
        <ListaConjuntos prefijo="C" items={r.vertices.todos} onSeleccionar={onSeleccionar} />
      </SeccionResultado>
      <SeccionResultado titulo={`Número de independencia: ${r.vertices.numeroIndependencia}`}>
        <Typography variant="caption" color="text.secondary">
          Conjuntos independientes de mayor tamaño
        </Typography>
        <ListaConjuntos prefijo="Cmax" items={r.vertices.maximos} onSeleccionar={onSeleccionar} />
      </SeccionResultado>
      <SeccionResultado titulo="Conjuntos independientes maximales">
        <ListaConjuntos prefijo="Cmaxi" items={r.vertices.maximales} onSeleccionar={onSeleccionar} />
      </SeccionResultado>

      <Divider sx={{ my: 1.5 }} />

      <SeccionResultado titulo="Conjuntos independientes (aristas / pareamientos)">
        <ListaConjuntos prefijo="M" items={r.aristas.todos} onSeleccionar={onSeleccionar} />
      </SeccionResultado>
      <SeccionResultado titulo={`Número de pareamiento: ${r.aristas.numeroPareamiento}`}>
        <Typography variant="caption" color="text.secondary">
          Pareamientos máximos
        </Typography>
        <ListaConjuntos prefijo="Mmax" items={r.aristas.maximos} onSeleccionar={onSeleccionar} />
      </SeccionResultado>
      <SeccionResultado titulo="Pareamientos maximales">
        <ListaConjuntos prefijo="Mmaxi" items={r.aristas.maximales} onSeleccionar={onSeleccionar} />
      </SeccionResultado>
    </Box>
  )
}

function ResultadoDominancia({ grafo, onSeleccionar }: ResultadoProps) {
  const r = useMemo(() => analizarDominancia(grafo), [grafo])
  return (
    <Box>
      <SeccionResultado titulo="Conjuntos dominantes">
        <ListaConjuntos prefijo="Cd" items={r.dominantes} onSeleccionar={onSeleccionar} />
      </SeccionResultado>
      <SeccionResultado titulo={`Número de dominación: ${r.numeroDominacion}`}>
        <Typography variant="caption" color="text.secondary">
          Conjuntos dominantes mínimos
        </Typography>
        <ListaConjuntos prefijo="Cdmin" items={r.minimos} onSeleccionar={onSeleccionar} />
      </SeccionResultado>
      <SeccionResultado titulo="Conjuntos dominantes independientes">
        <ListaConjuntos prefijo="Cdind" items={r.independientes} onSeleccionar={onSeleccionar} />
      </SeccionResultado>
      <SeccionResultado titulo="Conjuntos dominantes conexos">
        <ListaConjuntos prefijo="Cdcon" items={r.conexos} onSeleccionar={onSeleccionar} />
      </SeccionResultado>
      <SeccionResultado titulo="Conjunto dominante máximo">
        <ListaConjuntos prefijo="Cdmax" items={[r.maximo]} onSeleccionar={onSeleccionar} />
      </SeccionResultado>
    </Box>
  )
}

function ResultadoPareamiento({ grafo, onSeleccionar }: ResultadoProps) {
  const r = useMemo(() => analizarPareamiento(grafo), [grafo])
  const saturados = useMemo(() => {
    const s = new Set<string>()
    r.optimo.forEach((e) => {
      s.add(e.inicio)
      s.add(e.fin)
    })
    return [...s]
  }, [r.optimo])

  return (
    <Box>
      <SeccionResultado titulo="Pareamientos posibles">
        <ListaConjuntos prefijo="M" items={r.todos} onSeleccionar={onSeleccionar} />
      </SeccionResultado>
      <SeccionResultado titulo={`Tamaño máximo de pareamiento: ${r.tamanoMaximo}`}>
        <Typography variant="caption" color="text.secondary">
          Pareamientos máximos
        </Typography>
        <ListaConjuntos prefijo="Mmax" items={r.maximos} onSeleccionar={onSeleccionar} />
      </SeccionResultado>
      <SeccionResultado titulo="Pareamientos maximales">
        <ListaConjuntos prefijo="Mmaxi" items={r.maximales} onSeleccionar={onSeleccionar} />
      </SeccionResultado>
      <SeccionResultado titulo="Pareamientos perfectos">
        {r.perfectos.length ? (
          <ListaConjuntos prefijo="Mperf" items={r.perfectos} onSeleccionar={onSeleccionar} />
        ) : (
          <Typography variant="body2" color="text.secondary">
            No existe pareamiento perfecto.
          </Typography>
        )}
      </SeccionResultado>
      {r.optimo.length > 0 && (
        <SeccionResultado titulo="Pareamiento óptimo (vértices saturados)">
          <Stack direction="row" spacing={0.5} sx={{ mt: 0.5, flexWrap: 'wrap', gap: 0.5 }}>
            {saturados.length ? (
              saturados.map((v) => <Chip key={v} label={v} size="small" color="primary" />)
            ) : (
              <Typography variant="body2" color="text.secondary">
                —
              </Typography>
            )}
          </Stack>
        </SeccionResultado>
      )}
    </Box>
  )
}

// ---------------------------------------------------------------------------
// Panel por tema (controlado por el padre para conservar estado entre pestañas)
// ---------------------------------------------------------------------------
interface PanelProps {
  tema: Tema
  estado: EstadoTema
  onEstado: (actualizar: (prev: EstadoTema) => EstadoTema) => void
  onMensaje: (m: Mensaje) => void
}

function PanelConjunto({ tema, estado, onEstado, onMensaje }: PanelProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [seleccion, setSeleccion] = useState<{ grafo: Grafo; elementos: ElementoConjunto[] }>()

  const resaltar: SeleccionarConjunto = elementos => {
    if (estado.aplicado) setSeleccion({ grafo: estado.aplicado, elementos })
  }
  const elementos = seleccion && seleccion.grafo === estado.aplicado ? seleccion.elementos : undefined

  const handleChange = (g: Grafo) => {
    onEstado((prev) => ({ ...prev, grafo: g, aplicado: null }))
  }

  const handlePosiciones = (p: Posiciones) => {
    onEstado((prev) => ({ ...prev, posiciones: p }))
  }

  const aplicar = () => {
    if (!estado.grafo.vertices.length) {
      onMensaje({ tipo: 'warning', texto: 'Ingrese al menos un vértice en el lienzo.' })
      return
    }
    const presupuesto = verificarPresupuesto(estado.grafo)
    if (!presupuesto.ok) {
      onMensaje({ tipo: 'warning', texto: presupuesto.mensaje ?? 'El grafo excede el presupuesto de búsqueda.' })
      return
    }
    onEstado((prev) => ({ ...prev, aplicado: clonarGrafo(prev.grafo) }))
    onMensaje({ tipo: 'success', texto: 'Cálculo completado.' })
  }

  const limpiar = () => {
    onEstado(() => estadoInicial())
    onMensaje(null)
  }

  const guardar = () => {
    if (!estado.grafo.vertices.length) {
      onMensaje({ tipo: 'warning', texto: 'No hay grafo que guardar.' })
      return
    }
    try {
      descargarArchivoConjuntos(estado.grafo, estado.posiciones)
      onMensaje({ tipo: 'success', texto: 'Estructura guardada en archivo .json.' })
    } catch (e) {
      onMensaje({ tipo: 'error', texto: e instanceof Error ? e.message : 'No se pudo guardar.' })
    }
  }

  const abrirSelector = () => inputRef.current?.click()

  const cargar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = '' // permite recargar el mismo archivo
    if (!file) return
    const resultado = await leerArchivoConjuntos(file)
    if (resultado.ok && resultado.datos) {
      const { grafo, posiciones } = resultado.datos
      onEstado(() => ({ grafo, posiciones, aplicado: null }))
      onMensaje({ tipo: 'success', texto: resultado.mensaje })
    } else {
      onMensaje({ tipo: 'error', texto: resultado.mensaje })
    }
  }

  return (
    <Grid container spacing={3}>
      <Grid size={{ xs: 12, md: 7 }}>
        <Card>
          <CardContent>
            <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                Grafo no dirigido
              </Typography>
              <Stack direction="row" spacing={1}>
                <Tooltip title="Guardar estructura en archivo .json">
                  <Button size="small" variant="outlined" startIcon={<SaveIcon />} onClick={guardar}>
                    Guardar
                  </Button>
                </Tooltip>
                <Tooltip title="Cargar estructura desde archivo .json (compatible con camilo)">
                  <Button size="small" variant="outlined" startIcon={<FileUploadIcon />} onClick={abrirSelector}>
                    Cargar
                  </Button>
                </Tooltip>
              </Stack>
            </Stack>
            <InteractiveGraphEditor
              grafo={estado.grafo}
              onChange={handleChange}
              onError={(t) => onMensaje({ tipo: 'warning', texto: t })}
              posiciones={estado.posiciones}
              onPosiciones={handlePosiciones}
              height={360}
            />
            <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
              <Button variant="contained" color="primary" startIcon={<PlayArrowIcon />} onClick={aplicar}>
                Calcular
              </Button>
              <Button variant="outlined" color="warning" startIcon={<RestartAltIcon />} onClick={limpiar}>
                Limpiar
              </Button>
            </Stack>
            <input
              ref={inputRef}
              type="file"
              accept="application/json,.json"
              style={{ display: 'none' }}
              onChange={cargar}
            />
          </CardContent>
        </Card>
      </Grid>

      <Grid size={{ xs: 12, md: 5 }}>
        <Card sx={{ height: '100%' }}>
          <CardContent>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1.5 }}>
              Resultado
            </Typography>
            {estado.aplicado ? (
              <>
                <NotacionGrafo grafo={estado.aplicado} />
                {elementos && (
                  <GraphCanvas
                    grafo={estado.aplicado}
                    height={240}
                    coloresVertices={new Map(elementos.flatMap(e =>
                      (typeof e === 'string' ? [e] : [e.inicio, e.fin]).map(v => [v, '#0B8043'] as const)))}
                    coloresAristas={new Map(elementos.flatMap(e => typeof e === 'string' ? [] : [[e.nombre, '#0B8043'] as const]))}
                  />
                )}
                {tema === 'independencia' && <ResultadoIndependencia grafo={estado.aplicado} onSeleccionar={resaltar} />}
                {tema === 'dominancia' && <ResultadoDominancia grafo={estado.aplicado} onSeleccionar={resaltar} />}
                {tema === 'pareamiento' && <ResultadoPareamiento grafo={estado.aplicado} onSeleccionar={resaltar} />}
              </>
            ) : (
              <Typography variant="body2" color="text.secondary">
                Construya el grafo y pulse «Calcular» para ver el resultado.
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
interface ConjuntosViewProps {
  onVolver: () => void
}

export const ConjuntosView: React.FC<ConjuntosViewProps> = ({ onVolver }) => {
  const [tema, setTema] = useState<Tema>('independencia')
  const [mensaje, setMensaje] = useState<Mensaje>(null)
  // Estado independiente por pestaña: cambiar de tema NO pierde el grafo ni el
  // resultado de las otras pestañas.
  const [estados, setEstados] = useState<Record<Tema, EstadoTema>>({
    independencia: estadoInicial(),
    dominancia: estadoInicial(),
    pareamiento: estadoInicial(),
  })

  const actualizarEstado = (t: Tema) => (actualizar: (prev: EstadoTema) => EstadoTema) => {
    setEstados((prev) => ({ ...prev, [t]: actualizar(prev[t]) }))
  }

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
          Conjuntos en Grafos
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Construye un grafo no dirigido y analiza sus conjuntos de independencia, dominancia y pareamiento.
        </Typography>
      </Box>

      <Stack direction="row" spacing={1} sx={{ mb: 3, flexWrap: 'wrap' }}>
        {TEMAS.map((t) => (
          <Button
            key={t.id}
            variant={tema === t.id ? 'contained' : 'outlined'}
            color="primary"
            onClick={() => {
              setTema(t.id)
              setMensaje(null)
            }}
          >
            {t.label}
          </Button>
        ))}
      </Stack>

      {mensaje && (
        <Alert severity={mensaje.tipo} sx={{ mb: 2 }} onClose={() => setMensaje(null)}>
          {mensaje.texto}
        </Alert>
      )}

      <PanelConjunto
        tema={tema}
        estado={estados[tema]}
        onEstado={actualizarEstado(tema)}
        onMensaje={setMensaje}
      />
    </Container>
  )
}

export default ConjuntosView
