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
import ArchivosGrafo from '../../components/grafos/ArchivosGrafo'
import { aGrafoEditor, aGrafoOperaciones } from '../../algorithms/grafosPersistencia'
import React, { useId, useMemo, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Collapse,
  Container,
  Divider,
  Grid,
  IconButton,
  Popover,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import FilterListIcon from '@mui/icons-material/FilterList'
import PlayArrowIcon from '@mui/icons-material/PlayArrow'
import RestartAltIcon from '@mui/icons-material/RestartAlt'
import { GraphCanvas } from '../../components/grafos/GraphCanvas'
import { InteractiveGraphEditor } from '../../components/grafos/InteractiveGraphEditor'
import { notacionConjuntos, type Arista, type Grafo } from '../../algorithms/grafosOperaciones'
import {
  analizarDominancia,
  analizarIndependencia,
  analizarPareamiento,
  verificarPresupuesto,
} from '../../algorithms/grafosConjuntos'
import type { Posiciones } from '../../components/grafos/InteractiveDirectedGraphEditor'

type Mensaje = { tipo: 'success' | 'warning' | 'error' | 'info'; texto: string } | null
type Tema = 'independencia' | 'dominancia' | 'pareamiento'

/** Estado persistente por pestaña. */
interface EstadoTema {
  grafo: Grafo
  posiciones: Posiciones
  aplicado: Grafo | null
  seleccion?: SeleccionConjunto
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
type SeleccionConjunto = { id: string; elementos: ElementoConjunto[] }
type ControlesConjunto = { seleccionado?: string; onSeleccionar: (seleccion: SeleccionConjunto) => void }
type ResultadoProps = ControlesConjunto & { grafo: Grafo }

function ListaConjuntos({ prefijo, items, indices, seleccionado, onSeleccionar }: ControlesConjunto & {
  prefijo: string
  items: ElementoConjunto[][]
  indices?: number[]
}) {
  const [paginaActual, setPagina] = useState(0)
  const total = indices?.length ?? items.length
  const pagina = Math.min(paginaActual, Math.max(0, Math.ceil(total / 25) - 1))
  const inicio = pagina * 25
  const fin = Math.min(inicio + 25, total)
  return (
    <Stack spacing={0.3} sx={{ mt: 0.5 }}>
      <Box sx={{ maxHeight: 200, overflowY: 'auto' }}>
        {Array.from({ length: fin - inicio }, (_, i) => {
          const indice = indices?.[inicio + i] ?? inicio + i
          const elementos = items[indice]
          const numero = indice + 1
          const id = `${prefijo}-${numero}`
          const activo = seleccionado === id
          return (
            <Button
              key={id}
              size="small"
              variant={activo ? 'contained' : 'text'}
              aria-pressed={activo}
              onClick={() => onSeleccionar({ id, elementos })}
              fullWidth
              sx={{ justifyContent: 'flex-start', textAlign: 'left', textTransform: 'none', fontFamily: 'var(--font-mono)', overflowWrap: 'anywhere' }}
            >
              <span>{prefijo}{items.length > 1 ? <sub>{numero}</sub> : null} = {
                typeof elementos[0] === 'string' ? fmtVertices(elementos as string[]) : fmtAristas(elementos as Arista[])
              }</span>
            </Button>
          )
        })}
      </Box>
      {total > 25 && (
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <Button size="small" disabled={!pagina} onClick={() => setPagina(pagina - 1)}>Anterior</Button>
          <Typography variant="caption">{inicio + 1}–{fin} de {total}</Typography>
          <Button size="small" disabled={fin === total} onClick={() => setPagina(pagina + 1)}>Siguiente</Button>
        </Stack>
      )}
    </Stack>
  )
}

function FiltroConjuntos({ prefijo, items, ...controles }: ControlesConjunto & {
  prefijo: string
  items: ElementoConjunto[][]
}) {
  const [tamano, setTamano] = useState('')
  const id = useId()
  const porTamano = useMemo(() => {
    const grupos = new Map<number, number[]>()
    items.forEach((elementos, indice) => {
      const grupo = grupos.get(elementos.length)
      if (grupo) grupo.push(indice)
      else grupos.set(elementos.length, [indice])
    })
    return grupos
  }, [items])
  const tamanos = [...porTamano.keys()].sort((a, b) => a - b)
  const valor = tamanos.length === 1 ? String(tamanos[0]) : porTamano.has(Number(tamano)) ? tamano : ''
  const indices = valor === '' ? undefined : porTamano.get(Number(valor))

  return (
    <Stack spacing={1}>
      <TextField
        id={id}
        select
        fullWidth
        size="small"
        label="Tamaño del conjunto"
        value={valor}
        onChange={(event) => setTamano(event.target.value)}
        slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
      >
        {tamanos.length > 1 && <option value="">Elige un tamaño</option>}
        {tamanos.map((cantidad) => <option key={cantidad} value={cantidad}>{cantidad}</option>)}
      </TextField>
      {indices && <ListaConjuntos key={valor} prefijo={prefijo} items={items} indices={indices} {...controles} />}
    </Stack>
  )
}

function SeccionResultado({ titulo, children, filtro }: {
  titulo: string
  children: React.ReactNode
  filtro?: (cerrar: () => void) => React.ReactNode
}) {
  const [abierta, setAbierta] = useState(false)
  const [ancla, setAncla] = useState<HTMLButtonElement | null>(null)
  const id = useId()
  return (
    <Box sx={{ mb: 0.5 }}>
      <Stack direction="row" sx={{ alignItems: 'center' }}>
        <Button
          size="small"
          endIcon={<ExpandMoreIcon sx={{ transform: abierta ? 'rotate(180deg)' : undefined }} />}
          aria-expanded={abierta}
          aria-controls={abierta ? id : undefined}
          onClick={() => setAbierta(!abierta)}
          sx={{ flex: 1, justifyContent: 'space-between', textAlign: 'left', textTransform: 'none' }}
        >
          {titulo}
        </Button>
        {filtro && (
          <Tooltip title={`Filtrar por tamaño · ${titulo}`}>
            <IconButton
              size="small"
              aria-label={`Filtrar por tamaño · ${titulo}`}
              aria-haspopup="dialog"
              aria-expanded={Boolean(ancla)}
              onClick={(event) => setAncla(event.currentTarget)}
            >
              <FilterListIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        )}
      </Stack>
      <Collapse in={abierta} unmountOnExit>
        <Box id={id} sx={{ px: 1 }}>{children}</Box>
      </Collapse>
      {filtro && (
        <Popover
          open={Boolean(ancla)}
          anchorEl={ancla}
          onClose={() => setAncla(null)}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          transformOrigin={{ vertical: 'top', horizontal: 'right' }}
          slotProps={{ paper: { role: 'dialog', 'aria-label': `Elegir conjunto · ${titulo}`, sx: { p: 1.5, width: 360 } } }}
        >
          {ancla && filtro(() => setAncla(null))}
        </Popover>
      )}
    </Box>
  )
}

function GrupoConjuntos({ titulo, prefijo, items, seleccionado, onSeleccionar, sinConjuntos = 'Sin conjuntos.' }: ControlesConjunto & {
  titulo: string
  prefijo: string
  items: ElementoConjunto[][]
  sinConjuntos?: string
}) {
  return (
    <SeccionResultado
      titulo={titulo}
      filtro={items.length ? (cerrar) => (
        <FiltroConjuntos prefijo={prefijo} items={items} seleccionado={seleccionado} onSeleccionar={(seleccion) => {
          onSeleccionar(seleccion)
          cerrar()
        }} />
      ) : undefined}
    >
      {items.length ? (
        <ListaConjuntos prefijo={prefijo} items={items} seleccionado={seleccionado} onSeleccionar={onSeleccionar} />
      ) : (
        <Typography variant="body2" color="text.secondary">{sinConjuntos}</Typography>
      )}
    </SeccionResultado>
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
function ResultadoIndependencia({ grafo, ...controles }: ResultadoProps) {
  const r = useMemo(() => analizarIndependencia(grafo), [grafo])
  return (
    <Box>
      <GrupoConjuntos titulo="Conjuntos independientes (vértices)" prefijo="C" items={r.vertices.todos} {...controles} />
      <GrupoConjuntos titulo={`Número de independencia: ${r.vertices.numeroIndependencia} · Conjuntos independientes de mayor tamaño`} prefijo="Cmax" items={r.vertices.maximos} {...controles} />
      <GrupoConjuntos titulo="Conjuntos independientes maximales" prefijo="Cmaxi" items={r.vertices.maximales} {...controles} />

      <Divider sx={{ my: 1.5 }} />

      <GrupoConjuntos titulo="Conjuntos independientes (aristas / pareamientos)" prefijo="M" items={r.aristas.todos} {...controles} />
      <GrupoConjuntos titulo={`Número de pareamiento: ${r.aristas.numeroPareamiento} · Pareamientos máximos`} prefijo="Mmax" items={r.aristas.maximos} {...controles} />
      <GrupoConjuntos titulo="Pareamientos maximales" prefijo="Mmaxi" items={r.aristas.maximales} {...controles} />
    </Box>
  )
}

function ResultadoDominancia({ grafo, ...controles }: ResultadoProps) {
  const r = useMemo(() => analizarDominancia(grafo), [grafo])
  return (
    <Box>
      <GrupoConjuntos titulo="Conjuntos dominantes" prefijo="Cd" items={r.dominantes} {...controles} />
      <GrupoConjuntos titulo={`Número de dominación: ${r.numeroDominacion} · Conjuntos dominantes mínimos`} prefijo="Cdmin" items={r.minimos} {...controles} />
      <GrupoConjuntos titulo="Conjuntos dominantes independientes" prefijo="Cdind" items={r.independientes} {...controles} />
      <GrupoConjuntos titulo="Conjuntos dominantes conexos" prefijo="Cdcon" items={r.conexos} {...controles} />
      <GrupoConjuntos titulo="Conjunto dominante máximo" prefijo="Cdmax" items={[r.maximo]} {...controles} />
    </Box>
  )
}

function ResultadoPareamiento({ grafo, ...controles }: ResultadoProps) {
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
      <GrupoConjuntos titulo="Pareamientos posibles" prefijo="M" items={r.todos} {...controles} />
      <GrupoConjuntos titulo={`Tamaño máximo de pareamiento: ${r.tamanoMaximo} · Pareamientos máximos`} prefijo="Mmax" items={r.maximos} {...controles} />
      <GrupoConjuntos titulo="Pareamientos maximales" prefijo="Mmaxi" items={r.maximales} {...controles} />
      <GrupoConjuntos
        titulo="Pareamientos perfectos"
        prefijo="Mperf"
        items={r.perfectos}
        sinConjuntos="No existe pareamiento perfecto."
        {...controles}
      />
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
  const resaltar = (seleccion: SeleccionConjunto) => {
    onEstado((prev) => ({ ...prev, seleccion }))
  }
  const elementos = estado.seleccion?.elementos ?? []

  const handleChange = (g: Grafo) => {
    onEstado((prev) => ({ ...prev, grafo: g, aplicado: null, seleccion: undefined }))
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
    onEstado((prev) => ({ ...prev, aplicado: clonarGrafo(prev.grafo), seleccion: undefined }))
    onMensaje({ tipo: 'success', texto: 'Cálculo completado.' })
  }

  const limpiar = () => {
    onEstado(() => estadoInicial())
    onMensaje(null)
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
            <ArchivosGrafo
              origen={`conjuntos-${tema}`}
              entradas={[{ grafo: aGrafoEditor(estado.grafo), posiciones: estado.posiciones, dirigido: false, ponderado: false }]}
              destino={{ dirigido: false, ponderado: false }}
              onCargar={([entrada]) => {
                onEstado(() => ({ grafo: aGrafoOperaciones(entrada.grafo), posiciones: entrada.posiciones, aplicado: null }))
                onMensaje(null)
              }}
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
                <GraphCanvas
                  grafo={estado.aplicado}
                  posiciones={estado.posiciones}
                  height={240}
                  coloresVertices={new Map(elementos.flatMap(e =>
                    (typeof e === 'string' ? [e] : [e.inicio, e.fin]).map(v => [v, '#0B8043'] as const)))}
                  coloresAristas={new Map(elementos.flatMap(e => typeof e === 'string' ? [] : [[e.nombre, '#0B8043'] as const]))}
                />
                {estado.seleccion && (
                  <Chip
                    sx={{ my: 1 }}
                    label={estado.seleccion.id}
                    onDelete={() => onEstado((prev) => ({ ...prev, seleccion: undefined }))}
                  />
                )}
                {tema === 'independencia' && <ResultadoIndependencia grafo={estado.aplicado} seleccionado={estado.seleccion?.id} onSeleccionar={resaltar} />}
                {tema === 'dominancia' && <ResultadoDominancia grafo={estado.aplicado} seleccionado={estado.seleccion?.id} onSeleccionar={resaltar} />}
                {tema === 'pareamiento' && <ResultadoPareamiento grafo={estado.aplicado} seleccionado={estado.seleccion?.id} onSeleccionar={resaltar} />}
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
