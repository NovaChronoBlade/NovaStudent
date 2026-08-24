import React, { useMemo } from 'react'
import {
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  Paper,
  Stack,
  Chip,
} from '@mui/material'
import type { HuffmanSymbol } from './huffmanTypes'

// ─── Component ────────────────────────────────────────────────────────────────

interface HuffmanFrequencyTableProps {
  symbols: HuffmanSymbol[]
  totalLen: number
}

export const HuffmanFrequencyTable: React.FC<HuffmanFrequencyTableProps> = ({
  symbols,
  totalLen,
}) => {
  const sumParts = useMemo(() => symbols.map((s) => s.prob.toFixed(4)), [symbols])
  const totalSum = useMemo(
    () => symbols.reduce((acc, s) => acc + s.prob, 0),
    [symbols],
  )

  return (
    <Box>
      <Typography variant="subtitle1" sx={{ color: 'primary.main', fontWeight: 700, mb: 1.5 }}>
        Tabla de Frecuencias y Probabilidades
      </Typography>

      <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2, mb: 2 }}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ bgcolor: 'primary.main' }}>
              <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Símbolo</TableCell>
              <TableCell sx={{ color: '#fff', fontWeight: 700 }} align="center">
                Frecuencia
              </TableCell>
              <TableCell sx={{ color: '#fff', fontWeight: 700 }} align="center">
                Probabilidad
              </TableCell>
              <TableCell sx={{ color: '#fff', fontWeight: 700 }} align="center">
                Fracción
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {symbols.map((s, idx) => (
              <TableRow
                key={s.char}
                sx={{
                  bgcolor: idx % 2 === 0 ? 'background.default' : 'background.paper',
                  '&:hover': { bgcolor: 'action.hover' },
                }}
              >
                <TableCell>
                  <Chip
                    label={s.char === ' ' ? '⎵ (espacio)' : s.char}
                    size="small"
                    sx={{
                      fontFamily: 'monospace',
                      fontWeight: 800,
                      fontSize: '1rem',
                      bgcolor: 'secondary.main',
                      color: '#fff',
                    }}
                  />
                </TableCell>
                <TableCell align="center">
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {s.freq}
                  </Typography>
                </TableCell>
                <TableCell align="center">
                  <Typography variant="body2" sx={{ fontFamily: 'monospace', fontWeight: 600, color: 'primary.main' }}>
                    {s.prob.toFixed(4)}
                  </Typography>
                </TableCell>
                <TableCell align="center">
                  <Typography variant="caption" sx={{ color: 'text.secondary', fontFamily: 'monospace' }}>
                    {s.numerator}/{s.denominator}
                  </Typography>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Summation display */}
      <Box
        sx={{
          p: 2,
          bgcolor: 'background.default',
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 2,
          fontFamily: 'monospace',
        }}
      >
        <Stack sx={{ flexDirection: 'row', gap: 0.5, flexWrap: 'wrap', alignItems: 'center' }}>
          <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>
            Σ Pi =
          </Typography>
          {sumParts.map((p, i) => (
            <React.Fragment key={i}>
              <Typography variant="body2" sx={{ fontFamily: 'monospace', color: 'primary.main' }}>
                {p}
              </Typography>
              {i < sumParts.length - 1 && (
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  +
                </Typography>
              )}
            </React.Fragment>
          ))}
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            =
          </Typography>
          <Typography
            variant="body1"
            sx={{ fontWeight: 800, fontFamily: 'monospace', color: 'secondary.main' }}
          >
            {totalSum.toFixed(4)}
          </Typography>
          {Math.abs(totalSum - 1) < 1e-9 ? (
            <Chip label="✓ = 1" color="success" size="small" sx={{ fontWeight: 700, ml: 1 }} />
          ) : (
            <Chip label={`≠ 1 (error: ${(totalSum - 1).toExponential(2)})`} color="error" size="small" sx={{ ml: 1 }} />
          )}
        </Stack>
        <Typography variant="caption" sx={{ color: 'text.secondary', mt: 0.5, display: 'block' }}>
          Total de caracteres procesados: {totalLen}
        </Typography>
      </Box>
    </Box>
  )
}
