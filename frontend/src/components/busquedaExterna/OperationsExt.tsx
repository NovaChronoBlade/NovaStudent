import React, { useState } from 'react'
import {
  Box,
  Button,
  Stack,
  Tab,
  Tabs,
  TextField,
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

  React.useEffect(() => {
    if (tabOp === 'buscar' && framesBusqueda.length > 0) {
      onFrameChange?.(framesBusqueda[simBusqueda.indice])
    } else if (tabOp === 'eliminar' && framesEliminacion.length > 0) {
      onFrameChange?.(framesEliminacion[simEliminacion.indice])
    } else {
      onFrameChange?.(null)
    }
  }, [tabOp, framesBusqueda, simBusqueda.indice, framesEliminacion, simEliminacion.indice, onFrameChange])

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
            <Box>
              <SimulationControls
                indice={simBusqueda.indice}
                maxPasos={framesBusqueda.length}
                reproduciendo={simBusqueda.reproduciendo}
                velocidad={simBusqueda.velocidad}
                onSetIndice={simBusqueda.setIndice}
                onSetReproduciendo={simBusqueda.setReproduciendo}
                onSetVelocidad={simBusqueda.setVelocidad}
                initialMinimized={false}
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
                  onClick={onLimpiarTodo}
                  sx={{ textTransform: 'none', fontWeight: 500, ml: { sm: 'auto' } }}
                >
                  Limpiar todo
                </Button>
              )}
            </Stack>
          </Box>
          
          {framesEliminacion.length > 0 && (
            <Box>
              <SimulationControls
                indice={simEliminacion.indice}
                maxPasos={framesEliminacion.length}
                reproduciendo={simEliminacion.reproduciendo}
                velocidad={simEliminacion.velocidad}
                onSetIndice={simEliminacion.setIndice}
                onSetReproduciendo={simEliminacion.setReproduciendo}
                onSetVelocidad={simEliminacion.setVelocidad}
                initialMinimized={false}
              />
            </Box>
          )}
        </Box>
      )}
    </Box>
  )
}
