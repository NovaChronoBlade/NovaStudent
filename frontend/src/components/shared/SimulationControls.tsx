import React from 'react'
import {
  Box,
  IconButton,
  Slider,
  Stack,
  Typography,
  Tooltip,
} from '@mui/material'
import PlayArrowIcon from '@mui/icons-material/PlayArrow'
import PauseIcon from '@mui/icons-material/Pause'
import SkipPreviousIcon from '@mui/icons-material/SkipPrevious'
import SkipNextIcon from '@mui/icons-material/SkipNext'
import ReplayIcon from '@mui/icons-material/Replay'

interface SimulationControlsProps {
  indice: number
  maxPasos: number
  reproduciendo: boolean
  velocidad: number // en milisegundos por paso
  onSetIndice: (idx: number) => void
  onSetReproduciendo: (repro: boolean) => void
  onSetVelocidad: (vel: number) => void
}

export const SimulationControls: React.FC<SimulationControlsProps> = ({
  indice,
  maxPasos,
  reproduciendo,
  velocidad,
  onSetIndice,
  onSetReproduciendo,
  onSetVelocidad,
}) => {
  const irA = (i: number) => {
    onSetReproduciendo(false)
    onSetIndice(Math.max(0, Math.min(maxPasos - 1, i)))
  }

  const toggleReproduccion = () => {
    onSetReproduciendo(!reproduciendo)
  }

  // Velocidades legibles
  const obtenerEtiquetaVelocidad = (val: number) => {
    if (val >= 2000) return 'Lento (2s)'
    if (val >= 1500) return 'Medio-Lento (1.5s)'
    if (val >= 1000) return 'Normal (1s)'
    if (val >= 500) return 'Rápido (0.5s)'
    return 'Muy Rápido (0.2s)'
  }

  return (
    <Box
      sx={{
        width: '100%',
        bgcolor: 'background.paper',
        borderRadius: 2,
        p: 2,
        border: '1px solid',
        borderColor: 'divider',
        mt: 2,
        transition: 'var(--transition-smooth)',
      }}
    >
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        sx={{ alignItems: 'center', justifyContent: 'space-between' }}
      >
        {/* Controles de Reproducción */}
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <Tooltip title="Reiniciar simulación">
            <span>
              <IconButton
                onClick={() => irA(0)}
                disabled={indice === 0}
                size="medium"
                aria-label="reiniciar"
              >
                <ReplayIcon />
              </IconButton>
            </span>
          </Tooltip>

          <Tooltip title="Paso anterior">
            <span>
              <IconButton
                onClick={() => irA(indice - 1)}
                disabled={indice === 0}
                size="medium"
                aria-label="paso anterior"
              >
                <SkipPreviousIcon />
              </IconButton>
            </span>
          </Tooltip>

          <Tooltip title={reproduciendo ? 'Pausar' : 'Reproducir automáticamente'}>
            <IconButton
              onClick={toggleReproduccion}
              sx={{
                bgcolor: 'secondary.main',
                color: '#fff',
                width: 48,
                height: 48,
                '&:hover': {
                  bgcolor: 'secondary.dark',
                  transform: 'scale(1.05)',
                },
                '&:active': {
                  transform: 'scale(0.95)',
                },
                transition: 'var(--transition-smooth)',
              }}
              size="medium"
              aria-label={reproduciendo ? 'pausar' : 'reproducir'}
            >
              {reproduciendo ? <PauseIcon /> : <PlayArrowIcon />}
            </IconButton>
          </Tooltip>

          <Tooltip title="Siguiente paso">
            <span>
              <IconButton
                onClick={() => irA(indice + 1)}
                disabled={indice === maxPasos - 1}
                size="medium"
                aria-label="siguiente paso"
              >
                <SkipNextIcon />
              </IconButton>
            </span>
          </Tooltip>
        </Stack>

        {/* Slider de progreso */}
        <Stack direction="row" spacing={2} sx={{ alignItems: 'center', flexGrow: 1, width: '100%', px: 2 }}>
          <Typography variant="body2" sx={{ color: 'text.secondary', minWidth: 40 }}>
            Paso
          </Typography>
          <Slider
            value={indice}
            min={0}
            max={maxPasos - 1}
            step={1}
            onChange={(_, v) => irA(v as number)}
            sx={{
              color: 'secondary.main',
              '& .MuiSlider-thumb': {
                width: 14,
                height: 14,
                '&:hover, &.Mui-focusVisible': {
                  boxShadow: '0px 0px 0px 8px rgba(0, 194, 168, 0.16)',
                },
              },
            }}
          />
          <Typography variant="body2" sx={{ color: 'text.secondary', minWidth: 55, textAlign: 'right' }}>
            {indice + 1} / {maxPasos}
          </Typography>
        </Stack>

        {/* Control de Velocidad */}
        <Stack direction="row" spacing={2} sx={{ alignItems: 'center', minWidth: 200, width: { xs: '100%', sm: 'auto' } }}>
          <Typography variant="body2" sx={{ color: 'text.secondary', whiteSpace: 'nowrap' }}>
            Velocidad:
          </Typography>
          <Tooltip title={obtenerEtiquetaVelocidad(velocidad)} placement="top">
            <Box sx={{ width: '100%', px: 1 }}>
              <Slider
                value={velocidad}
                min={200}
                max={2500}
                step={100}
                // Invertimos el slider visualmente para que la izquierda sea lento (2500ms) y la derecha rápido (200ms)
                track="inverted"
                onChange={(_, v) => onSetVelocidad(v as number)}
                sx={{ color: 'primary.main' }}
              />
            </Box>
          </Tooltip>
        </Stack>
      </Stack>
    </Box>
  )
}
