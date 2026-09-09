/**
 * OperationsPanel — Buscar / Eliminar sobre la estructura.
 * Para arrays: usa algoritmos secuencial/binaria + animación interactiva y reproductor.
 * Para hash: usa transformaciones de clave + colisiones + animación interactiva y reproductor.
 */
import React, { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Alert,
  Box,
  Button,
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
import { rangoSegunLongitud } from '../../algorithms/types'
import type { TemaAlgoritmo, PasoSecuencial, PasoBinaria, PasoHash, ConfigEstructura } from '../../algorithms/types'
import { busquedaSecuencial, busquedaBinaria, eliminacionSecuencial, eliminacionBinaria } from '../../algorithms/busqueda'
import { generarPasosBusquedaHash, generarPasosEliminacionHash } from '../../algorithms/hashing'
import { busquedaArbolDigital, busquedaArbolResiduo, eliminacionArbolDigital, eliminacionArbolResiduo } from '../../algorithms/digitalTrees'
import type { PasoArbol } from '../../algorithms/types'
import {
  busquedaSecuencialBloques,
  busquedaIndexadaBloques,
  busquedaHashingBloques,
  busquedaArbolBBloques,
  eliminacionSecuencialBloques,
  eliminacionIndexadaBloques,
  eliminacionHashingBloques,
  eliminacionArbolBBloques,
  type BloqueDatos,
} from '../../algorithms/externalSearch'
import type { PasoExterna } from '../../algorithms/types'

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
  // Para búsqueda externa: bloques de datos
  bloques?: BloqueDatos[]
  
  onEditarArray?: (viejo: number, nuevo: number) => void
  onEliminarArray?: (valor: number) => void
  onEliminarHash?: (valor: number) => void
  onEliminarExterna?: (valor: number) => void
  onLimpiarTodo?: () => void
  onPasoChange?: (paso: PasoSecuencial | PasoBinaria | PasoHash | PasoArbol | PasoExterna | undefined) => void
}

type TabOp = 'buscar' | 'eliminar'

export const OperationsPanel: React.FC<OperationsPanelProps> = ({
  tipo,
  config,
  slots = [],
  tabla = [],
  bloques = [],
  onEliminarArray,
  onEliminarHash,
  onEliminarExterna,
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

  // ----- 1. BUSCAR -----
  const [pasosBusqueda, setPasosBusqueda] = useState<(PasoSecuencial | PasoBinaria | PasoHash | PasoArbol | PasoExterna)[]>([])
  const [busquedaActiva, setBusquedaActiva] = useState(false)
  const simBusqueda = useSimulation(pasosBusqueda.length || 1, 1000)
  const pasoActualBusqueda = pasosBusqueda[simBusqueda.indice]

  interface OperationFormData { target: string | number }
  
  const isArbol = tipo === 'arbol_digital' || tipo === 'arbol_residuo';
  const isExterna = ['secuencial-externa', 'binaria-indexada', 'hashing-externo', 'arboles-b'].includes(tipo)

  const opSchema = z.object({
    target: isArbol ? z.string() : z.union([z.string(), z.number()]).transform(v => Number(v)).pipe(
      z.number().int().min(vMin, `Min ${vMin}`).max(vMax, `Max ${vMax}`)
    )
  })

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const searchForm = useForm<OperationFormData>({ resolver: zodResolver(opSchema) as any })
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const deleteForm = useForm<OperationFormData>({ resolver: zodResolver(opSchema) as any })

  const handleBuscar = (data: OperationFormData) => {
    if (isExterna && bloques.length === 0) {
      showSnack('La estructura está vacía. Inserta claves antes de buscar.')
      return
    }
    if (!isExterna && tipo !== 'hashing' && slots.length === 0) {
      showSnack('La estructura está vacía. Inserta claves antes de buscar.')
      return
    }
    if (tipo === 'hashing' && tabla.every(c => c.length === 0)) {
      showSnack('La tabla hash está vacía. Inserta claves antes de buscar.')
      return
    }

    let pasos: (PasoSecuencial | PasoBinaria | PasoHash | PasoArbol | PasoExterna)[]
    if (isExterna) {
      const targetNum = Number(data.target)
      pasos = tipo === 'binaria-indexada' ? busquedaIndexadaBloques(bloques, targetNum)
            : tipo === 'hashing-externo' ? busquedaHashingBloques(bloques, targetNum)
            : tipo === 'arboles-b' ? busquedaArbolBBloques(bloques, targetNum)
            : busquedaSecuencialBloques(bloques, targetNum)
    } else if (isArbol) {
      const arr = slots as unknown as string[];
      const targetStr = String(data.target);
      pasos = tipo === 'arbol_digital' ? busquedaArbolDigital(arr, targetStr) : busquedaArbolResiduo(arr, targetStr);
    } else {
      const arr = slots.filter((v): v is number => v !== null);
      const targetNum = Number(data.target);
      pasos = tipo === 'secuencial' ? busquedaSecuencial(arr, targetNum)
        : tipo === 'binaria'  ? busquedaBinaria(arr, targetNum)
        : generarPasosBusquedaHash(tabla, targetNum, config.funcionHash, config.resolutor, config.longitud);
    }

    setPasosBusqueda(pasos)
    simBusqueda.reiniciar()
    setBusquedaActiva(true)
    setEliminacionActiva(false)
  }

  // ----- 2. ELIMINAR -----
  const [pasosEliminacion, setPasosEliminacion] = useState<(PasoSecuencial | PasoBinaria | PasoHash | PasoArbol | PasoExterna)[]>([])
  const [eliminacionActiva, setEliminacionActiva] = useState(false)
  const simEliminacion = useSimulation(pasosEliminacion.length || 1, 1000)
  const pasoActualEliminacion = pasosEliminacion[simEliminacion.indice]

  const handleEliminar = (data: OperationFormData) => {
    if (isExterna && bloques.length === 0) {
      showSnack('La estructura está vacía. No hay elementos para eliminar.')
      return
    }
    if (!isExterna && tipo !== 'hashing' && slots.length === 0) {
      showSnack('La estructura está vacía. No hay elementos para eliminar.')
      return
    }
    if (tipo === 'hashing' && tabla.every(c => c.length === 0)) {
      showSnack('La tabla hash está vacía. No hay elementos para eliminar.')
      return
    }

    let pasos: (PasoSecuencial | PasoBinaria | PasoHash | PasoArbol | PasoExterna)[]
    if (isExterna) {
      const targetNum = Number(data.target)
      const bSize = config.b || 4
      pasos = tipo === 'binaria-indexada' ? eliminacionIndexadaBloques(bloques, targetNum, bSize)
            : tipo === 'hashing-externo' ? eliminacionHashingBloques(bloques, targetNum, bSize)
            : tipo === 'arboles-b' ? eliminacionArbolBBloques(bloques, targetNum, bSize)
            : eliminacionSecuencialBloques(bloques, targetNum, bSize)
    } else if (isArbol) {
      const arr = slots as unknown as string[];
      const targetStr = String(data.target);
      pasos = tipo === 'arbol_digital' ? eliminacionArbolDigital(arr, targetStr) : eliminacionArbolResiduo(arr, targetStr);
    } else {
      const targetNum = Number(data.target);
      pasos = tipo === 'secuencial' ? eliminacionSecuencial(slots as number[], targetNum)
        : tipo === 'binaria'  ? eliminacionBinaria(slots as number[], targetNum)
        : generarPasosEliminacionHash(tabla, targetNum, config.funcionHash, config.resolutor, config.longitud);
    }

    setPasosEliminacion(pasos)
    simEliminacion.reiniciar()
    setEliminacionActiva(true)
    setBusquedaActiva(false)

    const targetVal = isArbol ? String(data.target) : Number(data.target);
    const encontrado = pasos.some(p => p.fase === 'coincidencia' || ('encontrado' in p && p.encontrado))

    if (encontrado) {
      setPendingDeletion({ targetVal, applied: false })
      showSnack(`Iniciando simulación interactiva para eliminar ${targetVal}.`, 'info')
    } else {
      setPendingDeletion(null)
      showSnack(`La clave ${targetVal} no se encontró en la estructura.`, 'warning')
    }
  }

  // Effect to apply deletion AFTER animation finishes
  const [pendingDeletion, setPendingDeletion] = useState<{targetVal: number | string, applied: boolean} | null>(null)

  React.useEffect(() => {
    if (pendingDeletion && !pendingDeletion.applied) {
      const isFinished = simEliminacion.indice === pasosEliminacion.length - 1;
      const pasoActual = pasosEliminacion[simEliminacion.indice];
      const isEliminadoFase = pasoActual && ('fase' in pasoActual) && (pasoActual.fase === 'eliminado' || pasoActual.fase === 'completado');
      
      if (isFinished || isEliminadoFase) {
        if (isExterna && onEliminarExterna) {
          onEliminarExterna(pendingDeletion.targetVal as number)
        } else if (isArbol) {
          if (onEliminarArray) onEliminarArray(pendingDeletion.targetVal as any)
        } else if (tipo === 'hashing' && onEliminarHash) {
          onEliminarHash(pendingDeletion.targetVal as number)
        } else if (onEliminarArray) {
          onEliminarArray(pendingDeletion.targetVal as number)
        }
        setPendingDeletion(prev => prev ? { ...prev, applied: true } : null)
      }
    }
  }, [simEliminacion.indice, pasosEliminacion, tabOp, eliminacionActiva, pendingDeletion, tipo, onEliminarHash, onEliminarArray, isArbol, isExterna, onEliminarExterna])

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
                label="Clave a buscar"
                type={isArbol ? "text" : "number"}
                size="small"
                error={!!searchForm.formState.errors.target}
                helperText={searchForm.formState.errors.target?.message || (isArbol ? 'Admite caracteres ASCII' : `Rango: ${vMin}–${vMax}`)}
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
                initialMinimized={isArbol}
              />
            </Box>
          )}
        </Box>
      )}

      {/* ── ELIMINAR ── */}
      {tabOp === 'eliminar' && (
        <Box>
          <Box
            component="form"
            onSubmit={deleteForm.handleSubmit(handleEliminar)}
          >
            <Stack sx={{ flexDirection: { xs: 'column', sm: 'row' }, gap: 1.5, alignItems: 'flex-start', mb: 2, flexWrap: 'wrap' }}>
              <TextField
                {...deleteForm.register('target')}
                label="Clave a eliminar"
                type={isArbol ? "text" : "number"}
                size="small"
                error={!!deleteForm.formState.errors.target}
                helperText={deleteForm.formState.errors.target?.message || (isArbol ? 'Admite caracteres ASCII' : `Rango: ${vMin}–${vMax}`)}
                sx={{ minWidth: 180 }}
              />
              <Button
                type="submit"
                variant="contained"
                color="error"
                startIcon={<DeleteIcon />}
                sx={{ textTransform: 'none', fontWeight: 600 }}
              >
                Eliminar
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
          </Box>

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
                initialMinimized={isArbol}
              />
            </Box>
          )}
        </Box>
      )}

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


