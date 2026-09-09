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
  Divider,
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

// ─── Visualizador del Directorio + Cubetas ───────────────────────────────────

interface HashVisualizerProps {
  paso: PasoHashDinamico | undefined
  estadoBase: EstadoHash
}

const HashVisualizer: React.FC<HashVisualizerProps> = ({ paso, estadoBase }) => {
  // Usar snapshot del paso si existe, o el estado base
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
      {/* ── Memoria Principal: Directorio ── */}
      <Box sx={{ border: '2px solid', borderColor: 'secondary.main', borderRadius: 2, p: 2, mb: 2, bgcolor: 'background.paper' }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1.5 }}>
          <Typography variant="caption" sx={{ fontWeight: 700, color: 'secondary.main' }}>
            Directorio en Memoria (d = {profGlobal})
          </Typography>
          <Chip label={`${directorio.length} entradas`} size="small" color="secondary" variant="outlined" sx={{ fontFamily: 'var(--font-mono)', fontSize: 10 }} />
        </Stack>
        <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap' }}>
          {directorio.map((cid, i) => {
            const bitsStr = i.toString(2).padStart(profGlobal, '0')
            const activo  = paso?.dirEntrada === i
            return (
              <Box
                key={i}
                sx={{
                  display: 'flex', flexDirection: 'column', alignItems: 'center',
                  border: `2px solid ${activo ? '#F5A623' : '#CBD5E1'}`,
                  bgcolor: activo ? '#FFFBEB' : 'background.paper',
                  borderRadius: 1, px: 1, py: 0.5, minWidth: 52,
                  transition: 'all 0.2s ease',
                  cursor: 'default',
                }}
              >
                <Typography sx={{ fontSize: 10, color: 'text.secondary', fontFamily: 'var(--font-mono)' }}>{bitsStr}</Typography>
                <Typography sx={{ fontSize: 12, fontWeight: 700, color: activo ? '#F5A623' : 'primary.main', fontFamily: 'var(--font-mono)' }}>
                  → C{cid}
                </Typography>
              </Box>
            )
          })}
        </Box>
      </Box>

      {/* ── Cubetas en Disco ── */}
      <Box sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2, p: 2, bgcolor: 'action.hover' }}>
        <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', display: 'block', mb: 1.5 }}>
          Cubetas en Disco
        </Typography>
        {cubetasArr.length === 0 ? (
          <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic', py: 1 }}>Sin cubetas creadas.</Typography>
        ) : (
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 1.5 }}>
            {cubetasArr.map(c => {
              const color = faseColor(c.id)
              return (
                <Box
                  key={c.id}
                  sx={{
                    border: `2px solid ${color ?? '#CBD5E1'}`,
                    borderRadius: 1.5, p: 1.5,
                    bgcolor: color ? `${color}11` : 'background.paper',
                    transition: 'all 0.3s ease',
                  }}
                >
                  <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', mb: 0.75, borderBottom: '1px solid', borderColor: 'divider', pb: 0.5 }}>
                    <Typography variant="caption" sx={{ fontWeight: 700, color: color ?? 'text.secondary' }}>
                      Cubeta {c.id}
                    </Typography>
                    <Chip label={`d'=${c.profLocal}`} size="small" sx={{ fontSize: 9, height: 16, fontFamily: 'var(--font-mono)' }} />
                    <Typography variant="caption" sx={{ ml: 'auto !important', color: c.registros.length >= c.capacidad ? 'error.main' : 'text.secondary' }}>
                      {c.registros.length}/{c.capacidad}
                    </Typography>
                  </Stack>
                  <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', minHeight: 28 }}>
                    {c.registros.map((r, idx) => {
                      const isReg = paso?.cubetaActiva === c.id && paso?.registroActivo === idx
                      return (
                        <Box
                          key={idx}
                          sx={{
                            border: `2px solid ${isReg ? (color ?? '#F5A623') : '#94A3B8'}`,
                            bgcolor: isReg ? `${color ?? '#F5A623'}22` : '#E2E8F0',
                            px: 0.75, py: 0.25, borderRadius: 0.5,
                            fontSize: 12, fontWeight: isReg ? 700 : 400,
                            fontFamily: 'var(--font-mono)',
                            transform: isReg ? 'scale(1.1)' : 'scale(1)',
                            transition: 'all 0.2s ease',
                          }}
                        >
                          {r}
                        </Box>
                      )
                    })}
                    {/* Slots vacíos */}
                    {Array(c.capacidad - c.registros.length).fill(null).map((_, i) => (
                      <Box key={`e${i}`} sx={{ border: '1px dashed #CBD5E1', px: 0.75, py: 0.25, borderRadius: 0.5, fontSize: 12, color: 'text.disabled', minWidth: 24, textAlign: 'center' }}>
                        —
                      </Box>
                    ))}
                  </Box>
                </Box>
              )
            })}
          </Box>
        )}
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
    limpiarAnimaciones()
    setEtapa('estructura')
  }

  const handleInsertar = () => {
    const v = Number(inputVal)
    if (!inputVal || isNaN(v) || !Number.isInteger(v) || v < 0) { setInsertErr('Ingresa un entero ≥ 0.'); return }
    if (!estadoHash || !cfg) return
    setInsertErr('')
    const { pasos, nuevoEstado } = insertarHashDinamico(estadoHash, v, cfg)
    setEstadoHash(nuevoEstado)
    setInputVal('')
    limpiarAnimaciones()
    const ok = pasos.some(p => p.fase === 'completado')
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
                  sx={{ color: '#fff', fontWeight: 700, mt: 1 }}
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

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 380px' }, gap: 3 }}>
          {/* ── Columna principal ── */}
          <Box>
            {/* Visualizador */}
            <Card sx={{ mb: 3 }}>
              <CardContent>
                <Typography variant="h6" color="primary.main" sx={{ mb: 2 }}>Estructuras Dinámicas — Directorio y Cubetas</Typography>
                {estadoHash && <HashVisualizer paso={pasoViz} estadoBase={estadoHash} />}
              </CardContent>
            </Card>

            {/* Insertar */}
            <Card sx={{ mb: 3 }}>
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

          {/* ── Columna lateral ── */}
          <Box>
            <Card sx={{ position: 'sticky', top: 16 }}>
              <CardContent>
                <Typography variant="h6" color="primary.main" sx={{ mb: 2 }}>Complejidad (I/O)</Typography>
                <Stack sx={{ gap: 1.5 }}>
                  {[
                    { label: 'Buscar',         valor: 'O(1) I/O' },
                    { label: 'Insertar (sin split)', valor: 'O(1) I/O' },
                    { label: 'Insertar (con split)', valor: 'O(2) I/O' },
                    { label: 'Eliminar',       valor: 'O(1–2) I/O' },
                    { label: 'Espacio dir.',   valor: 'O(2^d)' },
                  ].map(({ label, valor }) => (
                    <Box key={label} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Typography variant="body2" color="text.secondary">{label}</Typography>
                      <Typography variant="body1" sx={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'secondary.main' }}>{valor}</Typography>
                    </Box>
                  ))}
                </Stack>
                <Divider sx={{ my: 2 }} />
                <Typography variant="caption" color="text.secondary">
                  Reducción <strong>{cfg?.tipoReduccion}</strong>: {cfg?.tipoReduccion === 'total'
                    ? 'Al desbordar, el directorio completo se duplica. Más simple pero usa más memoria.'
                    : 'Solo se expande la cubeta desbordada. Más eficiente en espacio.'}
                </Typography>
              </CardContent>
            </Card>
          </Box>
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
