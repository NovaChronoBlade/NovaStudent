/**
 * ExternalBlockSearchView — Vista completa para Búsquedas Externas.
 * Espejo de ArraySearchView pero trabajando con bloques de disco.
 * Flujo: Config → Inserción/Estructura → Operaciones (Buscar / Eliminar).
 */
import React, { useMemo, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Container,
  Divider,
  IconButton,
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
  generarAleatoriosBloques,
  insertarEnBloques,
  eliminarDeBloques,
  busquedaSecuencialBloques,
  busquedaIndexadaBloques,
  busquedaHashingBloques,
  busquedaArbolBBloques,
  eliminacionSecuencialBloques,
  eliminacionIndexadaBloques,
  eliminacionHashingBloques,
  eliminacionArbolBBloques,
  type BloqueDatos,
  type PasoExterna,
} from '../algorithms/externalSearch'
import { SimulationControls } from '../components/shared/SimulationControls'
import { useSimulation } from '../components/shared/useSimulation'

type TipoExterno = 'secuencial-externa' | 'binaria-indexada' | 'hashing-externo' | 'arboles-b'
type TabOp = 'buscar' | 'eliminar'

interface Props {
  tipo: TipoExterno
  onVolver: () => void
}

const TITULOS: Record<TipoExterno, string> = {
  'secuencial-externa': 'Búsqueda Secuencial Externa',
  'binaria-indexada':   'Búsqueda Binaria / Indexada',
  'hashing-externo':    'Hashing Dinámico / Extensible',
  'arboles-b':          'Árboles B y B+',
}

const COMPLEJIDAD: Record<TipoExterno, { mejor: string; promedio: string; peor: string; espacio: string; nota: string }> = {
  'secuencial-externa': { mejor: 'O(1) I/O', promedio: 'O(N/B) I/O', peor: 'O(N/B) I/O', espacio: 'O(B)', nota: 'N = registros, B = tamaño de bloque. No requiere ordenamiento previo.' },
  'binaria-indexada':   { mejor: 'O(1) I/O', promedio: 'O(log B_idx) I/O', peor: 'O(log B_idx) I/O', espacio: 'O(N/B)', nota: 'Requiere archivo de índice ordenado. Reduce drásticamente las transferencias de disco.' },
  'hashing-externo':    { mejor: 'O(1) I/O', promedio: 'O(1) I/O', peor: 'O(2) I/O', espacio: 'O(N)', nota: 'Directorio en RAM, cubetas en disco. Crece dinámicamente sin reorganizar el archivo.' },
  'arboles-b':          { mejor: 'O(1) I/O', promedio: 'O(log_B N) I/O', peor: 'O(log_B N) I/O', espacio: 'O(N)', nota: 'Cada nodo ocupa un bloque de disco. Estándar en bases de datos.' },
}

// ─── Componente: Visualizador de Bloques ─────────────────────────────────────

interface BloqueVisualizerProps {
  bloques: BloqueDatos[]
  tipo: TipoExterno
  pasoActual?: PasoExterna
}

const BloquesVisualizer: React.FC<BloqueVisualizerProps> = ({ bloques, tipo, pasoActual }) => {
  const isIndexada = tipo === 'binaria-indexada'
  const isHashing  = tipo === 'hashing-externo'
  const isBTree    = tipo === 'arboles-b'
  const bloqueLabel = isHashing ? 'Cubeta' : isBTree ? 'Nodo' : 'Bloque'

  // Si hay snapshot de post-eliminación, usar eso para el disco
  const bloquesDisco = pasoActual?.bloquesSnapshot ?? bloques

  return (
    <Box>
      {/* Memoria Principal (RAM) */}
      <Box
        sx={{
          border: '2px solid',
          borderColor: 'secondary.main',
          borderRadius: 2,
          p: 2,
          mb: 2,
          bgcolor: 'background.paper',
        }}
      >
        <Typography variant="caption" sx={{ fontWeight: 700, color: 'secondary.main', display: 'block', mb: 1.5 }}>
          Memoria Principal (RAM)
        </Typography>
        <Box sx={{ display: 'flex', gap: 2, minHeight: 80, flexWrap: 'wrap' }}>
          {/* Índice / Directorio */}
          {(isIndexada || isHashing) && (
            <Box
              sx={{
                flex: 1,
                border: '1px solid',
                borderColor: 'warning.main',
                borderTop: '4px solid',
                borderTopColor: 'warning.main',
                borderRadius: 1,
                p: 1.5,
                bgcolor: 'rgba(245,166,35,0.04)',
                minWidth: 120,
              }}
            >
              <Typography variant="caption" sx={{ fontWeight: 700, display: 'block', mb: 1, color: 'warning.main' }}>
                {isHashing ? 'Directorio Hash' : 'Tabla de Índices'}
              </Typography>
              <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                {bloques.map((b, i) => {
                  const maxVal = b.valores[b.valores.length - 1]
                  const activo = pasoActual?.fase === 'lectura_indice' && pasoActual.indiceEnBloque === i
                  return (
                    <Box
                      key={i}
                      sx={{
                        border: `2px solid ${activo ? '#F5A623' : '#CBD5E1'}`,
                        bgcolor: activo ? '#FFFBEB' : 'background.paper',
                        px: 1, py: 0.5, borderRadius: 1, fontSize: 11,
                        fontWeight: activo ? 700 : 400,
                        transition: 'all 0.2s ease',
                      }}
                    >
                      {isHashing ? `h(k)=${i}→C${i}` : `Max B${i}: ${maxVal}`}
                    </Box>
                  )
                })}
              </Box>
            </Box>
          )}

          {/* Bloque/Cubeta/Nodo cargado */}
          <Box
            sx={{
              flex: 2,
              border: '1px solid',
              borderColor: '#3B82F6',
              borderTop: '4px solid #3B82F6',
              borderRadius: 1,
              p: 1.5,
              bgcolor: 'rgba(59,130,246,0.04)',
              minWidth: 160,
            }}
          >
            <Typography variant="caption" sx={{ fontWeight: 700, display: 'block', mb: 1, color: '#3B82F6' }}>
              {bloqueLabel} activo en RAM
            </Typography>
            {pasoActual?.bloqueActivo !== null && pasoActual?.bloqueActivo !== undefined ? (
              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                {bloques[pasoActual.bloqueActivo]?.valores.map((v, idx) => {
                  const isComparing = pasoActual.indiceEnBloque === idx
                  const isMatch = isComparing && pasoActual.fase === 'coincidencia'
                  const isElim  = isComparing && (pasoActual.fase === 'eliminado' || pasoActual.fase === 'desplazamiento')
                  return (
                    <Box
                      key={idx}
                      sx={{
                        border: `2px solid ${isMatch ? '#10B981' : isElim ? '#E02424' : isComparing ? '#F5A623' : '#94A3B8'}`,
                        bgcolor: isMatch ? '#D1FAE5' : isElim ? '#FEE2E2' : isComparing ? '#FFFBEB' : '#E2E8F0',
                        width: 40, height: 40,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        borderRadius: 1, fontWeight: 700, fontSize: 13,
                        transform: isComparing ? 'scale(1.12)' : 'scale(1)',
                        transition: 'all 0.2s ease',
                      }}
                    >
                      {v}
                    </Box>
                  )
                })}
              </Box>
            ) : (
              <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic', py: 1 }}>
                Ningún bloque cargado en memoria.
              </Typography>
            )}
          </Box>
        </Box>
      </Box>

      {/* Almacenamiento Secundario (Disco) */}
      <Box
        sx={{
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 2,
          p: 2,
          bgcolor: 'action.hover',
        }}
      >
        <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', display: 'block', mb: 1.5 }}>
          Almacenamiento Secundario (Disco)
        </Typography>
        {bloquesDisco.length === 0 ? (
          <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic', py: 1 }}>
            Disco vacío. Inserta registros para comenzar.
          </Typography>
        ) : (
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 1.5 }}>
            {bloquesDisco.map((b, i) => {
              const isLoaded = pasoActual?.bloqueActivo === i && !pasoActual?.bloquesSnapshot
              return (
                <Box
                  key={b.id}
                  sx={{
                    border: `2px solid ${isLoaded ? '#3B82F6' : 'divider'}`,
                    bgcolor: isLoaded ? '#EFF6FF' : 'background.paper',
                    borderRadius: 1.5,
                    p: 1.5,
                    opacity: isLoaded ? 0.8 : 1,
                    transition: 'all 0.3s ease',
                  }}
                >
                  <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', display: 'block', mb: 0.75, borderBottom: '1px solid', borderColor: 'divider', pb: 0.5 }}>
                    {bloqueLabel} {b.id}
                  </Typography>
                  <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                    {b.valores.map((v, idx) => (
                      <Box
                        key={idx}
                        sx={{
                          bgcolor: 'action.selected',
                          border: '1px solid',
                          borderColor: 'divider',
                          px: 0.75, py: 0.25,
                          borderRadius: 0.5,
                          fontSize: 12,
                          fontFamily: 'var(--font-mono)',
                        }}
                      >
                        {v}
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

// ─── Componente Principal ─────────────────────────────────────────────────────

export const ExternalBlockSearchView: React.FC<Props> = ({ tipo, onVolver }) => {
  const titulo = TITULOS[tipo]
  const comp   = COMPLEJIDAD[tipo]

  // ── Estado: etapa de la vista
  const [etapa, setEtapa] = useState<'config' | 'estructura'>('config')

  // ── Estado: configuración de bloques
  const [nElementos, setNElementos] = useState(20)
  const [bTamano,    setBTamano]    = useState(5)
  const [configErr,  setConfigErr]  = useState('')

  // ── Estado: datos
  const [bloques, setBloques] = useState<BloqueDatos[]>([])

  // ── Estado: inserción manual
  const [inputVal, setInputVal] = useState<string>('')
  const [insertErr, setInsertErr] = useState('')

  // ── Estado: operaciones
  const [tabOp,   setTabOp]   = useState<TabOp>('buscar')
  const [opInput, setOpInput] = useState<string>('')

  const [pasosBusqueda,     setPasosBusqueda]     = useState<PasoExterna[]>([])
  const [busquedaActiva,    setBusquedaActiva]     = useState(false)
  const [pasosEliminacion,  setPasosEliminacion]   = useState<PasoExterna[]>([])
  const [eliminacionActiva, setEliminacionActiva]  = useState(false)

  const simBusqueda    = useSimulation(pasosBusqueda.length    || 1, 1000)
  const simEliminacion = useSimulation(pasosEliminacion.length || 1, 1000)

  const pasoActualBusqueda    = pasosBusqueda[simBusqueda.indice]
  const pasoActualEliminacion = pasosEliminacion[simEliminacion.indice]

  // Paso activo para el visualizador
  const pasoViz = busquedaActiva
    ? pasoActualBusqueda
    : eliminacionActiva
    ? pasoActualEliminacion
    : undefined

  // ── Snackbar
  const [snackbar, setSnackbar] = useState<{ open: boolean; msg: string; sev: AlertColor }>({ open: false, msg: '', sev: 'info' })
  const closeSnack = () => setSnackbar(s => ({ ...s, open: false }))
  const showSnack  = (msg: string, sev: AlertColor = 'error') => setSnackbar({ open: true, msg, sev })

  // ── Estadísticas
  const totalRegistros = useMemo(() => bloques.reduce((s, b) => s + b.valores.length, 0), [bloques])
  const totalBloques   = bloques.length

  // ────────────────────── HANDLERS ──────────────────────────────────────────

  const handleCrear = () => {
    const n = Number(nElementos)
    const b = Number(bTamano)
    if (n < 1 || n > 500) { setConfigErr('N debe estar entre 1 y 500.'); return }
    if (b < 1 || b > 100) { setConfigErr('Tamaño de bloque debe estar entre 1 y 100.'); return }
    setConfigErr('')
    setBloques([])
    setPasosBusqueda([])
    setPasosEliminacion([])
    setBusquedaActiva(false)
    setEliminacionActiva(false)
    setEtapa('estructura')
  }

  const handleInsertar = () => {
    const v = Number(inputVal)
    if (!inputVal || isNaN(v) || !Number.isInteger(v) || v < 0 || v > 999) {
      setInsertErr('Ingresa un entero entre 0 y 999.')
      return
    }
    if (bloques.some(b => b.valores.includes(v))) {
      setInsertErr(`El valor ${v} ya existe en la estructura.`)
      return
    }
    setInsertErr('')
    setBloques(prev => insertarEnBloques(prev, v, bTamano))
    setInputVal('')
    limpiarAnimaciones()
  }

  const handleLlenarAleatorio = () => {
    const actuales = totalRegistros
    const libres   = nElementos - actuales
    if (libres <= 0) { showSnack('La estructura está llena.', 'warning'); return }
    const nuevos = generarAleatoriosBloques(libres, bloques)
    let b = [...bloques]
    for (const v of nuevos) b = insertarEnBloques(b, v, bTamano)
    setBloques(b)
    limpiarAnimaciones()
    showSnack(`Se insertaron ${nuevos.length} valores aleatorios.`, 'success')
  }

  const handleLimpiarTodo = () => {
    setBloques([])
    limpiarAnimaciones()
    showSnack('Estructura limpiada.', 'success')
  }

  const limpiarAnimaciones = () => {
    setPasosBusqueda([])
    setPasosEliminacion([])
    setBusquedaActiva(false)
    setEliminacionActiva(false)
  }

  const getBuscarFn = () => {
    if (tipo === 'binaria-indexada')  return busquedaIndexadaBloques
    if (tipo === 'hashing-externo')   return busquedaHashingBloques
    if (tipo === 'arboles-b')         return busquedaArbolBBloques
    return busquedaSecuencialBloques
  }

  const getEliminarFn = () => {
    if (tipo === 'binaria-indexada')  return eliminacionIndexadaBloques
    if (tipo === 'hashing-externo')   return eliminacionHashingBloques
    if (tipo === 'arboles-b')         return eliminacionArbolBBloques
    return eliminacionSecuencialBloques
  }

  const handleBuscar = () => {
    const v = Number(opInput)
    if (!opInput || isNaN(v)) { showSnack('Ingresa una clave válida.'); return }
    if (bloques.length === 0) { showSnack('La estructura está vacía.'); return }
    const pasos = getBuscarFn()(bloques, v)
    setPasosBusqueda(pasos)
    simBusqueda.reiniciar()
    setBusquedaActiva(true)
    setEliminacionActiva(false)
  }

  const handleEliminar = () => {
    const v = Number(opInput)
    if (!opInput || isNaN(v)) { showSnack('Ingresa una clave válida.'); return }
    if (bloques.length === 0) { showSnack('La estructura está vacía.'); return }
    const pasos = getEliminarFn()(bloques, v, bTamano)
    const encontrado = pasos.some(p => p.fase === 'coincidencia')
    setPasosEliminacion(pasos)
    simEliminacion.reiniciar()
    setEliminacionActiva(true)
    setBusquedaActiva(false)
    if (encontrado) {
      // Aplicar la eliminación real al estado de bloques
      setBloques(prev => eliminarDeBloques(prev, v, bTamano))
      showSnack(`Eliminando ${v} — observa la simulación.`, 'info')
    } else {
      showSnack(`Clave ${v} no encontrada en la estructura.`, 'warning')
    }
  }

  const handleTabChange = (_: React.SyntheticEvent, newTab: TabOp) => {
    setTabOp(newTab)
    limpiarAnimaciones()
    setOpInput('')
  }

  // ── Persistencia
  const storageKey = `novastudent_ext_${tipo}`
  const guardar = () => {
    localStorage.setItem(storageKey, JSON.stringify({ nElementos, bTamano, bloques }))
    showSnack('Estado guardado.', 'success')
  }
  const recuperar = () => {
    const raw = localStorage.getItem(storageKey)
    if (!raw) { showSnack('No hay estado guardado.', 'warning'); return }
    const { nElementos: n, bTamano: b, bloques: bl } = JSON.parse(raw)
    setNElementos(n); setBTamano(b); setBloques(bl)
    setEtapa('estructura')
    limpiarAnimaciones()
    showSnack('Estado recuperado.', 'success')
  }

  // ────────────────────── RENDER: CONFIG ────────────────────────────────────
  if (etapa === 'config') {
    return (
      <>
        <Box sx={{ borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', px: 2, py: 1 }}>
          <Stack sx={{ flexDirection: 'row', alignItems: 'center', gap: 1 }}>
            <IconButton onClick={onVolver} size="small" color="primary"><ArrowBackIcon /></IconButton>
            <Typography variant="body2" color="text.secondary">Módulo de Búsqueda / {titulo}</Typography>
          </Stack>
        </Box>

        <Box sx={{ maxWidth: 540, mx: 'auto', mt: 4, px: 2 }}>
          <Card>
            <CardContent sx={{ p: 4 }}>
              <Stack sx={{ flexDirection: 'row', alignItems: 'center', gap: 1, mb: 0.5 }}>
                <SettingsIcon sx={{ color: 'primary.main', fontSize: 22 }} />
                <Typography variant="h5" sx={{ fontFamily: 'var(--font-title)', color: 'primary.main' }}>
                  Configurar Estructura
                </Typography>
              </Stack>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>{titulo}</Typography>

              <Stack spacing={2.5}>
                <TextField
                  label="Total de registros (N)"
                  type="number"
                  fullWidth
                  value={nElementos}
                  onChange={e => setNElementos(Number(e.target.value))}
                  slotProps={{ htmlInput: { min: 1, max: 500 } }}
                  helperText="Cantidad total de registros en el archivo. Entero ≥ 1."
                />
                <TextField
                  label="Tamaño de bloque (B)"
                  type="number"
                  fullWidth
                  value={bTamano}
                  onChange={e => setBTamano(Number(e.target.value))}
                  slotProps={{ htmlInput: { min: 1, max: 100 } }}
                  helperText="Registros por bloque de disco. Entero ≥ 1."
                  error={!!configErr}
                />
                {configErr && <Typography variant="caption" color="error">{configErr}</Typography>}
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

  // ────────────────────── RENDER: ESTRUCTURA + OPERACIONES ──────────────────
  return (
    <>
      {/* Barra superior */}
      <Box sx={{ borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', px: 3, py: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Stack sx={{ flexDirection: 'row', alignItems: 'center', gap: 1 }}>
          <IconButton
            onClick={() => { setEtapa('config'); setBloques([]); limpiarAnimaciones() }}
            size="small" color="primary"
          >
            <ArrowBackIcon />
          </IconButton>
          <Typography variant="body2" color="text.secondary">
            Módulo de Búsqueda / {titulo} / Interacción
          </Typography>
        </Stack>
        <Stack sx={{ flexDirection: 'row', gap: 1 }}>
          <Tooltip title="Guardar estado"><IconButton size="small" onClick={guardar}><SaveIcon sx={{ fontSize: 20 }} /></IconButton></Tooltip>
          <Tooltip title="Recuperar estado"><IconButton size="small" onClick={recuperar}><RestoreIcon sx={{ fontSize: 20 }} /></IconButton></Tooltip>
        </Stack>
      </Box>

      <Container maxWidth="xl" sx={{ py: 3, pb: 8 }}>
        {/* Info chips */}
        <Stack sx={{ flexDirection: 'row', gap: 1, mb: 2, flexWrap: 'wrap' }}>
          <Typography variant="caption" sx={{ bgcolor: 'action.selected', color: 'text.primary', px: 1.5, py: 0.5, borderRadius: 99, fontFamily: 'var(--font-mono)' }}>
            N = {nElementos}
          </Typography>
          <Typography variant="caption" sx={{ bgcolor: 'action.selected', color: 'text.primary', px: 1.5, py: 0.5, borderRadius: 99, fontFamily: 'var(--font-mono)' }}>
            B = {bTamano} reg/bloque
          </Typography>
          <Typography variant="caption" sx={{ bgcolor: 'rgba(0,194,168,0.15)', color: 'secondary.main', px: 1.5, py: 0.5, borderRadius: 99, fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
            {totalRegistros} / {nElementos} registros · {totalBloques} bloques
          </Typography>
        </Stack>

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 380px' }, gap: 3 }}>

          {/* ── Columna principal ─────────────────────────── */}
          <Box>
            {/* Visualizador */}
            <Card sx={{ mb: 3 }}>
              <CardContent>
                <Typography variant="h6" color="primary.main" sx={{ mb: 2 }}>{titulo} — Estructura Visual</Typography>
                <BloquesVisualizer bloques={bloques} tipo={tipo} pasoActual={pasoViz} />
              </CardContent>
            </Card>

            {/* Insertar datos */}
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
                      helperText={insertErr || 'Entero entre 0 y 999'}
                      disabled={totalRegistros >= nElementos}
                      slotProps={{ htmlInput: { min: 0, max: 999 } }}
                    />
                  </Box>
                  <Button
                    variant="contained"
                    color="primary"
                    startIcon={<AddIcon />}
                    onClick={handleInsertar}
                    disabled={totalRegistros >= nElementos}
                    sx={{ textTransform: 'none', fontWeight: 600, minWidth: 110 }}
                  >
                    Insertar
                  </Button>
                  <Button
                    variant="outlined"
                    color="secondary"
                    startIcon={<ShuffleIcon />}
                    onClick={handleLlenarAleatorio}
                    disabled={totalRegistros >= nElementos}
                    sx={{ textTransform: 'none', fontWeight: 600, minWidth: 150 }}
                  >
                    Llenar aleatorio
                  </Button>
                </Stack>
              </CardContent>
            </Card>

            {/* Operaciones */}
            <Card>
              <CardContent>
                <Typography variant="h6" color="primary.main" sx={{ mb: 2 }}>Operaciones</Typography>
                <Tabs
                  value={tabOp}
                  onChange={handleTabChange}
                  sx={{ mb: 2, borderBottom: '1px solid', borderColor: 'divider' }}
                  textColor="primary"
                  indicatorColor="secondary"
                >
                  <Tab value="buscar"   icon={<SearchIcon sx={{ fontSize: 18 }} />} iconPosition="start" label="Buscar" />
                  <Tab value="eliminar" icon={<DeleteIcon  sx={{ fontSize: 18 }} />} iconPosition="start" label="Eliminar" />
                </Tabs>

                {/* Input compartido */}
                <Stack sx={{ flexDirection: { xs: 'column', sm: 'row' }, gap: 1.5, alignItems: 'flex-start', mb: 2, flexWrap: 'wrap' }}>
                  <TextField
                    label={tabOp === 'buscar' ? 'Clave a buscar' : 'Clave a eliminar'}
                    type="number"
                    size="small"
                    value={opInput}
                    onChange={e => setOpInput(e.target.value)}
                    sx={{ minWidth: 180 }}
                    slotProps={{ htmlInput: { min: 0, max: 999 } }}
                  />
                  {tabOp === 'buscar' ? (
                    <Button variant="contained" color="primary" startIcon={<SearchIcon />} onClick={handleBuscar} sx={{ textTransform: 'none', fontWeight: 600 }}>
                      Buscar
                    </Button>
                  ) : (
                    <Button variant="contained" color="error" startIcon={<DeleteIcon />} onClick={handleEliminar} sx={{ textTransform: 'none', fontWeight: 600 }}>
                      Eliminar
                    </Button>
                  )}
                  {(busquedaActiva || eliminacionActiva) && (
                    <Button variant="text" size="small" onClick={limpiarAnimaciones} sx={{ textTransform: 'none', color: 'text.secondary' }}>
                      Limpiar animación
                    </Button>
                  )}
                  {tabOp === 'eliminar' && (
                    <Button variant="outlined" color="inherit" startIcon={<DeleteIcon />} onClick={handleLimpiarTodo} sx={{ textTransform: 'none', fontWeight: 500, ml: { sm: 'auto' } }}>
                      Limpiar todo
                    </Button>
                  )}
                </Stack>

                {/* Mensaje + controles de simulación */}
                {tabOp === 'buscar' && busquedaActiva && pasosBusqueda.length > 0 && (
                  <Box>
                    <Box sx={{
                      borderLeft: '4px solid',
                      borderColor: pasoActualBusqueda?.fase === 'coincidencia' ? '#10B981' : pasoActualBusqueda?.fase === 'no_encontrado' ? 'error.main' : 'secondary.main',
                      bgcolor: pasoActualBusqueda?.fase === 'coincidencia' ? 'rgba(16,185,129,0.06)' : pasoActualBusqueda?.fase === 'no_encontrado' ? 'rgba(239,68,68,0.06)' : 'rgba(0,194,168,0.05)',
                      px: 2, py: 1.5, borderRadius: '0 8px 8px 0', mb: 2, minHeight: 48, display: 'flex', alignItems: 'center',
                    }}>
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>
                        {pasoActualBusqueda?.mensaje || 'Esperando...'}
                      </Typography>
                    </Box>
                    <SimulationControls
                      indice={simBusqueda.indice} maxPasos={pasosBusqueda.length}
                      reproduciendo={simBusqueda.reproduciendo} velocidad={simBusqueda.velocidad}
                      onSetIndice={simBusqueda.setIndice} onSetReproduciendo={simBusqueda.setReproduciendo} onSetVelocidad={simBusqueda.setVelocidad}
                    />
                  </Box>
                )}

                {tabOp === 'eliminar' && eliminacionActiva && pasosEliminacion.length > 0 && (
                  <Box>
                    <Box sx={{
                      borderLeft: '4px solid',
                      borderColor: pasoActualEliminacion?.fase === 'coincidencia' ? '#E02424'
                        : pasoActualEliminacion?.fase === 'eliminado' ? '#E02424'
                        : pasoActualEliminacion?.fase === 'completado' ? '#10B981'
                        : pasoActualEliminacion?.fase === 'no_encontrado' ? 'error.main'
                        : 'primary.main',
                      bgcolor: pasoActualEliminacion?.fase === 'coincidencia' ? 'rgba(224,36,36,0.06)'
                        : pasoActualEliminacion?.fase === 'eliminado' ? 'rgba(224,36,36,0.06)'
                        : pasoActualEliminacion?.fase === 'completado' ? 'rgba(16,185,129,0.06)'
                        : 'rgba(30,39,97,0.04)',
                      px: 2, py: 1.5, borderRadius: '0 8px 8px 0', mb: 2, minHeight: 48, display: 'flex', alignItems: 'center',
                      transition: 'all 0.3s ease',
                    }}>
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>
                        {pasoActualEliminacion?.mensaje || 'Esperando...'}
                      </Typography>
                    </Box>
                    <SimulationControls
                      indice={simEliminacion.indice} maxPasos={pasosEliminacion.length}
                      reproduciendo={simEliminacion.reproduciendo} velocidad={simEliminacion.velocidad}
                      onSetIndice={simEliminacion.setIndice} onSetReproduciendo={simEliminacion.setReproduciendo} onSetVelocidad={simEliminacion.setVelocidad}
                    />
                  </Box>
                )}
              </CardContent>
            </Card>
          </Box>

          {/* ── Columna lateral: Complejidad ──────────────── */}
          <Box>
            <Card sx={{ position: 'sticky', top: 16 }}>
              <CardContent>
                <Typography variant="h6" color="primary.main" sx={{ mb: 2 }}>Complejidad (I/O)</Typography>
                <Stack sx={{ gap: 1.5 }}>
                  {[
                    { label: 'Mejor caso',     valor: comp.mejor    },
                    { label: 'Caso promedio',   valor: comp.promedio },
                    { label: 'Peor caso',       valor: comp.peor     },
                    { label: 'Espacio aux.',    valor: comp.espacio  },
                  ].map(({ label, valor }) => (
                    <Box key={label} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Typography variant="body2" color="text.secondary">{label}</Typography>
                      <Typography variant="body1" sx={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'secondary.main' }}>
                        {valor}
                      </Typography>
                    </Box>
                  ))}
                </Stack>
                <Divider sx={{ my: 2 }} />
                <Typography variant="caption" color="text.secondary">{comp.nota}</Typography>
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
