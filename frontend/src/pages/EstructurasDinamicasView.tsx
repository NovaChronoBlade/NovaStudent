/**
 * EstructurasDinamicasView — Hashing Extensible con directorio dinámico.
 * Config → Inserción/Estructura → Operaciones (Buscar / Eliminar).
 * Espejo de ArraySearchView, adaptado a cubetas + directorio.
 */
import React, { useState, useMemo } from 'react'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  Snackbar,
  Stack,
  Tab,
  Tabs,
  TextField,
  Tooltip,
  Typography,
  type AlertColor,
} from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import AddIcon from '@mui/icons-material/Add'
import ShuffleIcon from '@mui/icons-material/Shuffle'
import SearchIcon from '@mui/icons-material/Search'
import DeleteIcon from '@mui/icons-material/Delete'
import SaveIcon from '@mui/icons-material/Save'
import RestoreIcon from '@mui/icons-material/Restore'
import SettingsIcon from '@mui/icons-material/Settings'

import {
  crearEstadoInicial,
  buscarHashDinamico,
  insertarHashDinamico,
  eliminarHashDinamico,
  type ConfigDinamica,
  type EstadoHash,
  type PasoHashDinamico,
  type TipoReduccion,
} from '../algorithms/estructurasDinamicas'
import { SimulationControls } from '../components/shared/SimulationControls'
import { useSimulation } from '../components/shared/useSimulation'

type TabOp = 'buscar' | 'eliminar'

interface Props {
  onVolver: () => void
}

// ─── Historial de inserciones (vista tabla) ───────────────────────────────────

interface FilaHistorial {
  num: number
  clave: number
  doAntes: string        // "x/total=y%" densidad antes
  accion: string         // "No expande" | "Split" | "Duplica"
  n: number              // profGlobal
  hk: number             // H(k) = hash
  cubeta: number         // cubeta destino
  snapshot: { id: number; capacidad: number; registros: number[]; overflow: number[] }[]
}

/** Mini-grid de cubetas al estilo de la imagen */
const MiniCubetasGrid: React.FC<{ snap: FilaHistorial['snapshot']; cubetaActiva: number }> = ({ snap, cubetaActiva }) => {
  const cap = snap[0]?.capacidad ?? 1
  const cols = Array.from({ length: cap }, (_, i) => i)

  return (
    <Box sx={{ display: 'inline-block', border: '1px solid #CBD5E1', borderRadius: 1, overflow: 'hidden', fontSize: 11, fontFamily: 'var(--font-mono)' }}>
      {/* Cabecera de columnas */}
      <Box sx={{ display: 'flex', bgcolor: 'action.hover' }}>
        <Box sx={{ width: 24, borderRight: '1px solid #CBD5E1', borderBottom: '1px solid #CBD5E1' }} />
        {cols.map(c => (
          <Box key={c} sx={{ width: 36, textAlign: 'center', borderRight: '1px solid #CBD5E1', borderBottom: '1px solid #CBD5E1', color: 'text.secondary', py: '1px' }}>
            {c}
          </Box>
        ))}
      </Box>
      {/* Filas por cubeta */}
      {snap.map((c) => {
        const isActive = c.id === cubetaActiva
        return (
          <Box key={c.id}>
            {/* Fila principal */}
            <Box sx={{ display: 'flex', bgcolor: isActive ? 'rgba(0,194,168,0.08)' : 'transparent' }}>
              <Box sx={{
                width: 24, textAlign: 'center', borderRight: '1px solid #CBD5E1', borderBottom: '1px solid #CBD5E1',
                fontWeight: 700, color: isActive ? 'secondary.main' : 'text.secondary',
                bgcolor: isActive ? 'rgba(0,194,168,0.12)' : 'action.hover', py: '2px'
              }}>
                {c.id + 1}
              </Box>
              {cols.map(ci => {
                const val = c.registros[ci]
                return (
                  <Box key={ci} sx={{
                    width: 36, textAlign: 'center',
                    borderRight: '1px solid #CBD5E1', borderBottom: '1px solid #CBD5E1',
                    fontWeight: val !== undefined ? 600 : 400,
                    color: val !== undefined ? 'text.primary' : 'text.disabled',
                    py: '2px',
                  }}>
                    {val !== undefined ? val : ''}
                  </Box>
                )
              })}
            </Box>
            {/* Overflow / colisiones → debajo con fondo ámbar */}
            {c.overflow.length > 0 && (
              <Box sx={{ display: 'flex', bgcolor: 'rgba(245,166,35,0.15)', borderBottom: '1px solid #CBD5E1' }}>
                <Box sx={{ width: 24, borderRight: '1px solid #CBD5E1', bgcolor: 'rgba(245,166,35,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Typography sx={{ fontSize: 9, color: '#B45309', fontWeight: 700 }}>↯</Typography>
                </Box>
                <Box sx={{ display: 'flex', gap: 0.25, alignItems: 'center', px: 0.5, flexWrap: 'wrap' }}>
                  {c.overflow.map((v, i) => (
                    <Box key={i} sx={{
                      bgcolor: '#FEF3C7', border: '1px solid #F5A623',
                      borderRadius: 0.5, px: 0.5, fontSize: 10, fontWeight: 700, color: '#92400E'
                    }}>
                      {v}
                    </Box>
                  ))}
                </Box>
              </Box>
            )}
          </Box>
        )
      })}
    </Box>
  )
}

/** Tabla de historial de inserciones al estilo de la imagen */
const TablaHistorial: React.FC<{ filas: FilaHistorial[] }> = ({ filas }) => {
  if (filas.length === 0) return null

  const colStyle = { px: 1.5, py: 1, borderBottom: '1px solid', borderColor: 'divider', whiteSpace: 'nowrap' as const }
  const headStyle = { ...colStyle, fontWeight: 700, color: 'text.secondary', fontSize: 12, bgcolor: 'action.hover' }

  return (
    <Box sx={{ overflowX: 'auto' }}>
      <Box component="table" sx={{ borderCollapse: 'collapse', width: '100%', fontSize: 13 }}>
        <Box component="thead">
          <Box component="tr">
            {['#', 'Clave', 'D.O. antes', 'Acción', 'n', 'H(k)', 'Cub.', 'Estado de las cubetas'].map(h => (
              <Box component="th" key={h} sx={{ ...headStyle, textAlign: h === 'Estado de las cubetas' ? 'left' : 'center', borderTop: '1px solid', borderRight: '1px solid', borderColor: 'divider' }}>
                {h}
              </Box>
            ))}
          </Box>
        </Box>
        <Box component="tbody">
          {filas.map((f, idx) => (
            <Box component="tr" key={idx} sx={{ '&:hover': { bgcolor: 'action.hover' }, verticalAlign: 'top' }}>
              <Box component="td" sx={{ ...colStyle, textAlign: 'center', borderRight: '1px solid', borderColor: 'divider', color: 'text.secondary' }}>{f.num}</Box>
              <Box component="td" sx={{ ...colStyle, textAlign: 'center', borderRight: '1px solid', borderColor: 'divider', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{f.clave}</Box>
              <Box component="td" sx={{ ...colStyle, textAlign: 'center', borderRight: '1px solid', borderColor: 'divider', fontFamily: 'var(--font-mono)', fontSize: 12 }}>{f.doAntes}</Box>
              <Box component="td" sx={{ ...colStyle, textAlign: 'center', borderRight: '1px solid', borderColor: 'divider', color: f.accion === 'No expande' ? 'text.primary' : f.accion === 'Split' ? '#F5A623' : '#6c5ce7' }}>
                {f.accion}
              </Box>
              <Box component="td" sx={{ ...colStyle, textAlign: 'center', borderRight: '1px solid', borderColor: 'divider', fontFamily: 'var(--font-mono)' }}>{f.n}</Box>
              <Box component="td" sx={{ ...colStyle, textAlign: 'center', borderRight: '1px solid', borderColor: 'divider', fontFamily: 'var(--font-mono)' }}>{f.hk}</Box>
              <Box component="td" sx={{ ...colStyle, textAlign: 'center', borderRight: '1px solid', borderColor: 'divider', fontWeight: 700, color: 'secondary.main' }}>B{f.cubeta}</Box>
              <Box component="td" sx={{ ...colStyle, borderRight: '1px solid', borderColor: 'divider', py: 0.75 }}>
                <MiniCubetasGrid snap={f.snapshot} cubetaActiva={f.cubeta} />
              </Box>
            </Box>
          ))}
        </Box>
      </Box>
    </Box>
  )
}

// ─── Visualizador del Directorio + Cubetas (para animaciones de buscar/eliminar) ──

interface HashVisualizerProps {
  paso: PasoHashDinamico | undefined
  estadoBase: EstadoHash
}

const HashVisualizer: React.FC<HashVisualizerProps> = ({ paso, estadoBase }) => {
  const profGlobal  = paso?.profGlobal  ?? estadoBase.profGlobal
  const directorio  = paso?.directorio  ?? estadoBase.directorio
  const cubetasArr  = paso?.cubetas     ?? Array.from(estadoBase.cubetas.values()).map(c => ({ ...c, registros: [...c.registros] }))

  const faseColor = (cid: number) => {
    if (paso?.cubetaActiva === cid) {
      if (paso.fase === 'coincidencia') return '#10B981'
      if (paso.fase === 'eliminado')    return '#E02424'
      if (paso.fase === 'split')        return '#F5A623'
      if (paso.fase === 'duplicar')     return '#6c5ce7'
      return '#3B82F6'
    }
    return undefined
  }

  return (
    <Box>
      {/* Directorio */}
      <Box sx={{ border: '2px solid', borderColor: 'secondary.main', borderRadius: 2, p: 2, mb: 2, bgcolor: 'background.paper' }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1.5 }}>
          <Typography variant="caption" sx={{ fontWeight: 700, color: 'secondary.main' }}>
            Directorio (d = {profGlobal})
          </Typography>
          <Chip label={`${directorio.length} entradas`} size="small" color="secondary" variant="outlined" sx={{ fontFamily: 'var(--font-mono)', fontSize: 10 }} />
        </Stack>
        <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap' }}>
          {directorio.map((cid, i) => {
            const bitsStr = i.toString(2).padStart(profGlobal, '0')
            const activo  = paso?.dirEntrada === i
            return (
              <Box key={i} sx={{
                display: 'flex', flexDirection: 'column', alignItems: 'center',
                border: `2px solid ${activo ? '#F5A623' : '#CBD5E1'}`,
                bgcolor: activo ? 'rgba(245, 166, 35, 0.12)' : 'background.paper',
                borderRadius: 1, px: 1, py: 0.5, minWidth: 52,
                transition: 'all 0.2s ease',
              }}>
                <Typography sx={{ fontSize: 10, color: 'text.secondary', fontFamily: 'var(--font-mono)' }}>{bitsStr}</Typography>
                <Typography sx={{ fontSize: 12, fontWeight: 700, color: activo ? '#F5A623' : 'primary.main', fontFamily: 'var(--font-mono)' }}>→ C{cid}</Typography>
              </Box>
            )
          })}
        </Box>
      </Box>
      {/* Cubetas */}
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 1.5 }}>
        {cubetasArr.map(c => {
          const color = faseColor(c.id)
          const overflow = c.registros.slice(c.capacidad)
          const visibles = c.registros.slice(0, c.capacidad)
          return (
            <Box key={c.id} sx={{ border: `2px solid ${color ?? '#CBD5E1'}`, borderRadius: 1.5, overflow: 'hidden', transition: 'all 0.3s ease' }}>
              {/* Header cubeta */}
              <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', p: 1, bgcolor: color ? `${color}22` : 'action.hover', borderBottom: '1px solid', borderColor: 'divider' }}>
                <Typography variant="caption" sx={{ fontWeight: 700, color: color ?? 'text.secondary' }}>B{c.id}</Typography>
                <Chip label={`d'=${c.profLocal}`} size="small" sx={{ fontSize: 9, height: 16 }} />
                <Typography variant="caption" sx={{ ml: 'auto !important', color: c.registros.length >= c.capacidad ? 'error.main' : 'text.secondary' }}>
                  {c.registros.length}/{c.capacidad}
                </Typography>
              </Stack>
              {/* Registros dentro de capacidad */}
              <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', p: 1, minHeight: 36 }}>
                {visibles.map((r, idx) => {
                  const isReg = paso?.cubetaActiva === c.id && paso?.registroActivo === idx
                  return (
                    <Box key={idx} sx={{
                      border: `2px solid ${isReg ? (color ?? '#F5A623') : '#94A3B8'}`,
                      bgcolor: isReg ? `${color ?? '#F5A623'}22` : 'action.hover',
                      px: 0.75, py: 0.25, borderRadius: 0.5, fontSize: 12,
                      fontWeight: isReg ? 700 : 400, fontFamily: 'var(--font-mono)',
                      transform: isReg ? 'scale(1.1)' : 'scale(1)', transition: 'all 0.2s ease',
                    }}>
                      {r}
                    </Box>
                  )
                })}
                {Array(Math.max(0, c.capacidad - visibles.length)).fill(null).map((_, i) => (
                  <Box key={`e${i}`} sx={{ border: '1px dashed #CBD5E1', px: 0.75, py: 0.25, borderRadius: 0.5, fontSize: 12, color: 'text.disabled', minWidth: 24, textAlign: 'center' }}>—</Box>
                ))}
              </Box>
              {/* Overflow / colisiones */}
              {overflow.length > 0 && (
                <Box sx={{ bgcolor: 'rgba(245,166,35,0.12)', borderTop: '2px dashed #F5A623', p: 0.75, display: 'flex', gap: 0.5, flexWrap: 'wrap', alignItems: 'center' }}>
                  <Typography sx={{ fontSize: 9, color: '#B45309', fontWeight: 700, mr: 0.25 }}>↯ overflow:</Typography>
                  {overflow.map((r, i) => (
                    <Box key={i} sx={{ bgcolor: '#FEF3C7', border: '1px solid #F5A623', borderRadius: 0.5, px: 0.5, fontSize: 11, fontWeight: 700, color: '#92400E', fontFamily: 'var(--font-mono)' }}>
                      {r}
                    </Box>
                  ))}
                </Box>
              )}
            </Box>
          )
        })}
      </Box>
    </Box>
  )
}

// ─── Vista Principal ─────────────────────────────────────────────────────────

export const EstructurasDinamicasView: React.FC<Props> = ({ onVolver }) => {
  // ── Config
  const [etapa, setEtapa] = useState<'config' | 'estructura'>('config')
  const [cantCubetas,   setCantCubetas]   = useState(4)
  const [regPorCubeta,  setRegPorCubeta]  = useState(3)
  const [tamClave,      setTamClave]      = useState(4)
  const [tipoReduccion, setTipoReduccion] = useState<TipoReduccion>('total')
  const [cfg, setCfg] = useState<ConfigDinamica | null>(null)

  // ── Estado hash
  const [estadoHash, setEstadoHash] = useState<EstadoHash | null>(null)
  // ── Historial de inserciones (para la tabla paso a paso)
  const [historial, setHistorial] = useState<FilaHistorial[]>([])

  // ── Inserción
  const [inputVal,  setInputVal]  = useState('')
  const [insertErr, setInsertErr] = useState('')

  // ── Operaciones
  const [tabOp, setTabOp] = useState<TabOp>('buscar')
  const [opInput, setOpInput] = useState('')

  const [pasosBusqueda,    setPasosBusqueda]    = useState<PasoHashDinamico[]>([])
  const [busquedaActiva,   setBusquedaActiva]   = useState(false)
  const [pasosEliminacion, setPasosEliminacion] = useState<PasoHashDinamico[]>([])
  const [elimActiva,       setElimActiva]        = useState(false)

  const simBusqueda = useSimulation(pasosBusqueda.length    || 1, 1000)
  const simElim     = useSimulation(pasosEliminacion.length || 1, 1000)

  const pasoVizB = pasosBusqueda[simBusqueda.indice]
  const pasoVizE = pasosEliminacion[simElim.indice]
  const pasoViz  = busquedaActiva ? pasoVizB : elimActiva ? pasoVizE : undefined

  // ── Snackbar
  const [snackbar, setSnackbar] = useState<{ open: boolean; msg: string; sev: AlertColor }>({ open: false, msg: '', sev: 'info' })
  const closeSnack = () => setSnackbar(s => ({ ...s, open: false }))
  const showSnack  = (msg: string, sev: AlertColor = 'error') => setSnackbar({ open: true, msg, sev })

  const limpiarAnimaciones = () => {
    setPasosBusqueda([]); setPasosEliminacion([])
    setBusquedaActiva(false); setElimActiva(false)
  }

  const totalRegistros = useMemo(() => {
    if (!estadoHash) return 0
    let t = 0; estadoHash.cubetas.forEach(c => t += c.registros.length); return t
  }, [estadoHash])

  // ────────── HANDLERS ──────────────────────────────────────────────────────

  const handleCrear = () => {
    if (cantCubetas < 2 || cantCubetas > 64) { showSnack('Cubetas: entre 2 y 64.'); return }
    if (regPorCubeta < 1 || regPorCubeta > 20) { showSnack('Registros por cubeta: entre 1 y 20.'); return }
    if (tamClave < 1 || tamClave > 16) { showSnack('Tamaño de clave: entre 1 y 16 bits.'); return }
    const config: ConfigDinamica = { cantidadCubetas: cantCubetas, registrosPorCubeta: regPorCubeta, tamañoClave: tamClave, tipoReduccion }
    setCfg(config)
    setEstadoHash(crearEstadoInicial(config))
    setHistorial([])
    limpiarAnimaciones()
    setEtapa('estructura')
  }

  const handleInsertar = () => {
    const v = Number(inputVal)
    if (!inputVal || isNaN(v) || !Number.isInteger(v) || v < 0) { setInsertErr('Ingresa un entero ≥ 0.'); return }
    if (!estadoHash || !cfg) return
    setInsertErr('')

    // Calcular densidad ANTES de insertar
    let totalAntes = 0; estadoHash.cubetas.forEach(c => totalAntes += c.registros.length)
    const totalSlots = estadoHash.cubetas.size * cfg.registrosPorCubeta
    const doAntes = `${totalAntes}/${totalSlots}=${totalSlots > 0 ? ((totalAntes / totalSlots) * 100).toFixed(1) : '0.0'}%`
    const profAntes = estadoHash.profGlobal

    const { pasos, nuevoEstado } = insertarHashDinamico(estadoHash, v, cfg)
    setEstadoHash(nuevoEstado)
    setInputVal('')
    limpiarAnimaciones()
    const ok = pasos.some(p => p.fase === 'completado')

    if (ok) {
      // Determinar acción: comparar profGlobal antes/después
      const huboSplit     = pasos.some(p => p.fase === 'split')
      const huboDuplicar  = pasos.some(p => p.fase === 'duplicar')
      const accion = huboDuplicar ? 'Duplica' : huboSplit ? 'Split' : 'No expande'

      // H(k) = hash usado (bits del último paso con dirEntrada)
      const pasoHk = [...pasos].reverse().find(p => p.dirEntrada !== null)
      const hk = pasoHk?.dirEntrada ?? 0

      // Cubeta destino del paso completado
      const pasoComp = pasos.find(p => p.fase === 'completado')
      const cubetaDest = pasoComp?.cubetaActiva ?? 0

      // Snapshot del nuevo estado (con overflow separado)
      const snap: FilaHistorial['snapshot'] = Array.from(nuevoEstado.cubetas.values()).map(c => ({
        id: c.id,
        capacidad: c.capacidad,
        registros: c.registros.slice(0, c.capacidad),
        overflow: c.registros.slice(c.capacidad),
      }))

      setHistorial(prev => [...prev, {
        num: prev.length + 1,
        clave: v,
        doAntes,
        accion,
        n: profAntes,
        hk,
        cubeta: cubetaDest,
        snapshot: snap,
      }])
    }

    showSnack(ok ? `Clave ${v} insertada.` : `Clave ${v} ya existe o no se pudo insertar.`, ok ? 'success' : 'warning')
  }


  const handleLlenarAleatorio = () => {
    if (!estadoHash || !cfg) return
    const maxReg = cfg.cantidadCubetas * cfg.registrosPorCubeta * 2
    const existentes = new Set<number>(); estadoHash.cubetas.forEach(c => c.registros.forEach(r => existentes.add(r)))
    const toInsert = Math.min(6, maxReg - existentes.size)
    if (toInsert <= 0) { showSnack('No hay espacio disponible.', 'warning'); return }
    let e = estadoHash
    let count = 0
    for (let i = 0; i < toInsert * 10 && count < toInsert; i++) {
      const v = Math.floor(Math.random() * (1 << cfg.tamañoClave))
      const ex = new Set<number>(); e.cubetas.forEach(c => c.registros.forEach(r => ex.add(r)))
      if (!ex.has(v)) { const { nuevoEstado } = insertarHashDinamico(e, v, cfg); e = nuevoEstado; count++ }
    }
    setEstadoHash(e)
    limpiarAnimaciones()
    showSnack(`Se insertaron ${count} valores aleatorios.`, 'success')
  }

  const handleLimpiarTodo = () => {
    if (!cfg) return
    setEstadoHash(crearEstadoInicial(cfg))
    setHistorial([])
    limpiarAnimaciones()
    showSnack('Estructura reiniciada.', 'success')
  }

  const handleBuscar = () => {
    const v = Number(opInput)
    if (!opInput || isNaN(v)) { showSnack('Ingresa una clave válida.'); return }
    if (!estadoHash || !cfg) return
    const pasos = buscarHashDinamico(estadoHash, v)
    setPasosBusqueda(pasos); simBusqueda.reiniciar()
    setBusquedaActiva(true); setElimActiva(false)
  }

  const handleEliminar = () => {
    const v = Number(opInput)
    if (!opInput || isNaN(v)) { showSnack('Ingresa una clave válida.'); return }
    if (!estadoHash || !cfg) return
    const { pasos, nuevoEstado } = eliminarHashDinamico(estadoHash, v)
    const encontrado = pasos.some(p => p.fase === 'eliminado')
    setEstadoHash(nuevoEstado)
    setPasosEliminacion(pasos); simElim.reiniciar()
    setElimActiva(true); setBusquedaActiva(false)
    showSnack(encontrado ? `Eliminando clave ${v} — observa la animación.` : `Clave ${v} no encontrada.`, encontrado ? 'info' : 'warning')
  }

  const handleTabChange = (_: React.SyntheticEvent, t: TabOp) => { setTabOp(t); limpiarAnimaciones(); setOpInput('') }

  const storageKey = 'novastudent_ext_dinamicas'
  const guardar   = () => { if (!cfg || !estadoHash) return; localStorage.setItem(storageKey, JSON.stringify({ cfg, estadoHashSer: serializarEstado(estadoHash) })); showSnack('Estado guardado.', 'success') }
  const recuperar = () => {
    const raw = localStorage.getItem(storageKey)
    if (!raw) { showSnack('No hay estado guardado.', 'warning'); return }
    const { cfg: c, estadoHashSer } = JSON.parse(raw)
    setCfg(c); setTipoReduccion(c.tipoReduccion)
    setEstadoHash(deserializarEstado(estadoHashSer))
    setEtapa('estructura'); limpiarAnimaciones()
    showSnack('Estado recuperado.', 'success')
  }

  // ────────── CONFIG ────────────────────────────────────────────────────────
  if (etapa === 'config') {
    return (
      <>
        <Box sx={{ borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', px: 2, py: 1 }}>
          <Stack sx={{ flexDirection: 'row', alignItems: 'center', gap: 1 }}>
            <IconButton onClick={onVolver} size="small" color="primary"><ArrowBackIcon /></IconButton>
            <Typography variant="body2" color="text.secondary">Módulo de Búsqueda / Estructuras Dinámicas</Typography>
          </Stack>
        </Box>

        <Box sx={{ maxWidth: 560, mx: 'auto', mt: 4, px: 2 }}>
          <Card>
            <CardContent sx={{ p: 4 }}>
              <Stack sx={{ flexDirection: 'row', alignItems: 'center', gap: 1, mb: 0.5 }}>
                <SettingsIcon sx={{ color: 'primary.main', fontSize: 22 }} />
                <Typography variant="h5" sx={{ fontFamily: 'var(--font-title)', color: 'primary.main' }}>
                  Configurar Estructura
                </Typography>
              </Stack>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>Estructuras Dinámicas (Hashing Extensible)</Typography>

              <Stack spacing={2.5}>
                <TextField
                  label="Cantidad de cubetas iniciales"
                  type="number"
                  fullWidth
                  value={cantCubetas}
                  onChange={e => setCantCubetas(Number(e.target.value))}
                  slotProps={{ htmlInput: { min: 2, max: 64 } }}
                  helperText="Debe ser potencia de 2 (ej: 2, 4, 8, 16). Rango: 2–64."
                />
                <TextField
                  label="Registros por cubeta (capacidad)"
                  type="number"
                  fullWidth
                  value={regPorCubeta}
                  onChange={e => setRegPorCubeta(Number(e.target.value))}
                  slotProps={{ htmlInput: { min: 1, max: 20 } }}
                  helperText="Máximo de registros que caben en una cubeta antes del split. Rango: 1–20."
                />
                <TextField
                  label="Tamaño de la clave (bits)"
                  type="number"
                  fullWidth
                  value={tamClave}
                  onChange={e => setTamClave(Number(e.target.value))}
                  slotProps={{ htmlInput: { min: 1, max: 16 } }}
                  helperText={`Rango de claves: 0 – ${(1 << tamClave) - 1}. Bits para la función hash.`}
                />
                <FormControl fullWidth>
                  <InputLabel>Tipo de espacio y reducción</InputLabel>
                  <Select
                    value={tipoReduccion}
                    label="Tipo de espacio y reducción"
                    onChange={e => setTipoReduccion(e.target.value as TipoReduccion)}
                  >
                    <MenuItem value="total">Reducción Total (duplicar directorio completo)</MenuItem>
                    <MenuItem value="parcial">Reducción Parcial (split local, sin duplicar todo)</MenuItem>
                  </Select>
                </FormControl>

                <Button
                  variant="contained"
                  color="secondary"
                  size="large"
                  fullWidth
                  sx={{ fontWeight: 700, mt: 1 }}
                  onClick={handleCrear}
                >
                  Crear Estructura →
                </Button>
              </Stack>
            </CardContent>
          </Card>
        </Box>
      </>
    )
  }

  // ────────── ESTRUCTURA + OPERACIONES ──────────────────────────────────────
  const numCubetas = estadoHash ? estadoHash.cubetas.size : 0
  const profGlobal = estadoHash ? estadoHash.profGlobal : 0

  return (
    <>
      <Box sx={{ borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', px: 3, py: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Stack sx={{ flexDirection: 'row', alignItems: 'center', gap: 1 }}>
          <IconButton onClick={() => { setEtapa('config'); setEstadoHash(null); limpiarAnimaciones() }} size="small" color="primary">
            <ArrowBackIcon />
          </IconButton>
          <Typography variant="body2" color="text.secondary">
            Módulo de Búsqueda / Estructuras Dinámicas / Interacción
          </Typography>
        </Stack>
        <Stack sx={{ flexDirection: 'row', gap: 1 }}>
          <Tooltip title="Guardar estado"><IconButton size="small" onClick={guardar}><SaveIcon sx={{ fontSize: 20 }} /></IconButton></Tooltip>
          <Tooltip title="Recuperar estado"><IconButton size="small" onClick={recuperar}><RestoreIcon sx={{ fontSize: 20 }} /></IconButton></Tooltip>
        </Stack>
      </Box>

      <Container maxWidth="xl" sx={{ py: 3, pb: 8 }}>
        {/* Chips de info */}
        <Stack sx={{ flexDirection: 'row', gap: 1, mb: 2, flexWrap: 'wrap' }}>
          <Typography variant="caption" sx={{ bgcolor: 'action.selected', color: 'text.primary', px: 1.5, py: 0.5, borderRadius: 99, fontFamily: 'var(--font-mono)' }}>
            d (global) = {profGlobal}
          </Typography>
          <Typography variant="caption" sx={{ bgcolor: 'action.selected', color: 'text.primary', px: 1.5, py: 0.5, borderRadius: 99, fontFamily: 'var(--font-mono)' }}>
            cap. cubeta = {cfg?.registrosPorCubeta}
          </Typography>
          <Typography variant="caption" sx={{ bgcolor: 'action.selected', color: 'text.primary', px: 1.5, py: 0.5, borderRadius: 99, fontFamily: 'var(--font-mono)' }}>
            bits = {cfg?.tamañoClave}
          </Typography>
          <Typography variant="caption" sx={{ bgcolor: 'rgba(0,194,168,0.15)', color: 'secondary.main', px: 1.5, py: 0.5, borderRadius: 99, fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
            {totalRegistros} registros · {numCubetas} cubetas · reducción {cfg?.tipoReduccion}
          </Typography>
        </Stack>

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          {/* Visualizador del directorio y cubetas (para buscar/eliminar) */}
          {(busquedaActiva || elimActiva) && estadoHash && (
            <Card>
              <CardContent>
                <Typography variant="h6" color="primary.main" sx={{ mb: 2 }}>Directorio y Cubetas</Typography>
                <HashVisualizer paso={pasoViz} estadoBase={estadoHash} />
              </CardContent>
            </Card>
          )}

          {/* Tabla de historial de inserciones */}
          {historial.length > 0 && (
            <Card>
              <CardContent sx={{ p: 0, '&:last-child': { pb: 0 } }}>
                <Typography variant="h6" color="primary.main" sx={{ px: 2, pt: 2, pb: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
                  Historial de Inserciones
                </Typography>
                <TablaHistorial filas={historial} />
              </CardContent>
            </Card>
          )}

          {/* Insertar */}
          <Card>
            <CardContent>
              <Typography variant="h6" color="primary.main" sx={{ mb: 2 }}>Insertar Datos</Typography>
              <Stack sx={{ flexDirection: { xs: 'column', sm: 'row' }, gap: 1.5, alignItems: 'flex-start' }}>
                <Box sx={{ flexGrow: 1 }}>
                  <TextField
                    label="Clave a insertar"
                    type="number"
                    size="small"
                    fullWidth
                    value={inputVal}
                    onChange={e => { setInputVal(e.target.value); setInsertErr('') }}
                    error={!!insertErr}
                    helperText={insertErr || `Entero entre 0 y ${(1 << (cfg?.tamañoClave ?? 4)) - 1}`}
                    slotProps={{ htmlInput: { min: 0 } }}
                  />
                </Box>
                <Button variant="contained" color="primary" startIcon={<AddIcon />} onClick={handleInsertar} sx={{ textTransform: 'none', fontWeight: 600, minWidth: 110 }}>
                  Insertar
                </Button>
                <Button variant="outlined" color="secondary" startIcon={<ShuffleIcon />} onClick={handleLlenarAleatorio} sx={{ textTransform: 'none', fontWeight: 600, minWidth: 150 }}>
                  Llenar aleatorio
                </Button>
              </Stack>
            </CardContent>
          </Card>

          {/* Operaciones */}
          <Card>
            <CardContent>
              <Typography variant="h6" color="primary.main" sx={{ mb: 2 }}>Operaciones</Typography>
              <Tabs value={tabOp} onChange={handleTabChange} sx={{ mb: 2, borderBottom: '1px solid', borderColor: 'divider' }} textColor="primary" indicatorColor="secondary">
                <Tab value="buscar"   icon={<SearchIcon sx={{ fontSize: 18 }} />} iconPosition="start" label="Buscar" />
                <Tab value="eliminar" icon={<DeleteIcon  sx={{ fontSize: 18 }} />} iconPosition="start" label="Eliminar" />
              </Tabs>

              <Stack sx={{ flexDirection: { xs: 'column', sm: 'row' }, gap: 1.5, alignItems: 'flex-start', mb: 2, flexWrap: 'wrap' }}>
                <TextField
                  label={tabOp === 'buscar' ? 'Clave a buscar' : 'Clave a eliminar'}
                  type="number"
                  size="small"
                  value={opInput}
                  onChange={e => setOpInput(e.target.value)}
                  sx={{ minWidth: 180 }}
                  slotProps={{ htmlInput: { min: 0 } }}
                />
                {tabOp === 'buscar' ? (
                  <Button variant="contained" color="primary" startIcon={<SearchIcon />} onClick={handleBuscar} sx={{ textTransform: 'none', fontWeight: 600 }}>Buscar</Button>
                ) : (
                  <Button variant="contained" color="error" startIcon={<DeleteIcon />} onClick={handleEliminar} sx={{ textTransform: 'none', fontWeight: 600 }}>Eliminar</Button>
                )}
                {(busquedaActiva || elimActiva) && (
                  <Button variant="text" size="small" onClick={limpiarAnimaciones} sx={{ textTransform: 'none', color: 'text.secondary' }}>Limpiar animación</Button>
                )}
                {tabOp === 'eliminar' && (
                  <Button variant="outlined" color="inherit" startIcon={<DeleteIcon />} onClick={handleLimpiarTodo} sx={{ textTransform: 'none', fontWeight: 500, ml: { sm: 'auto' } }}>Reiniciar todo</Button>
                )}
              </Stack>

              {/* Mensaje busqueda */}
              {tabOp === 'buscar' && busquedaActiva && pasosBusqueda.length > 0 && (
                <Box>
                  <Box sx={{ borderLeft: '4px solid', borderColor: pasoVizB?.fase === 'coincidencia' ? '#10B981' : pasoVizB?.fase === 'no_encontrado' ? 'error.main' : 'secondary.main', bgcolor: pasoVizB?.fase === 'coincidencia' ? 'rgba(16,185,129,0.06)' : pasoVizB?.fase === 'no_encontrado' ? 'rgba(239,68,68,0.06)' : 'rgba(0,194,168,0.05)', px: 2, py: 1.5, borderRadius: '0 8px 8px 0', mb: 2, minHeight: 48, display: 'flex', alignItems: 'center' }}>
                    <Typography variant="body2" sx={{ fontWeight: 500 }}>{pasoVizB?.mensaje || 'Esperando...'}</Typography>
                  </Box>
                  <SimulationControls indice={simBusqueda.indice} maxPasos={pasosBusqueda.length} reproduciendo={simBusqueda.reproduciendo} velocidad={simBusqueda.velocidad} onSetIndice={simBusqueda.setIndice} onSetReproduciendo={simBusqueda.setReproduciendo} onSetVelocidad={simBusqueda.setVelocidad} />
                </Box>
              )}

              {/* Mensaje eliminacion */}
              {tabOp === 'eliminar' && elimActiva && pasosEliminacion.length > 0 && (
                <Box>
                  <Box sx={{ borderLeft: '4px solid', borderColor: pasoVizE?.fase === 'eliminado' ? '#E02424' : pasoVizE?.fase === 'completado' ? '#10B981' : pasoVizE?.fase === 'no_encontrado' ? 'error.main' : 'primary.main', bgcolor: pasoVizE?.fase === 'eliminado' ? 'rgba(224,36,36,0.06)' : pasoVizE?.fase === 'completado' ? 'rgba(16,185,129,0.06)' : 'rgba(30,39,97,0.04)', px: 2, py: 1.5, borderRadius: '0 8px 8px 0', mb: 2, minHeight: 48, display: 'flex', alignItems: 'center', transition: 'all 0.3s ease' }}>
                    <Typography variant="body2" sx={{ fontWeight: 500 }}>{pasoVizE?.mensaje || 'Esperando...'}</Typography>
                  </Box>
                  <SimulationControls indice={simElim.indice} maxPasos={pasosEliminacion.length} reproduciendo={simElim.reproduciendo} velocidad={simElim.velocidad} onSetIndice={simElim.setIndice} onSetReproduciendo={simElim.setReproduciendo} onSetVelocidad={simElim.setVelocidad} />
                </Box>
              )}
            </CardContent>
          </Card>
        </Box>
      </Container>

      <Snackbar open={snackbar.open} autoHideDuration={4000} onClose={closeSnack} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert severity={snackbar.sev} onClose={closeSnack} variant="filled">{snackbar.msg}</Alert>
      </Snackbar>
    </>
  )
}

// ─── Serialización para persistencia (Map no se serializa en JSON) ────────────
function serializarEstado(e: EstadoHash) {
  return {
    profGlobal: e.profGlobal,
    directorio: e.directorio,
    nextId: e.nextId,
    cubetas: Array.from(e.cubetas.entries()),
  }
}
function deserializarEstado(raw: ReturnType<typeof serializarEstado>): EstadoHash {
  const cubetas = new Map<number, { id: number; profLocal: number; registros: number[]; capacidad: number }>()
  raw.cubetas.forEach(([k, v]: [number, { id: number; profLocal: number; registros: number[]; capacidad: number }]) => cubetas.set(k, v))
  return { profGlobal: raw.profGlobal, directorio: raw.directorio, nextId: raw.nextId, cubetas }
}
