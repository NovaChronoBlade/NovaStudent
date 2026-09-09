/**
 * ConfigForm — Paso 1: configuración de la estructura antes de crearla.
 * Usa react-hook-form + zod según docs/06-algoritmos-busqueda.md §Configuración.
 */
import React, { useEffect } from 'react'
import { useForm, Controller } from 'react-hook-form'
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
import type {
  ConfigEstructura,
  TemaAlgoritmo,
  FuncionHash,
  ResolutorColision,
} from '../../algorithms/types'
import { rangoSegunLongitud } from '../../algorithms/types'

// ---------------------------------------------------------------------------
// Props e Interfaces
// ---------------------------------------------------------------------------
interface ConfigFormProps {
  tipo: TemaAlgoritmo
  onConfirmar: (config: ConfigEstructura) => void
  onAyuda: () => void
}

interface FormData {
  n: number
  longitud: number
  b?: number
  funcionHash?: FuncionHash
  resolutor?: ResolutorColision
}


/** Calcula el tamaño de bloque B sugerido en función de n.
 *  Regla: B = max(1, round(sqrt(n))), acotado a [1, 100].
 *  Ejemplo: n=8 → B=3, n=16 → B=4, n=25 → B=5, n=100 → B=10.
 */
const deriveBFromN = (n: number): number =>
  Math.min(100, Math.max(1, Math.round(Math.sqrt(Math.max(0, n)))))

const buildNumField = (minV: number, maxV: number, label: string) =>
  z.union([z.string(), z.number()])
   .transform(v => Number(v))
   .pipe(
    z.number().int(`${label} debe ser entero`).min(minV, `Mínimo ${minV}`).max(maxV, `Máximo ${maxV}`)
  )

const buildSchema = () =>
  z.object({
    n: buildNumField(0, 1000, 'Tamaño'),
    longitud: buildNumField(1, 4, 'Longitud'),
    b: buildNumField(1, 100, 'Bloque').optional(),
    funcionHash: z.string().optional(),
    resolutor: z.string().optional(),
  })

export const ConfigForm: React.FC<ConfigFormProps> = ({ tipo, onConfirmar }) => {
  const esHash = tipo === 'hashing'
  const isExterna = ['secuencial-externa', 'binaria-indexada', 'hashing-externo', 'arboles-b'].includes(tipo)

  const {
    register,
    handleSubmit,
    watch,
    control,
    setValue,
    formState: { errors },
  } = useForm<FormData>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(buildSchema()) as any,
    defaultValues: {
      n: 8,
      longitud: 2,
      b: isExterna ? deriveBFromN(8) : undefined,
      funcionHash: esHash ? 'mod' : undefined,
      resolutor: esHash ? 'anidados' : undefined,
    },
  })

  const longitudActual = watch('longitud') || 2
  const nActual = watch('n')
  const { min, max } = rangoSegunLongitud(Number(longitudActual))

  // Recalcula B automáticamente cuando cambia n (solo para búsqueda externa)
  useEffect(() => {
    if (isExterna) {
      setValue('b', deriveBFromN(Number(nActual)))
    }
  }, [nActual, isExterna, setValue])

  const onSubmit = (data: FormData) => {
    onConfirmar({
      n: Number(data.n),
      longitud: Number(data.longitud),
      b: data.b ? Number(data.b) : undefined,
      funcionHash: (data.funcionHash || 'mod') as FuncionHash,
      resolutor: (data.resolutor || 'anidados') as ResolutorColision,
    })
  }

  const titulos: Record<TemaAlgoritmo, string> = {
    secuencial: 'Búsqueda Secuencial',
    binaria: 'Búsqueda Binaria',
    hashing: 'Transformación de Claves (Hashing)',
    huffman: 'Árbol de Huffman',
    arbol_digital: 'Árbol Digital',
    arbol_residuo: 'Árbol por Residuos',
    'secuencial-externa': 'Búsqueda Secuencial Externa',
    'binaria-indexada': 'Búsqueda Binaria / Indexada',
    'hashing-externo': 'Hashing Dinámico / Extensible',
    'arboles-b': 'Árboles B y B+',
  }

  return (
    <Box sx={{ maxWidth: 540, mx: 'auto', mt: 4 }}>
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

          </Stack>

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

              {/* Longitud de la clave */}
              <Box>
                <TextField
                  {...register('longitud')}
                  label="Longitud de la clave"
                  type="number"
                  fullWidth
                  error={!!errors.longitud}
                  helperText={
                    errors.longitud?.message ||
                    `Longitud ${longitudActual} → claves de ${min} a ${max}`
                  }
                  slotProps={{ htmlInput: { min: 1, max: 4 } }}
                />
              </Box>

              {/* Opciones exclusivas de Búsqueda Externa (Bloque) */}
              {isExterna && (
                <Box>
                  <TextField
                    {...register('b')}
                    label="Tamaño del Bloque (B)"
                    type="number"
                    fullWidth
                    error={!!errors.b}
                    helperText={
                      errors.b?.message ||
                      `Calculado automáticamente: B = ⌊√n⌋ = ${deriveBFromN(Number(nActual))} (capacidad de cada nodo/cubeta)`
                    }
                    slotProps={{
                      htmlInput: { min: 1, max: 100, readOnly: true },
                      input: { sx: { bgcolor: 'action.hover', cursor: 'default' } },
                    }}
                  />
                </Box>
              )}

              {/* Opciones exclusivas de Hashing */}
              {esHash && (
                <>
                  {/* Función Hash */}
                  <Controller
                    name="funcionHash"
                    control={control}
                    defaultValue="mod"
                    render={({ field }) => (
                      <FormControl fullWidth error={!!errors.funcionHash}>
                        <InputLabel id="hash-func-label">Función Hash *</InputLabel>
                        <Select
                          {...field}
                          labelId="hash-func-label"
                          label="Función Hash *"
                          value={field.value || 'mod'}
                        >
                          <MenuItem value="mod">Función Hash Mod (Módulo: clave ≥ N)</MenuItem>
                          <MenuItem value="cuadrado">Función Cuadrado (Centro al Cuadrado / Mid-Square)</MenuItem>
                          <MenuItem value="plegamiento">Plegamiento (Folding: suma de bloques)</MenuItem>
                          <MenuItem value="truncamiento">Truncamiento (Truncation: selección de dígitos)</MenuItem>
                        </Select>
                        <FormHelperText>
                          {errors.funcionHash?.message || 'Método matemático para generar la dirección base.'}
                        </FormHelperText>
                      </FormControl>
                    )}
                  />

                  {/* Resolutor de colisiones */}
                  <Controller
                    name="resolutor"
                    control={control}
                    defaultValue="anidados"
                    render={({ field }) => (
                      <FormControl fullWidth error={!!errors.resolutor}>
                        <InputLabel id="resolutor-label">Solución de Colisiones *</InputLabel>
                        <Select
                          {...field}
                          labelId="resolutor-label"
                          label="Solución de Colisiones *"
                          value={field.value || 'anidados'}
                        >
                          <MenuItem value="anidados">Arreglos Anidados (Encadenamiento / Chaining)</MenuItem>
                          <MenuItem value="lineal">Prueba Lineal (Linear Probing: +1, +2, +3...)</MenuItem>
                          <MenuItem value="cuadratica">Prueba Cuadrática (Quadratic Probing: +1², +2², +3²...)</MenuItem>
                          <MenuItem value="doble">Doble Función Hash (Double Hashing: salto h2)</MenuItem>
                        </Select>
                        <FormHelperText>
                          {errors.resolutor?.message || 'Estrategia para resolver direcciones ocupadas.'}
                        </FormHelperText>
                      </FormControl>
                    )}
                  />
                </>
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
