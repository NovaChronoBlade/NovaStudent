import React, { useState } from 'react'
import {
  Box,
  IconButton,
  Slider,
  Stack,
  Typography,
  Tooltip,
  Paper,
} from '@mui/material'
import PlayArrowIcon from '@mui/icons-material/PlayArrow'
import PauseIcon from '@mui/icons-material/Pause'
import SkipPreviousIcon from '@mui/icons-material/SkipPrevious'
import SkipNextIcon from '@mui/icons-material/SkipNext'
import ReplayIcon from '@mui/icons-material/Replay'
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown'
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp'

interface SimulationControlsProps {
  indice: number
  maxPasos: number
  reproduciendo: boolean
  velocidad: number // en milisegundos por paso
  onSetIndice: (idx: number) => void
  onSetReproduciendo: (repro: boolean) => void
  onSetVelocidad: (vel: number) => void
  initialMinimized?: boolean
}

export const SimulationControls: React.FC<SimulationControlsProps> = ({
  indice,
  maxPasos,
  reproduciendo,
  velocidad,
  onSetIndice,
  onSetReproduciendo,
  onSetVelocidad,
  initialMinimized = false,
}) => {
  const [minimized, setMinimized] = useState(initialMinimized)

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
    <Paper
      elevation={8}
      sx={{
        position: 'fixed',
        bottom: 24,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 1300,
        bgcolor: 'background.paper',
        borderRadius: 4,
        p: minimized ? 1 : 2.5,
        width: minimized ? 'auto' : { xs: '90vw', md: 700 },
        border: '1px solid',
        borderColor: 'divider',
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <Stack
        direction={minimized ? 'row' : 'column'}
        spacing={minimized ? 1 : 2}
        sx={{ width: '100%', alignItems: 'center' }}
      >
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
          
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <Tooltip title="Reiniciar simulación">
              <span>
                <IconButton
                  onClick={() => irA(0)}
                  disabled={indice === 0}
                  size={minimized ? 'small' : 'medium'}
                  aria-label="reiniciar"
                >
                  <ReplayIcon fontSize={minimized ? 'small' : 'medium'} />
                </IconButton>
              </span>
            </Tooltip>

            <Tooltip title="Paso anterior">
              <span>
                <IconButton
                  onClick={() => irA(indice - 1)}
                  disabled={indice === 0}
                  size={minimized ? 'small' : 'medium'}
                  aria-label="paso anterior"
                >
                  <SkipPreviousIcon fontSize={minimized ? 'small' : 'medium'} />
                </IconButton>
              </span>
            </Tooltip>

            <Tooltip title={reproduciendo ? 'Pausar' : 'Reproducir automáticamente'}>
              <IconButton
                onClick={toggleReproduccion}
                sx={{
                  bgcolor: 'secondary.main',
                  color: '#fff',
                  width: minimized ? 40 : 48,
                  height: minimized ? 40 : 48,
                  '&:hover': {
                    bgcolor: 'secondary.dark',
                    transform: 'scale(1.05)',
                  },
                  '&:active': {
                    transform: 'scale(0.95)',
                  },
                  transition: 'var(--transition-smooth)',
                }}
                size={minimized ? 'small' : 'medium'}
                aria-label={reproduciendo ? 'pausar' : 'reproducir'}
              >
                {reproduciendo ? <PauseIcon fontSize={minimized ? 'small' : 'medium'} /> : <PlayArrowIcon fontSize={minimized ? 'small' : 'medium'} />}
              </IconButton>
            </Tooltip>

            <Tooltip title="Siguiente paso">
              <span>
                <IconButton
                  onClick={() => irA(indice + 1)}
                  disabled={indice === maxPasos - 1}
                  size={minimized ? 'small' : 'medium'}
                  aria-label="siguiente paso"
                >
                  <SkipNextIcon fontSize={minimized ? 'small' : 'medium'} />
                </IconButton>
              </span>
            </Tooltip>
          </Stack>

          {minimized && (
            <Typography variant="caption" sx={{ ml: 2, mr: 1, color: 'text.secondary', fontWeight: 600 }}>
              {indice + 1} / {maxPasos}
            </Typography>
          )}

          <Tooltip title={minimized ? 'Expandir' : 'Minimizar'}>
            <IconButton size="small" onClick={() => setMinimized(!minimized)}>
              {minimized ? <KeyboardArrowUpIcon /> : <KeyboardArrowDownIcon />}
            </IconButton>
          </Tooltip>
        </Stack>

        {!minimized && (
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3} sx={{ width: '100%', alignItems: 'center' }}>
            {/* Slider de progreso */}
            <Stack direction="row" spacing={2} sx={{ alignItems: 'center', flexGrow: 1, width: '100%' }}>
              <Typography variant="body2" sx={{ color: 'text.secondary', minWidth: 40, fontWeight: 500 }}>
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
                    width: 16,
                    height: 16,
                    '&:hover, &.Mui-focusVisible': {
                      boxShadow: '0px 0px 0px 8px rgba(0, 194, 168, 0.16)',
                    },
                  },
                }}
              />
              <Typography variant="body2" sx={{ color: 'text.secondary', minWidth: 55, textAlign: 'right', fontWeight: 600 }}>
                {indice + 1} / {maxPasos}
              </Typography>
            </Stack>

            {/* Control de Velocidad */}
            <Stack direction="row" spacing={2} sx={{ alignItems: 'center', minWidth: 200 }}>
              <Typography variant="body2" sx={{ color: 'text.secondary', whiteSpace: 'nowrap', fontWeight: 500 }}>
                Velocidad:
              </Typography>
              <Tooltip title={obtenerEtiquetaVelocidad(velocidad)} placement="top">
                <Box sx={{ width: '100%' }}>
                  <Slider
                    value={velocidad}
                    min={200}
                    max={2500}
                    step={100}
                    track="inverted"
                    onChange={(_, v) => onSetVelocidad(v as number)}
                    sx={{ color: 'primary.main' }}
                  />
                </Box>
              </Tooltip>
            </Stack>
          </Stack>
        )}
      </Stack>
    </Paper>
  )
}
