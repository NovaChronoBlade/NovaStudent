/**
 * OperationsPanel — Buscar / Editar / Eliminar sobre la estructura.
 * Para arrays: usa algoritmos secuencial/binaria + animación interactiva y reproductor.
 * Para hash: usa transformaciones de clave + colisiones + animación interactiva y reproductor.
 */
import React, { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Snackbar,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
  type AlertColor,
} from '@mui/material'
import SearchIcon from '@mui/icons-material/Search'
import DeleteIcon from '@mui/icons-material/Delete'
import PlayArrowIcon from '@mui/icons-material/PlayArrow'
import FlashOnIcon from '@mui/icons-material/FlashOn'
import { SimulationControls } from '../shared/SimulationControls'
import { useSimulation } from '../shared/useSimulation'
import { rangoSegunLongitud } from '../../algorithms/types'
import type { TemaAlgoritmo, PasoSecuencial, PasoBinaria, PasoHash, ConfigEstructura } from '../../algorithms/types'
import { busquedaSecuencial, busquedaBinaria, eliminacionSecuencial, eliminacionBinaria } from '../../algorithms/busqueda'
import { generarPasosBusquedaHash, generarPasosEliminacionHash } from '../../algorithms/hashing'

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------
interface OperationsPanelProps {
  tipo: TemaAlgoritmo
  config: ConfigEstructura
  // Para array (secuencial/binaria): slots con nulls
  slots?: (number | null)[]
  // Para hash: tabla de cadenas
  tabla?: number[][]
  onEditarArray?: (viejo: number, nuevo: number) => void
  onEliminarArray?: (valor: number) => void
  onEliminarHash?: (valor: number) => void
  onLimpiarTodo?: () => void
  onPasoChange?: (paso: PasoSecuencial | PasoBinaria | PasoHash | undefined) => void
}

type TabOp = 'buscar' | 'eliminar'

export const OperationsPanel: React.FC<OperationsPanelProps> = ({
  tipo,
  config,
  slots = [],
  tabla = [],
  onEliminarArray,
  onEliminarHash,
  onLimpiarTodo,
  onPasoChange,
}) => {
  const [tabOp, setTabOp] = useState<TabOp>('buscar')
  const [snackbar, setSnackbar] = useState<{ open: boolean; msg: string; sev: AlertColor }>({
    open: false, msg: '', sev: 'info',
  })
  const closeSnack = () => setSnackbar(s => ({ ...s, open: false }))
  const showSnack = (msg: string, sev: AlertColor = 'error') =>
    setSnackbar({ open: true, msg, sev })

  const { min: vMin, max: vMax } = rangoSegunLongitud(config.longitud)

  // Valores disponibles para seleccionar en eliminar
  const valoresExistentes = useMemo(() => {
    if (tipo === 'hashing') return tabla.flat()
    return slots.filter((v): v is number => v !== null)
  }, [tipo, slots, tabla])

  // ----- 1. BUSCAR -----
  const [pasosBusqueda, setPasosBusqueda] = useState<(PasoSecuencial | PasoBinaria | PasoHash)[]>([])
  const [busquedaActiva, setBusquedaActiva] = useState(false)
  const simBusqueda = useSimulation(pasosBusqueda.length || 1, 1000)
  const pasoActualBusqueda = pasosBusqueda[simBusqueda.indice]

  interface SearchData { target: string | number }
  const searchSchema = z.object({
    target: z.union([z.string(), z.number()]).transform(v => Number(v)).pipe(
      z.number().int().min(vMin, `Min ${vMin}`).max(vMax, `Max ${vMax}`)
    )
  })
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const searchForm = useForm<SearchData>({ resolver: zodResolver(searchSchema) as any })

  const handleBuscar = (data: SearchData) => {
    const arr = slots.filter((v): v is number => v !== null)
    const targetNum = Number(data.target)
    if (tipo !== 'hashing' && arr.length === 0) {
      showSnack('La estructura está vacía. Inserta valores antes de buscar.')
      return
    }
    if (tipo === 'hashing' && tabla.every(c => c.length === 0)) {
      showSnack('La tabla hash está vacía. Inserta valores antes de buscar.')
      return
    }
    const pasos =
      tipo === 'secuencial' ? busquedaSecuencial(arr, targetNum)
      : tipo === 'binaria'  ? busquedaBinaria(arr, targetNum)
      : generarPasosBusquedaHash(tabla, targetNum, config.funcionHash, config.resolutor, config.longitud)
    setPasosBusqueda(pasos)
    simBusqueda.reiniciar()
    setBusquedaActiva(true)
    setEliminacionActiva(false)
  }

  // ----- 2. ELIMINAR -----
  const [pasosEliminacion, setPasosEliminacion] = useState<(PasoSecuencial | PasoBinaria | PasoHash)[]>([])
  const [eliminacionActiva, setEliminacionActiva] = useState(false)
  const simEliminacion = useSimulation(pasosEliminacion.length || 1, 1000)
  const pasoActualEliminacion = pasosEliminacion[simEliminacion.indice]

  const [eliminarVal, setEliminarVal] = useState<number | ''>('')
  const [confirmOpen, setConfirmOpen] = useState(false)

  // Iniciar animación interactiva de eliminación
  const handleAnimarEliminar = (targetVal?: number) => {
    const targetNum = targetVal !== undefined ? targetVal : Number(eliminarVal)
    if (isNaN(targetNum)) {
      showSnack('Por favor selecciona o ingresa un valor válido.')
      return
    }

    const arr = slots.filter((v): v is number => v !== null)
    if (tipo !== 'hashing' && arr.length === 0) {
      showSnack('La estructura está vacía. No hay elementos para eliminar.')
      return
    }
    if (tipo === 'hashing' && tabla.every(c => c.length === 0)) {
      showSnack('La tabla hash está vacía. No hay elementos para eliminar.')
      return
    }

    const pasos =
      tipo === 'secuencial' ? eliminacionSecuencial(slots, targetNum)
      : tipo === 'binaria'  ? eliminacionBinaria(slots, targetNum)
      : generarPasosEliminacionHash(tabla, targetNum, config.funcionHash, config.resolutor, config.longitud)

    setPasosEliminacion(pasos)
    simEliminacion.reiniciar()
    setEliminacionActiva(true)
    setBusquedaActiva(false)

    // Si el elemento fue encontrado en la secuencia de pasos, aplicar mutación al estado
    const encontrado = pasos.some(p => p.fase === 'coincidencia' || ('encontrado' in p && p.encontrado))
    if (encontrado) {
      if (tipo === 'hashing') {
        onEliminarHash?.(targetNum)
      } else {
        onEliminarArray?.(targetNum)
      }
      showSnack(`Iniciando simulación interactiva para eliminar ${targetNum}.`, 'info')
    } else {
      showSnack(`El valor ${targetNum} no se encuentra en la estructura.`, 'warning')
    }
  }

  // Eliminación directa sin reproductor (con diálogo de confirmación)
  const handleConfirmarEliminarDirecto = () => {
    if (eliminarVal === '') return
    if (tipo === 'hashing') onEliminarHash?.(eliminarVal as number)
    else onEliminarArray?.(eliminarVal as number)
    showSnack(`Valor ${eliminarVal} eliminado directamente.`, 'success')
    setEliminarVal('')
    setConfirmOpen(false)
    setEliminacionActiva(false)
    setPasosEliminacion([])
  }

  // ----- PROPAGACIÓN DEL PASO ACTIVO AL VISUALIZADOR -----
  React.useEffect(() => {
    if (tabOp === 'buscar' && busquedaActiva && pasosBusqueda.length > 0) {
      onPasoChange?.(pasosBusqueda[simBusqueda.indice])
    } else if (tabOp === 'eliminar' && eliminacionActiva && pasosEliminacion.length > 0) {
      onPasoChange?.(pasosEliminacion[simEliminacion.indice])
    } else {
      onPasoChange?.(undefined)
    }
  }, [
    tabOp,
    busquedaActiva,
    pasosBusqueda,
    simBusqueda.indice,
    eliminacionActiva,
    pasosEliminacion,
    simEliminacion.indice,
    onPasoChange,
  ])

  // Limpieza al cambiar de pestaña
  const handleTabChange = (_: React.SyntheticEvent, newTab: TabOp) => {
    setTabOp(newTab)
    setBusquedaActiva(false)
    setEliminacionActiva(false)
    setPasosBusqueda([])
    setPasosEliminacion([])
    onPasoChange?.(undefined)
  }

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------
  return (
    <Box>
      {/* Tabs de operación */}
      <Tabs
        value={tabOp}
        onChange={handleTabChange}
        sx={{ mb: 2, borderBottom: '1px solid', borderColor: 'divider' }}
        textColor="primary"
        indicatorColor="secondary"
      >
        <Tab value="buscar"   icon={<SearchIcon sx={{ fontSize: 18 }} />} iconPosition="start" label="Buscar" />
        <Tab value="eliminar" icon={<DeleteIcon sx={{ fontSize: 18 }} />} iconPosition="start" label="Eliminar" />
      </Tabs>

      {/* ── BUSCAR ── */}
      {tabOp === 'buscar' && (
        <Box>
          <Box
            component="form"
            onSubmit={searchForm.handleSubmit(handleBuscar)}
          >
            <Stack sx={{ flexDirection: { xs: 'column', sm: 'row' }, gap: 1.5, alignItems: 'flex-start', mb: 2 }}>
              <TextField
                {...searchForm.register('target')}
                label="Valor a buscar"
                type="number"
                size="small"
                error={!!searchForm.formState.errors.target}
                helperText={searchForm.formState.errors.target?.message || `Rango: ${vMin}–${vMax}`}
                sx={{ minWidth: 180 }}
              />
              <Button
                type="submit"
                variant="contained"
                color="primary"
                startIcon={<SearchIcon />}
                sx={{ textTransform: 'none', fontWeight: 600 }}
              >
                Buscar
              </Button>
              {busquedaActiva && (
                <Button
                  type="button"
                  variant="text"
                  size="small"
                  onClick={() => { setBusquedaActiva(false); setPasosBusqueda([]) }}
                  sx={{ textTransform: 'none', color: 'text.secondary' }}
                >
                  Limpiar animación
                </Button>
              )}
            </Stack>
          </Box>

          {busquedaActiva && pasosBusqueda.length > 0 && (
            <Box>
              {/* Mensaje del paso */}
              <Box
                sx={{
                  borderLeft: '4px solid',
                  borderColor: 'secondary.main',
                  bgcolor: 'rgba(0,194,168,0.05)',
                  px: 2, py: 1.5, borderRadius: '0 8px 8px 0', mb: 2,
                  minHeight: 48, display: 'flex', alignItems: 'center',
                }}
              >
                <Typography variant="body2" sx={{ fontWeight: 500 }}>
                  {pasoActualBusqueda
                    ? 'mensaje' in pasoActualBusqueda ? pasoActualBusqueda.mensaje : ''
                    : 'Esperando...'}
                </Typography>
              </Box>

              {/* Controles de Simulación (Reproductor) */}
              <SimulationControls
                indice={simBusqueda.indice}
                maxPasos={pasosBusqueda.length}
                reproduciendo={simBusqueda.reproduciendo}
                velocidad={simBusqueda.velocidad}
                onSetIndice={simBusqueda.setIndice}
                onSetReproduciendo={simBusqueda.setReproduciendo}
                onSetVelocidad={simBusqueda.setVelocidad}
              />
            </Box>
          )}
        </Box>
      )}

      {/* ── ELIMINAR ── */}
      {tabOp === 'eliminar' && (
        <Box>
          {valoresExistentes.length === 0 && !eliminacionActiva ? (
            <Typography variant="body2" color="text.secondary">
              No hay valores en la estructura para eliminar.
            </Typography>
          ) : (
            <>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Selecciona un valor para visualizar el proceso de búsqueda, eliminación y compactación paso a paso.
              </Typography>
              <Stack sx={{ flexDirection: { xs: 'column', sm: 'row' }, gap: 1.5, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                <FormControl size="small" sx={{ minWidth: 150 }}>
                  <InputLabel>Valor a eliminar</InputLabel>
                  <Select
                    value={eliminarVal}
                    label="Valor a eliminar"
                    onChange={e => setEliminarVal(e.target.value as number)}
                  >
                    {valoresExistentes.map((v, i) => (
                      <MenuItem key={`${v}-${i}`} value={v}>{v}</MenuItem>
                    ))}
                  </Select>
                </FormControl>

                {/* Botón principal: Eliminar con animación y reproductor */}
                <Button
                  variant="contained"
                  color="error"
                  startIcon={<PlayArrowIcon />}
                  onClick={() => handleAnimarEliminar()}
                  disabled={eliminarVal === ''}
                  sx={{ textTransform: 'none', fontWeight: 600 }}
                >
                  Animar Eliminación
                </Button>

                {/* Botón secundario: Eliminación directa */}
                <Button
                  variant="outlined"
                  color="error"
                  startIcon={<FlashOnIcon />}
                  onClick={() => setConfirmOpen(true)}
                  disabled={eliminarVal === ''}
                  sx={{ textTransform: 'none', fontWeight: 500 }}
                >
                  Directo
                </Button>

                {eliminacionActiva && (
                  <Button
                    type="button"
                    variant="text"
                    size="small"
                    onClick={() => { setEliminacionActiva(false); setPasosEliminacion([]) }}
                    sx={{ textTransform: 'none', color: 'text.secondary' }}
                  >
                    Limpiar animación
                  </Button>
                )}

                {onLimpiarTodo && (
                  <Button
                    variant="outlined"
                    color="inherit"
                    startIcon={<DeleteIcon />}
                    onClick={onLimpiarTodo}
                    sx={{ textTransform: 'none', fontWeight: 500, ml: { sm: 'auto' } }}
                  >
                    Limpiar todo
                  </Button>
                )}
              </Stack>
            </>
          )}

          {/* Animación interactiva de eliminación y reproductor */}
          {eliminacionActiva && pasosEliminacion.length > 0 && (
            <Box sx={{ mt: 2.5 }}>
              {/* Mensaje del paso */}
              <Box
                sx={{
                  borderLeft: '4px solid',
                  borderColor:
                    pasoActualEliminacion?.fase === 'coincidencia'
                      ? '#E02424'
                      : pasoActualEliminacion?.fase === 'desplazamiento'
                      ? '#F59E0B'
                      : pasoActualEliminacion?.fase === 'eliminado'
                      ? '#E02424'
                      : pasoActualEliminacion?.fase === 'completado'
                      ? 'secondary.main'
                      : pasoActualEliminacion?.fase === 'no_encontrado'
                      ? 'error.main'
                      : 'primary.main',
                  bgcolor:
                    pasoActualEliminacion?.fase === 'coincidencia'
                      ? 'rgba(224,36,36,0.06)'
                      : pasoActualEliminacion?.fase === 'desplazamiento'
                      ? 'rgba(245,158,11,0.08)'
                      : pasoActualEliminacion?.fase === 'eliminado'
                      ? 'rgba(224,36,36,0.06)'
                      : pasoActualEliminacion?.fase === 'completado'
                      ? 'rgba(0,194,168,0.06)'
                      : 'rgba(30,39,97,0.04)',
                  px: 2, py: 1.5, borderRadius: '0 8px 8px 0', mb: 2,
                  minHeight: 48, display: 'flex', alignItems: 'center',
                  transition: 'all 0.3s ease',
                }}
              >
                <Typography variant="body2" sx={{ fontWeight: 500 }}>
                  {pasoActualEliminacion
                    ? 'mensaje' in pasoActualEliminacion ? pasoActualEliminacion.mensaje : ''
                    : 'Esperando...'}
                </Typography>
              </Box>

              {/* Controles de Simulación (Reproductor) */}
              <SimulationControls
                indice={simEliminacion.indice}
                maxPasos={pasosEliminacion.length}
                reproduciendo={simEliminacion.reproduciendo}
                velocidad={simEliminacion.velocidad}
                onSetIndice={simEliminacion.setIndice}
                onSetReproduciendo={simEliminacion.setReproduciendo}
                onSetVelocidad={simEliminacion.setVelocidad}
              />
            </Box>
          )}
        </Box>
      )}

      {/* Diálogo de confirmación de eliminación directa */}
      <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>¿Eliminar valor directamente?</DialogTitle>
        <DialogContent>
          <Typography>
            ¿Confirmas eliminar el valor <strong>{eliminarVal}</strong> de la estructura sin animar los pasos?
            Esta acción se aplicará inmediatamente.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmOpen(false)} sx={{ textTransform: 'none' }}>Cancelar</Button>
          <Button onClick={handleConfirmarEliminarDirecto} color="error" variant="contained" sx={{ textTransform: 'none' }}>
            Eliminar
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={closeSnack}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity={snackbar.sev} onClose={closeSnack} variant="filled">
          {snackbar.msg}
        </Alert>
      </Snackbar>
    </Box>
  )
}

