/**
 * InsertForm — Formulario de inserción con react-hook-form + zod dinámico.
 * El esquema zod se reconstruye cuando cambia la longitud configurada.
 */
import React, { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Box, Button, InputAdornment, Stack, TextField, Typography } from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import ShuffleIcon from '@mui/icons-material/Shuffle'
import { rangoSegunLongitud } from '../../algorithms/types'

// ---------------------------------------------------------------------------
// Tipo base (siempre concreto para react-hook-form)
// ---------------------------------------------------------------------------
interface InsertData { valor: number }

// ---------------------------------------------------------------------------
// Esquema dinámico basado en longitud
// ---------------------------------------------------------------------------
function buildInsertSchema(longitud: number) {
  const { min, max } = rangoSegunLongitud(longitud)
  return z.object({
    valor: z.union([z.string(), z.number()])
      .transform((v) => Number(v))
      .pipe(
        z.number()
          .int('Solo enteros')
          .min(min, `Mínimo ${min} (longitud ${longitud})`)
          .max(max, `Máximo ${max} (longitud ${longitud})`)
      ),
  })
}

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------
interface InsertFormProps {
  longitud: number
  slotsLibres: number
  onInsertar: (valor: number) => void
  onLlenarAleatorio: () => void
  disabled?: boolean
}

// ---------------------------------------------------------------------------
// Componente
// ---------------------------------------------------------------------------
export const InsertForm: React.FC<InsertFormProps> = ({
  longitud,
  slotsLibres,
  onInsertar,
  onLlenarAleatorio,
  disabled = false,
}) => {
  const schema = useMemo(() => buildInsertSchema(longitud), [longitud])
  const { min, max } = rangoSegunLongitud(longitud)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } = useForm<InsertData>({ resolver: zodResolver(schema) as any })

  const onSubmit = (data: InsertData) => {
    onInsertar(data.valor)
    reset()
  }

  return (
    <Box component="form" onSubmit={handleSubmit(onSubmit)}>
      <Stack sx={{ flexDirection: { xs: 'column', sm: 'row' }, gap: 1.5, alignItems: 'flex-start' }}>
        {/* Input del valor */}
        <Box sx={{ flexGrow: 1 }}>
          <TextField
            {...register('valor')}
            label="Clave a insertar"
            type="number"
            size="small"
            fullWidth
            disabled={disabled || slotsLibres === 0}
            error={!!errors.valor}
            helperText={errors.valor?.message || `Rango válido: ${min} – ${max}`}
            slotProps={{
              htmlInput: { min, max },
              input: {
                endAdornment: (
                  <InputAdornment position="end">
                    <Typography variant="caption" color="text.secondary">
                      {longitud}d
                    </Typography>
                  </InputAdornment>
                ),
              },
            }}
          />
        </Box>

        {/* Botón insertar */}
        <Button
          type="submit"
          variant="contained"
          color="primary"
          startIcon={<AddIcon />}
          disabled={disabled || slotsLibres === 0}
          sx={{ textTransform: 'none', fontWeight: 600, minWidth: 110 }}
        >
          Insertar
        </Button>

        {/* Botón aleatorio */}
        <Button
          type="button"
          variant="outlined"
          color="secondary"
          startIcon={<ShuffleIcon />}
          disabled={disabled || slotsLibres === 0}
          onClick={onLlenarAleatorio}
          sx={{ textTransform: 'none', fontWeight: 600, minWidth: 140 }}
        >
          Llenar aleatorio
        </Button>
      </Stack>

    </Box>
  )
}
