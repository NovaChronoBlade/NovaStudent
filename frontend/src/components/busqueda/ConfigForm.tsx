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
    n: buildNumField(0, 1000, 'Tamaño/Cubetas'),
    longitud: buildNumField(1, 4, 'Longitud'),
    b: buildNumField(1, 100, 'Bloque').optional(),
    funcionHash: z.string().optional(),
    resolutor: z.string().optional(),
    modoDinamica: z.string().optional(),
    baseConversion: buildNumField(2, 36, 'Base de conversión').optional(),
  })

export const ConfigForm: React.FC<ConfigFormProps> = ({ tipo, onConfirmar }) => {
  const esHash = tipo === 'hashing'
  const isExterna = ['secuencial-externa', 'binaria-indexada', 'hashing-externo', 'arboles-b', 'dinamica'].includes(tipo)
  const isHashExterno = tipo === 'hashing-externo'
  const isDinamica = tipo === 'dinamica'

  const {
    register,
    handleSubmit,
    watch,
    control,
    setValue,
    formState: { errors },
  } = useForm<FormData & { modoDinamica?: string; baseConversion?: number }>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(buildSchema()) as any,
    defaultValues: {
      n: 8,
      longitud: 2,
      b: isExterna ? deriveBFromN(8) : undefined,
      funcionHash: (esHash ? 'mod' : isHashExterno ? 'modulo' : undefined) as any,
      resolutor: (esHash ? 'anidados' : isHashExterno ? 'overflow' : undefined) as any,
      modoDinamica: isDinamica ? 'DO' : undefined,
      baseConversion: isHashExterno ? 7 : undefined,
    },
  })

  const longitudActual = watch('longitud') || 2
  const nActual = watch('n')
  const { min, max } = rangoSegunLongitud(Number(longitudActual))
  const hashVal = watch('funcionHash')

  // Recalcula B automáticamente cuando cambia n (solo para búsqueda externa)
  useEffect(() => {
    if (isExterna && !isDinamica && !isHashExterno) {
      setValue('b', deriveBFromN(Number(nActual)))
    }
  }, [nActual, isExterna, isDinamica, isHashExterno, setValue])

  const onSubmit = (data: any) => {
    onConfirmar({
      n: Number(data.n),
      longitud: Number(data.longitud),
      b: data.b ? Number(data.b) : undefined,
      funcionHash: data.funcionHash,
      resolutor: data.resolutor,
      modoDinamica: data.modoDinamica,
      baseConversion: data.baseConversion ? Number(data.baseConversion) : undefined,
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
    'binaria-indexada': 'Búsqueda Binaria Externa',
    'hashing-externo': 'Búsqueda Hash Externa',
    'dinamica': 'Búsqueda Dinámica',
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
          <Box component="form" onSubmit={handleSubmit(onSubmit as any)}>
            <Stack sx={{ gap: 2.5 }}>
              {/* Tamaño n */}
              <Box>
                <TextField
                  {...register('n')}
                  label={isDinamica ? "Cubetas Iniciales (n)" : isHashExterno ? "Tamaño Área Primaria (n)" : "Tamaño de la estructura (n)"}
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
                    label={isDinamica || isHashExterno ? "Registros por Bloque (B)" : "Tamaño del Bloque (B)"}
                    type="number"
                    fullWidth
                    error={!!errors.b}
                    helperText={
                      errors.b?.message ||
                      (isDinamica || isHashExterno
                        ? `Capacidad máxima por bloque/cubeta`
                        : `Calculado automáticamente: B = ⌊√n⌋ = ${deriveBFromN(Number(nActual))} (capacidad de cada nodo)`)
                    }
                    slotProps={{
                      htmlInput: { min: 1, max: 100, readOnly: (!isDinamica && !isHashExterno) },
                      input: { sx: (!isDinamica && !isHashExterno) ? { bgcolor: 'action.hover', cursor: 'default' } : undefined },
                    }}
                  />
                </Box>
              )}

              {/* Opciones exclusivas de Dinamica */}
              {isDinamica && (
                <Controller
                  name="modoDinamica"
                  control={control}
                  defaultValue="total"
                  render={({ field }) => (
                    <FormControl fullWidth error={!!errors.modoDinamica}>
                      <InputLabel id="dinamica-modo-label">Modo Dinámico *</InputLabel>
                      <Select
                        {...field}
                        labelId="dinamica-modo-label"
                        label="Modo Dinámico *"
                      >
                        <MenuItem value="total">Expansión / Reducción Total (x2 / ÷2)</MenuItem>
                        <MenuItem value="parcial">Expansión / Reducción Parcial (x1.5 / ÷1.5)</MenuItem>
                      </Select>
                      <FormHelperText>
                        Reglas de expansión y reducción de la estructura basadas en la D.O.
                      </FormHelperText>
                    </FormControl>
                  )}
                />
              )}

              {/* Opciones exclusivas de Hashing */}
              {(esHash || isHashExterno) && (
                <>
                  {/* Función Hash */}
                  <Controller
                    name="funcionHash"
                    control={control}
                    defaultValue={(isHashExterno ? "modulo" : "mod") as any}
                    render={({ field }) => (
                      <FormControl fullWidth error={!!errors.funcionHash}>
                        <InputLabel id="hash-func-label">Función Hash *</InputLabel>
                        <Select
                          {...field}
                          labelId="hash-func-label"
                          label="Función Hash *"
                        >
                          <MenuItem value={isHashExterno ? "modulo" : "mod"}>Función Hash Mod (Módulo: clave ≥ N)</MenuItem>
                          <MenuItem value="cuadrado">Función Cuadrado (Centro al Cuadrado / Mid-Square)</MenuItem>
                          <MenuItem value="plegamiento">Plegamiento (Folding: suma de bloques)</MenuItem>
                          <MenuItem value="truncamiento">Truncamiento (Truncation: selección de dígitos)</MenuItem>
                          {isHashExterno && <MenuItem value="conversionBase">Conversión de Base</MenuItem>}
                        </Select>
                        <FormHelperText>
                          {errors.funcionHash?.message || 'Método matemático para generar la dirección base.'}
                        </FormHelperText>
                      </FormControl>
                    )}
                  />

                  {hashVal === 'conversionBase' as any && (
                    <Box>
                      <TextField
                        {...register('baseConversion')}
                        label="Base a Convertir"
                        type="number"
                        fullWidth
                        error={!!errors.baseConversion}
                        helperText={errors.baseConversion?.message || 'Base numérica (ej. 7)'}
                        slotProps={{ htmlInput: { min: 2, max: 36 } }}
                      />
                    </Box>
                  )}

                  {/* Resolutor de colisiones */}
                  <Controller
                    name="resolutor"
                    control={control}
                    defaultValue={(isHashExterno ? "overflow" : "anidados") as any}
                    render={({ field }) => (
                      <FormControl fullWidth error={!!errors.resolutor}>
                        <InputLabel id="resolutor-label">Solución de Colisiones *</InputLabel>
                        <Select
                          {...field}
                          labelId="resolutor-label"
                          label="Solución de Colisiones *"
                        >
                          {!isHashExterno && <MenuItem value="anidados">Arreglos Anidados (Encadenamiento / Chaining)</MenuItem>}
                          {!isHashExterno && <MenuItem value="lineal">Prueba Lineal (Linear Probing: +1, +2, +3...)</MenuItem>}
                          {!isHashExterno && <MenuItem value="cuadratica">Prueba Cuadrática (Quadratic Probing: +1², +2², +3²...)</MenuItem>}
                          {!isHashExterno && <MenuItem value="doble">Doble Función Hash (Double Hashing: salto h2)</MenuItem>}
                          {isHashExterno && <MenuItem value="enlazada">Área de Excedentes Enlazada</MenuItem>}
                          {isHashExterno && <MenuItem value="overflow">Área de Overflow Común</MenuItem>}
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
