import React from 'react'
import { Box, Button, Typography, Stack } from '@mui/material'
import WarningAmberIcon from '@mui/icons-material/WarningAmber'
import ErrorIcon from '@mui/icons-material/Error'
import InfoIcon from '@mui/icons-material/Info'

interface NotificationBannerProps {
  tipo: 'warning' | 'error' | 'info'
  mensaje: string
  accionLabel?: string
  onAccion?: () => void
}

export const NotificationBanner: React.FC<NotificationBannerProps> = ({
  tipo,
  mensaje,
  accionLabel,
  onAccion,
}) => {
  // Colores de la guía de diseño
  const colorFondo =
    tipo === 'warning' ? 'rgba(245, 166, 35, 0.15)'
    : tipo === 'error'  ? 'rgba(231, 76, 60, 0.15)'
    : 'rgba(30, 39, 97, 0.07)'
  const colorBorde =
    tipo === 'warning' ? '#F5A623'
    : tipo === 'error'  ? '#E74C3C'
    : '#1E2761'
  const colorTexto =
    tipo === 'warning' ? '#B2720F'
    : tipo === 'error'  ? '#C0392B'
    : '#1E2761'

  return (
    <Box
      sx={{
        width: '100%',
        bgcolor: colorFondo,
        border: '1px solid',
        borderColor: colorBorde,
        borderRadius: 2,
        px: 2,
        py: 1.5,
        mb: 2,
        animation: 'fadeIn 0.3s ease-in-out',
        '@keyframes fadeIn': {
          from: { opacity: 0, transform: 'translateY(-10px)' },
          to: { opacity: 1, transform: 'translateY(0)' },
        },
      }}
    >
      <Stack
        direction="row"
        spacing={2}
        sx={{ alignItems: 'center', justifyContent: 'space-between' }}
      >
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', flexGrow: 1 }}>
          {tipo === 'warning' ? (
            <WarningAmberIcon sx={{ color: colorBorde }} />
          ) : tipo === 'error' ? (
            <ErrorIcon sx={{ color: colorBorde }} />
          ) : (
            <InfoIcon sx={{ color: colorBorde }} />
          )}
          <Typography
            variant="body2"
            sx={{
              color: colorTexto,
              fontWeight: 500,
              textAlign: 'left',
            }}
          >
            {mensaje}
          </Typography>
        </Stack>

        {accionLabel && onAccion && (
          <Button
            variant="outlined"
            size="small"
            onClick={onAccion}
            sx={{
              color: colorBorde,
              borderColor: colorBorde,
              textTransform: 'none',
              fontWeight: 600,
              '&:hover': {
                bgcolor: 'rgba(245, 166, 35, 0.1)',
                borderColor: colorBorde,
              },
            }}
          >
            {accionLabel}
          </Button>
        )}
      </Stack>
    </Box>
  )
}
