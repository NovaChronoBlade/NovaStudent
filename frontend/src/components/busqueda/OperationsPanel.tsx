/**
 * OperationsPanel — Buscar / Editar / Eliminar sobre la estructura.
 * Para arrays: usa algoritmos secuencial/binaria + animación.
 * Para hash: usa generarPasosBusquedaHash.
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
import { SimulationControls } from '../shared/SimulationControls'
import { useSimulation } from '../shared/useSimulation'
import { rangoSegunLongitud} from '../../algorithms/types'
import type { TemaAlgoritmo, PasoSecuencial, PasoBinaria, PasoHash, ConfigEstructura } from '../../algorithms/types'
import { busquedaSecuencial, busquedaBinaria } from '../../algorithms/busqueda'
import { generarPasosBusquedaHash } from '../../algorithms/hashing'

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

type TabOp = 'buscar' | 'editar' | 'eliminar'

// ---------------------------------------------------------------------------
// Sub-hook de simulación para la búsqueda
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Componente
// ---------------------------------------------------------------------------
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

  // Valores disponibles para seleccionar en editar/eliminar
  const valoresExistentes = useMemo(() => {
    if (tipo === 'hashing') return tabla.flat()
    return slots.filter((v): v is number => v !== null)
  }, [tipo, slots, tabla])

  // ----- BUSCAR -----
  const [pasosBusqueda, setPasosBusqueda] = useState<(PasoSecuencial | PasoBinaria | PasoHash)[]>([])
  const [busquedaActiva, setBusquedaActiva] = useState(false)
  const sim = useSimulation(pasosBusqueda.length || 1, 1000)
  const pasoActualBusqueda = pasosBusqueda[sim.indice]

  React.useEffect(() => {
    if (busquedaActiva && pasosBusqueda.length > 0) {
      onPasoChange?.(pasoActualBusqueda)
    } else {
      onPasoChange?.(undefined)
    }
  }, [busquedaActiva, pasosBusqueda, sim.indice, pasoActualBusqueda, onPasoChange])

  const { min: vMin, max: vMax } = rangoSegunLongitud(config.longitud)

  // Search form with explicit string type for react-hook-form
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
    sim.reiniciar()
    setBusquedaActiva(true)
  }

  // ----- ELIMINAR -----
  const [eliminarVal, setEliminarVal] = useState<number | ''>('')
  const [confirmOpen, setConfirmOpen] = useState(false)

  const handleConfirmarEliminar = () => {
    if (eliminarVal === '') return
    if (tipo === 'hashing') onEliminarHash?.(eliminarVal as number)
    else onEliminarArray?.(eliminarVal as number)
    showSnack(`Valor ${eliminarVal} eliminado.`, 'success')
    setEliminarVal('')
    setConfirmOpen(false)
  }

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------
  return (
    <Box>
      {/* Tabs de operación */}
      <Tabs
        value={tabOp}
        onChange={(_, v) => { setTabOp(v); setBusquedaActiva(false) }}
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

              {/* Controles */}
              <SimulationControls
                indice={sim.indice}
                maxPasos={pasosBusqueda.length}
                reproduciendo={sim.reproduciendo}
                velocidad={sim.velocidad}
                onSetIndice={sim.setIndice}
                onSetReproduciendo={sim.setReproduciendo}
                onSetVelocidad={sim.setVelocidad}
              />
            </Box>
          )}
        </Box>
      )}

      {/* ── ELIMINAR ── */}
      {tabOp === 'eliminar' && (
        <Box>
          {valoresExistentes.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              No hay valores en la estructura para eliminar.
            </Typography>
          ) : (
            <>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Selecciona un valor para eliminarlo de la estructura.
              </Typography>
              <Stack sx={{ flexDirection: { xs: 'column', sm: 'row' }, gap: 1.5, alignItems: 'flex-start' }}>
                <FormControl size="small" sx={{ minWidth: 150 }}>
                  <InputLabel>Valor</InputLabel>
                  <Select value={eliminarVal} label="Valor" onChange={e => setEliminarVal(e.target.value as number)}>
                    {valoresExistentes.map(v => (
                      <MenuItem key={v} value={v}>{v}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <Button
                  variant="contained"
                  color="error"
                  startIcon={<DeleteIcon />}
                  onClick={() => setConfirmOpen(true)}
                  disabled={eliminarVal === ''}
                  sx={{ textTransform: 'none', fontWeight: 600 }}
                >
                  Eliminar valor
                </Button>
                {onLimpiarTodo && (
                  <Button
                    variant="outlined"
                    color="error"
                    startIcon={<DeleteIcon />}
                    onClick={onLimpiarTodo}
                    sx={{ textTransform: 'none', fontWeight: 600, ml: { sm: 'auto' } }}
                  >
                    Limpiar todo
                  </Button>
                )}
              </Stack>
            </>
          )}
        </Box>
      )}

      {/* Diálogo de confirmación de eliminación */}
      <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>¿Eliminar valor?</DialogTitle>
        <DialogContent>
          <Typography>
            ¿Confirmas eliminar el valor <strong>{eliminarVal}</strong> de la estructura?
            Esta acción no se puede deshacer.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmOpen(false)} sx={{ textTransform: 'none' }}>Cancelar</Button>
          <Button onClick={handleConfirmarEliminar} color="error" variant="contained" sx={{ textTransform: 'none' }}>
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
