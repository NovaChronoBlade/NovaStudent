import React, { useState } from 'react'
import {
  Box,
  Button,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material'
import SearchIcon from '@mui/icons-material/Search'
import DeleteIcon from '@mui/icons-material/Delete'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { SimulationControls } from '../shared/SimulationControls'
import { useSimulation } from '../shared/useSimulation'

type TabOp = 'buscar' | 'eliminar'

export interface AnimFrame {
  resaltados: Record<string | number, string>
  mensaje?: { texto: string; tipo: 'success' | 'warning' | 'danger' | 'info' }
  fase?: string
  arregloSnapshot?: (string | null)[]
  estadoSnapshot?: any
}

export interface OperationsExtProps {
  digitosClave: number
  onBuscar: (clave: string) => void
  onEliminar: (clave: string) => void
  onLimpiarTodo?: () => void
  framesBusqueda?: AnimFrame[]
  framesEliminacion?: AnimFrame[]
  onFrameChange?: (frame: AnimFrame | null) => void
  onLimpiarAnimacion?: () => void
}

interface OperationFormData {
  target: string
}

export const OperationsExt: React.FC<OperationsExtProps> = ({
  digitosClave,
  onBuscar,
  onEliminar,
  onLimpiarTodo,
  framesBusqueda = [],
  framesEliminacion = [],
  onFrameChange,
  onLimpiarAnimacion,
}) => {
  const [tabOp, setTabOp] = useState<TabOp>('buscar')
  
  const simBusqueda = useSimulation(framesBusqueda.length || 1, 1000)
  const simEliminacion = useSimulation(framesEliminacion.length || 1, 1000)

  const opSchema = z.object({
    target: z.string().length(digitosClave, `La clave debe tener exactamente ${digitosClave} dígitos`).regex(/^\d+$/, 'Solo números permitidos')
  })

  const searchForm = useForm<OperationFormData>({ resolver: zodResolver(opSchema) })
  const deleteForm = useForm<OperationFormData>({ resolver: zodResolver(opSchema) })

  const onFrameChangeRef = React.useRef(onFrameChange)
  onFrameChangeRef.current = onFrameChange

  const handleBuscar = (data: OperationFormData) => {
    onLimpiarAnimacion?.()
    simBusqueda.reiniciar()
    onBuscar(data.target)
    searchForm.reset()
  }

  const handleEliminar = (data: OperationFormData) => {
    onLimpiarAnimacion?.()
    simEliminacion.reiniciar()
    onEliminar(data.target)
    deleteForm.reset()
  }

  const handleTabChange = (_: React.SyntheticEvent, newTab: TabOp) => {
    setTabOp(newTab)
    searchForm.reset()
    deleteForm.reset()
    onLimpiarAnimacion?.()
  }

  const handleLimpiarTodo = () => {
    simBusqueda.reiniciar()
    simEliminacion.reiniciar()
    searchForm.reset()
    deleteForm.reset()
    onLimpiarAnimacion?.()
    onFrameChangeRef.current?.(null)
    onLimpiarTodo?.()
  }

  // Notificar cambios de frame de simulación sin recrear bucles infinitos
  React.useEffect(() => {
    if (tabOp === 'buscar' && framesBusqueda.length > 0) {
      const frame = framesBusqueda[simBusqueda.indice]
      if (frame) onFrameChangeRef.current?.(frame)
    } else if (tabOp === 'eliminar' && framesEliminacion.length > 0) {
      const frame = framesEliminacion[simEliminacion.indice]
      if (frame) onFrameChangeRef.current?.(frame)
    } else {
      onFrameChangeRef.current?.(null)
    }
  }, [tabOp, framesBusqueda, simBusqueda.indice, framesEliminacion, simEliminacion.indice])

  // Si se vacían los frames desde afuera (ej. limpiar), reiniciar simulaciones
  React.useEffect(() => {
    if (framesBusqueda.length === 0) {
      simBusqueda.reiniciar()
    }
  }, [framesBusqueda.length])

  React.useEffect(() => {
    if (framesEliminacion.length === 0) {
      simEliminacion.reiniciar()
    }
  }, [framesEliminacion.length])

  const currentFrameBusqueda = framesBusqueda.length > 0 ? framesBusqueda[simBusqueda.indice] : null
  const currentFrameEliminacion = framesEliminacion.length > 0 ? framesEliminacion[simEliminacion.indice] : null

  return (
    <Box>
      <Tabs
        value={tabOp}
        onChange={handleTabChange}
        sx={{ mb: 2, borderBottom: '1px solid', borderColor: 'divider' }}
        textColor="primary"
        indicatorColor="secondary"
      >
        <Tab value="buscar" icon={<SearchIcon sx={{ fontSize: 18 }} />} iconPosition="start" label="Buscar" />
        <Tab value="eliminar" icon={<DeleteIcon sx={{ fontSize: 18 }} />} iconPosition="start" label="Eliminar" />
      </Tabs>

      {tabOp === 'buscar' && (
        <Box>
          <Box component="form" onSubmit={searchForm.handleSubmit(handleBuscar)}>
            <Stack sx={{ flexDirection: { xs: 'column', sm: 'row' }, gap: 1.5, alignItems: 'flex-start', mb: 2 }}>
              <TextField
                {...searchForm.register('target')}
                label="Clave a buscar"
                size="small"
                error={!!searchForm.formState.errors.target}
                helperText={searchForm.formState.errors.target?.message || `Ej. ${'1'.repeat(digitosClave)}`}
                sx={{ minWidth: 180 }}
              />
              <Button type="submit" variant="contained" color="primary" startIcon={<SearchIcon />} sx={{ textTransform: 'none', fontWeight: 600 }}>
                Buscar
              </Button>
              {framesBusqueda.length > 0 && onLimpiarAnimacion && (
                <Button
                  type="button"
                  variant="text"
                  size="small"
                  onClick={onLimpiarAnimacion}
                  sx={{ textTransform: 'none', color: 'text.secondary' }}
                >
                  Limpiar animación
                </Button>
              )}
            </Stack>
          </Box>
          
          {framesBusqueda.length > 0 && (
            <Box sx={{ mt: 1 }}>
              {currentFrameBusqueda?.mensaje && (
                <Box
                  sx={{
                    p: 1.25,
                    mb: 1.5,
                    borderRadius: 1.5,
                    bgcolor: 'action.hover',
                    borderLeft: '4px solid',
                    borderColor:
                      currentFrameBusqueda.mensaje.tipo === 'success' ? 'success.main' :
                      currentFrameBusqueda.mensaje.tipo === 'danger' ? 'error.main' :
                      currentFrameBusqueda.mensaje.tipo === 'warning' ? 'warning.main' : 'primary.main',
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
                  <Typography variant="body2" sx={{ fontWeight: 500, fontSize: 13 }}>
                    {currentFrameBusqueda.mensaje.texto}
                  </Typography>
                </Box>
              )}
              <SimulationControls
                indice={simBusqueda.indice}
                maxPasos={framesBusqueda.length}
                reproduciendo={simBusqueda.reproduciendo}
                velocidad={simBusqueda.velocidad}
                onSetIndice={simBusqueda.setIndice}
                onSetReproduciendo={simBusqueda.setReproduciendo}
                onSetVelocidad={simBusqueda.setVelocidad}
                initialMinimized={true}
              />
            </Box>
          )}
        </Box>
      )}

      {tabOp === 'eliminar' && (
        <Box>
          <Box component="form" onSubmit={deleteForm.handleSubmit(handleEliminar)}>
            <Stack sx={{ flexDirection: { xs: 'column', sm: 'row' }, gap: 1.5, alignItems: 'flex-start', mb: 2, flexWrap: 'wrap' }}>
              <TextField
                {...deleteForm.register('target')}
                label="Clave a eliminar"
                size="small"
                error={!!deleteForm.formState.errors.target}
                helperText={deleteForm.formState.errors.target?.message || `Ej. ${'1'.repeat(digitosClave)}`}
                sx={{ minWidth: 180 }}
              />
              <Button type="submit" variant="contained" color="error" startIcon={<DeleteIcon />} sx={{ textTransform: 'none', fontWeight: 600 }}>
                Eliminar
              </Button>
              {framesEliminacion.length > 0 && onLimpiarAnimacion && (
                <Button
                  type="button"
                  variant="text"
                  size="small"
                  onClick={onLimpiarAnimacion}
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
                  onClick={handleLimpiarTodo}
                  sx={{ textTransform: 'none', fontWeight: 500, ml: { sm: 'auto' } }}
                >
                  Limpiar todo
                </Button>
              )}
            </Stack>
          </Box>
          
          {framesEliminacion.length > 0 && (
            <Box sx={{ mt: 1 }}>
              {currentFrameEliminacion?.mensaje && (
                <Box
                  sx={{
                    p: 1.25,
                    mb: 1.5,
                    borderRadius: 1.5,
                    bgcolor: 'action.hover',
                    borderLeft: '4px solid',
                    borderColor:
                      currentFrameEliminacion.mensaje.tipo === 'success' ? 'success.main' :
                      currentFrameEliminacion.mensaje.tipo === 'danger' ? 'error.main' :
                      currentFrameEliminacion.mensaje.tipo === 'warning' ? 'warning.main' : 'primary.main',
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
                  <Typography variant="body2" sx={{ fontWeight: 500, fontSize: 13 }}>
                    {currentFrameEliminacion.mensaje.texto}
                  </Typography>
                </Box>
              )}
              <SimulationControls
                indice={simEliminacion.indice}
                maxPasos={framesEliminacion.length}
                reproduciendo={simEliminacion.reproduciendo}
                velocidad={simEliminacion.velocidad}
                onSetIndice={simEliminacion.setIndice}
                onSetReproduciendo={simEliminacion.setReproduciendo}
                onSetVelocidad={simEliminacion.setVelocidad}
                initialMinimized={true}
              />
            </Box>
          )}
        </Box>
      )}
    </Box>
  )
}
