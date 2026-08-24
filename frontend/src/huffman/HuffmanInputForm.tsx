import React from 'react'
import {
  Box,
  Card,
  CardContent,
  TextField,
  Typography,
  Button,
  Chip,
  Stack,
  Alert,
} from '@mui/material'
import ForestIcon from '@mui/icons-material/Forest'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

// ─── Validation Schema ────────────────────────────────────────────────────────

const schema = z.object({
  text: z
    .string()
    .min(1, 'El texto no puede estar vacío')
    .max(100, 'Máximo 100 caracteres')
    .regex(/^[a-zA-ZáéíóúüñÁÉÍÓÚÜÑ0-9\s]+$/, 'Solo letras, dígitos y espacios'),
})

type FormValues = z.infer<typeof schema>

// ─── Component ────────────────────────────────────────────────────────────────

interface HuffmanInputFormProps {
  onSubmit: (text: string) => void
  submittedText?: string
}

export const HuffmanInputForm: React.FC<HuffmanInputFormProps> = ({
  onSubmit,
  submittedText,
}) => {
  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    mode: 'onChange',
    defaultValues: { text: submittedText ?? 'Ciencias' },
  })

  const handleFormSubmit = (data: FormValues) => {
    onSubmit(data.text.trim())
  }

  return (
    <Card>
      <CardContent sx={{ p: 3 }}>
        <Stack
          sx={{ flexDirection: 'row', gap: 1.5, alignItems: 'center', mb: 2 }}
        >
          <Box
            sx={{
              width: 44,
              height: 44,
              borderRadius: '50%',
              bgcolor: 'secondary.main',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              flexShrink: 0,
            }}
          >
            <ForestIcon />
          </Box>
          <Box>
            <Typography variant="h6" sx={{ color: 'primary.main', fontWeight: 700 }}>
              🌳 Árbol de Huffman
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
              Codificación de longitud variable basada en frecuencias
            </Typography>
          </Box>
        </Stack>

        <Alert severity="info" sx={{ mb: 2, fontSize: '0.8rem' }}>
          El texto se normalizará a <strong>MAYÚSCULAS</strong> para el análisis (ej. "Ciencias" → "CIENCIAS").
        </Alert>

        <Box
          component="form"
          onSubmit={handleSubmit(handleFormSubmit)}
          noValidate
        >
          <Stack sx={{ flexDirection: { xs: 'column', sm: 'row' }, gap: 2, alignItems: 'flex-start' }}>
            <TextField
              {...register('text')}
              label="Texto a codificar"
              placeholder="Ej: Ciencias"
              fullWidth
              size="small"
              error={!!errors.text}
              helperText={errors.text?.message ?? 'Solo letras, números y espacios (máx. 100)'}
              slotProps={{ htmlInput: { maxLength: 100 } }}
            />
            <Button
              type="submit"
              variant="contained"
              color="secondary"
              disabled={!isValid}
              sx={{ color: '#fff', fontWeight: 700, minWidth: 120, whiteSpace: 'nowrap' }}
            >
              Construir
            </Button>
          </Stack>
        </Box>

        {submittedText && (
          <Box sx={{ mt: 2 }}>
            <Stack sx={{ flexDirection: 'row', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                Procesando:
              </Typography>
              <Chip
                label={submittedText.toUpperCase()}
                color="secondary"
                size="small"
                sx={{ fontFamily: 'monospace', fontWeight: 700, letterSpacing: 1 }}
              />
            </Stack>
          </Box>
        )}
      </CardContent>
    </Card>
  )
}
