/**
 * ConfigForm — Paso 1: configuración de la estructura antes de crearla.
 * Usa react-hook-form + zod según docs/06-algoritmos-busqueda.md §Configuración.
 */
import React from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Box,
  Button,
  Card,
  CardContent,
  FormControl,
  FormHelperText,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import SettingsIcon from '@mui/icons-material/Settings'
import HelpOutlinedIcon from '@mui/icons-material/HelpOutlined'
import type { ConfigEstructura, TemaAlgoritmo } from '../../algorithms/types'
import { rangoSegunLongitud } from '../../algorithms/types'

// ---------------------------------------------------------------------------
// Tipo base concreto para react-hook-form
interface FormData { n: number; longitud: number; resolutor?: string }

// Esquema de validación (acepta string o number para compatibilidad con react-hook-form y defaultValues)
// ---------------------------------------------------------------------------
const buildNumField = (minV: number, maxV: number, label: string) =>
  z.union([z.string(), z.number()])
   .transform(v => Number(v))
   .pipe(
    z.number().int(`${label} debe ser entero`).min(minV, `Mínimo ${minV}`).max(maxV, `Máximo ${maxV}`)
  )

const buildSchema = (_esHash: boolean) =>
  z.object({
    n: buildNumField(0, 1000, 'Tamaño'),
    longitud: buildNumField(1, 4, 'Longitud'),
    resolutor: z.string().optional(),
  })

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------
interface ConfigFormProps {
  tipo: TemaAlgoritmo
  onConfirmar: (config: ConfigEstructura) => void
  onAyuda: () => void
}

// ---------------------------------------------------------------------------
// Componente
// ---------------------------------------------------------------------------
export const ConfigForm: React.FC<ConfigFormProps> = ({ tipo, onConfirmar, onAyuda }) => {
  const esHash = tipo === 'hashing'

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } = useForm<FormData>({ resolver: zodResolver(buildSchema(esHash)) as any, defaultValues: { n: 8, longitud: 2, resolutor: esHash ? 'encadenamiento' : undefined } })

  const longitudActual = watch('longitud') || 2
  const { min, max } = rangoSegunLongitud(Number(longitudActual))

  const onSubmit = (data: FormData) => {
    onConfirmar({
      n: Number(data.n),
      longitud: Number(data.longitud),
      resolutor: data.resolutor as 'encadenamiento' | undefined,
    })
  }

  const titulos: Record<TemaAlgoritmo, string> = {
    secuencial: 'Búsqueda Secuencial',
    binaria: 'Búsqueda Binaria',
    hashing: 'Hashing — Método del Módulo',
  }

  const descripciones: Record<TemaAlgoritmo, string> = {
    secuencial: 'Recorre el arreglo elemento por elemento hasta encontrar el valor o agotarlo.',
    binaria: 'Requiere arreglo ordenado. Divide el espacio de búsqueda a la mitad en cada paso (O(log n)).',
    hashing: 'Calcula una posición mediante valor mod tamaño. Las colisiones se resuelven por encadenamiento.',
  }

  return (
    <Box sx={{ maxWidth: 520, mx: 'auto', mt: 4 }}>
      <Card>
        <CardContent sx={{ p: 4 }}>
          {/* Header */}
          <Stack sx={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', mb: 3 }}>
            <Box>
              <Stack sx={{ flexDirection: 'row', alignItems: 'center', gap: 1, mb: 0.5 }}>
                <SettingsIcon sx={{ color: 'primary.main', fontSize: 22 }} />
                <Typography variant="h5" sx={{ fontFamily: 'var(--font-title)', color: 'primary.main' }}>
                  Configurar Estructura
                </Typography>
              </Stack>
              <Typography variant="body2" color="text.secondary">
                {titulos[tipo]}
              </Typography>
            </Box>
            <Button
              size="small"
              variant="text"
              startIcon={<HelpOutlinedIcon />}
              onClick={onAyuda}
              sx={{ textTransform: 'none', mt: 0.5 }}
            >
              Ayuda
            </Button>
          </Stack>

          {/* Descripción del algoritmo */}
          <Box
            sx={{
              bgcolor: 'rgba(0,194,168,0.07)',
              border: '1px solid',
              borderColor: 'secondary.main',
              borderRadius: 2,
              px: 2,
              py: 1.5,
              mb: 3,
            }}
          >
            <Typography variant="body2" sx={{ color: 'text.primary' }}>
              {descripciones[tipo]}
            </Typography>
          </Box>

          {/* Formulario */}
          <Box component="form" onSubmit={handleSubmit(onSubmit)}>
            <Stack sx={{ gap: 2.5 }}>
              {/* Tamaño n */}
              <Box>
                <TextField
                  {...register('n')}
                  label="Tamaño de la estructura (n)"
                  type="number"
                  fullWidth
                  error={!!errors.n}
                  helperText={
                    errors.n?.message ||
                    'Entero ≥ 0. Con n = 0 se muestra un estado vacío explícito.'
                  }
                  slotProps={{ htmlInput: { min: 0, max: 1000 } }}
                />
              </Box>

              {/* Longitud del valor */}
              <Box>
                <TextField
                  {...register('longitud')}
                  label="Longitud del valor (dígitos)"
                  type="number"
                  fullWidth
                  error={!!errors.longitud}
                  helperText={
                    errors.longitud?.message ||
                    `Longitud ${longitudActual} → valores de ${min} a ${max}`
                  }
                  slotProps={{ htmlInput: { min: 1, max: 4 } }}
                />
              </Box>

              {/* Resolutor de colisiones (solo hash) */}
              {esHash && (
                <FormControl fullWidth error={!!errors.resolutor}>
                  <InputLabel id="resolutor-label">Resolutor de colisiones *</InputLabel>
                  <Select
                    labelId="resolutor-label"
                    label="Resolutor de colisiones *"
                    defaultValue="encadenamiento"
                    {...register('resolutor')}
                  >
                    <MenuItem value="encadenamiento">Encadenamiento (chaining)</MenuItem>
                  </Select>
                  <FormHelperText>
                    {errors.resolutor?.message ||
                      'Obligatorio. Agrega los valores colisionantes al final de la cadena en esa posición.'}
                  </FormHelperText>
                </FormControl>
              )}

              {/* Botón */}
              <Button
                type="submit"
                variant="contained"
                color="secondary"
                size="large"
                fullWidth
                sx={{ color: '#fff', fontWeight: 700, mt: 1 }}
              >
                Crear Estructura →
              </Button>
            </Stack>
          </Box>
        </CardContent>
      </Card>
    </Box>
  )
}
