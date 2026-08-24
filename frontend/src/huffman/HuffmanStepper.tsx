import React from 'react'
import {
  Box,
  Stack,
  IconButton,
  Typography,
  Slider,
  Tooltip,
  LinearProgress,
  Chip,
} from '@mui/material'
import SkipPreviousIcon from '@mui/icons-material/SkipPrevious'
import SkipNextIcon from '@mui/icons-material/SkipNext'
import PlayArrowIcon from '@mui/icons-material/PlayArrow'
import PauseIcon from '@mui/icons-material/Pause'
import RestartAltIcon from '@mui/icons-material/RestartAlt'

// ─── Component ────────────────────────────────────────────────────────────────

interface HuffmanStepperProps {
  currentStep: number
  totalSteps: number
  stepLabel: string
  onPrev: () => void
  onNext: () => void
  onReset: () => void
  onPlay: () => void
  onPause: () => void
  isPlaying: boolean
  speed: number
  onSpeedChange: (ms: number) => void
}

export const HuffmanStepper: React.FC<HuffmanStepperProps> = ({
  currentStep,
  totalSteps,
  stepLabel,
  onPrev,
  onNext,
  onReset,
  onPlay,
  onPause,
  isPlaying,
  speed,
  onSpeedChange,
}) => {
  const progress = totalSteps > 1 ? (currentStep / (totalSteps - 1)) * 100 : 100
  const isFirst = currentStep === 0
  const isLast = currentStep === totalSteps - 1

  return (
    <Box
      sx={{
        p: 2,
        bgcolor: 'background.paper',
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 2,
        mt: 2,
      }}
    >
      {/* Progress bar */}
      <LinearProgress
        variant="determinate"
        value={progress}
        sx={{
          mb: 1.5,
          height: 6,
          borderRadius: 3,
          bgcolor: 'action.hover',
          '& .MuiLinearProgress-bar': {
            bgcolor: 'secondary.main',
            borderRadius: 3,
          },
        }}
      />

      <Stack
        sx={{
          flexDirection: { xs: 'column', sm: 'row' },
          gap: 1.5,
          alignItems: { xs: 'stretch', sm: 'center' },
        }}
      >
        {/* Step indicator */}
        <Stack sx={{ flexDirection: 'row', gap: 1, alignItems: 'center' }}>
          <Chip
            label={`Paso ${currentStep + 1} / ${totalSteps}`}
            size="small"
            color="primary"
            sx={{ fontWeight: 700, fontFamily: 'monospace' }}
          />
          <Typography
            variant="body2"
            sx={{
              color: 'text.secondary',
              maxWidth: { xs: '100%', sm: 280 },
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {stepLabel}
          </Typography>
        </Stack>

        <Box sx={{ flexGrow: 1 }} />

        {/* Control buttons */}
        <Stack sx={{ flexDirection: 'row', gap: 0.5, alignItems: 'center' }}>
          <Tooltip title="Reiniciar">
            <span>
              <IconButton size="small" onClick={onReset} color="primary">
                <RestartAltIcon />
              </IconButton>
            </span>
          </Tooltip>

          <Tooltip title="Anterior">
            <span>
              <IconButton size="small" onClick={onPrev} disabled={isFirst} color="primary">
                <SkipPreviousIcon />
              </IconButton>
            </span>
          </Tooltip>

          <Tooltip title={isPlaying ? 'Pausar' : 'Reproducir'}>
            <span>
              <IconButton
                size="small"
                onClick={isPlaying ? onPause : onPlay}
                disabled={isLast}
                color="secondary"
                sx={{
                  bgcolor: 'secondary.main',
                  color: '#fff',
                  '&:hover': { bgcolor: 'secondary.dark' },
                  '&.Mui-disabled': { bgcolor: 'action.disabledBackground' },
                }}
              >
                {isPlaying ? <PauseIcon /> : <PlayArrowIcon />}
              </IconButton>
            </span>
          </Tooltip>

          <Tooltip title="Siguiente">
            <span>
              <IconButton size="small" onClick={onNext} disabled={isLast} color="primary">
                <SkipNextIcon />
              </IconButton>
            </span>
          </Tooltip>
        </Stack>

        {/* Speed slider */}
        <Stack sx={{ flexDirection: 'row', gap: 1, alignItems: 'center', minWidth: 160 }}>
          <Typography variant="caption" sx={{ color: 'text.secondary', whiteSpace: 'nowrap' }}>
            Velocidad:
          </Typography>
          <Slider
            value={2200 - speed}
            min={200}
            max={2000}
            step={200}
            size="small"
            onChange={(_, v) => onSpeedChange(2200 - (v as number))}
            sx={{
              color: 'secondary.main',
              '& .MuiSlider-thumb': { width: 14, height: 14 },
            }}
          />
          <Typography variant="caption" sx={{ color: 'text.secondary', whiteSpace: 'nowrap', minWidth: 30 }}>
            {(speed / 1000).toFixed(1)}s
          </Typography>
        </Stack>
      </Stack>
    </Box>
  )
}
