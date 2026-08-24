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
  Divider,
  Grid,
} from '@mui/material'
import DataUsageIcon from '@mui/icons-material/DataUsage'
import CompressIcon from '@mui/icons-material/Compress'
import SpeedIcon from '@mui/icons-material/Speed'
import type { CodeEntry } from './huffmanTypes'

// ─── Metric Card ──────────────────────────────────────────────────────────────

interface MetricCardProps {
  icon: React.ReactNode
  label: string
  bits: number
  color: string
}

const MetricCard: React.FC<MetricCardProps> = ({ icon, label, bits, color }) => (
  <Paper
    variant="outlined"
    sx={{
      p: 2,
      borderRadius: 2,
      borderColor: color,
      borderWidth: 2,
      textAlign: 'center',
    }}
  >
    <Box sx={{ color, mb: 0.5 }}>{icon}</Box>
    <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
      {label}
    </Typography>
    <Typography variant="h6" sx={{ fontWeight: 800, color, fontFamily: 'monospace' }}>
      {bits} bits
    </Typography>
    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
      ({(bits / 8).toFixed(2)} bytes)
    </Typography>
  </Paper>
)

// ─── Component ────────────────────────────────────────────────────────────────

interface HuffmanResultTableProps {
  codes: CodeEntry[]
  totalLen: number
  avgLength: number
  originalBits: number
  compressedBits: number
  compressionPct: number
}

export const HuffmanResultTable: React.FC<HuffmanResultTableProps> = ({
  codes,
  totalLen,
  avgLength,
  originalBits,
  compressedBits,
  compressionPct,
}) => {
  const sortedCodes = useMemo(
    () => [...codes].sort((a, b) => b.prob - a.prob || a.length - b.length),
    [codes],
  )

  const lFormulaParts = sortedCodes.map((c) => `${c.prob.toFixed(4)}·${c.length}`)
  const lFormulaResult = avgLength.toFixed(4)

  return (
    <Box>
      <Typography variant="subtitle1" sx={{ color: 'primary.main', fontWeight: 700, mb: 2 }}>
        Tabla de Códigos Huffman
      </Typography>

      {/* Code table */}
      <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2, mb: 3 }}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ bgcolor: 'primary.main' }}>
              <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Símbolo</TableCell>
              <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Código</TableCell>
              <TableCell sx={{ color: '#fff', fontWeight: 700 }} align="center">Li (bits)</TableCell>
              <TableCell sx={{ color: '#fff', fontWeight: 700 }} align="center">Pi</TableCell>
              <TableCell sx={{ color: '#fff', fontWeight: 700 }} align="center">Pi · Li</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {sortedCodes.map((c, idx) => (
              <TableRow
                key={c.char}
                sx={{
                  bgcolor: idx % 2 === 0 ? 'background.default' : 'background.paper',
                  '&:hover': { bgcolor: 'action.hover' },
                }}
              >
                <TableCell>
                  <Chip
                    label={c.char === ' ' ? '⎵' : c.char}
                    size="small"
                    sx={{ fontFamily: 'monospace', fontWeight: 800, fontSize: '0.9rem', bgcolor: 'secondary.main', color: '#fff' }}
                  />
                </TableCell>
                <TableCell>
                  <Chip
                    label={c.code}
                    size="small"
                    variant="outlined"
                    sx={{ fontFamily: 'monospace', fontWeight: 700, fontSize: '0.85rem', letterSpacing: 2 }}
                  />
                </TableCell>
                <TableCell align="center">
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {c.length}
                  </Typography>
                </TableCell>
                <TableCell align="center">
                  <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
                    {c.prob.toFixed(4)}
                  </Typography>
                </TableCell>
                <TableCell align="center">
                  <Typography variant="body2" sx={{ fontFamily: 'monospace', color: 'primary.main', fontWeight: 600 }}>
                    {c.piLi.toFixed(4)}
                  </Typography>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Average length formula */}
      <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, bgcolor: 'background.default', mb: 3 }}>
        <Typography variant="subtitle2" sx={{ color: 'primary.main', fontWeight: 700, mb: 1 }}>
          Longitud Media (L)
        </Typography>
        <Box sx={{ fontFamily: 'monospace', fontSize: '0.82rem', color: 'text.secondary', mb: 0.5 }}>
          <span style={{ fontWeight: 700, color: '#1E2761' }}>L = Σ Pi·Li = </span>
          {lFormulaParts.join(' + ')}
        </Box>
        <Stack sx={{ flexDirection: 'row', gap: 1, alignItems: 'center' }}>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>= </Typography>
          <Chip
            label={`${lFormulaResult} bits/símbolo`}
            color="secondary"
            sx={{ fontFamily: 'monospace', fontWeight: 800, fontSize: '0.9rem' }}
          />
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
            (total caracteres: {totalLen})
          </Typography>
        </Stack>
      </Paper>

      <Divider sx={{ mb: 3 }} />

      {/* Metrics */}
      <Typography variant="subtitle2" sx={{ color: 'primary.main', fontWeight: 700, mb: 2 }}>
        Métricas de Compresión
      </Typography>

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 4 }}>
          <MetricCard
            icon={<DataUsageIcon />}
            label="Peso original (8 bits/char)"
            bits={originalBits}
            color="#1E2761"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <MetricCard
            icon={<CompressIcon />}
            label="Peso comprimido (Huffman)"
            bits={compressedBits}
            color="#00C2A8"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Paper
            variant="outlined"
            sx={{
              p: 2,
              borderRadius: 2,
              borderColor: compressionPct >= 0 ? '#2ECC71' : '#E74C3C',
              borderWidth: 2,
              textAlign: 'center',
            }}
          >
            <Box sx={{ color: '#2ECC71', mb: 0.5 }}>
              <SpeedIcon />
            </Box>
            <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
              Compresión lograda
            </Typography>
            <Typography
              variant="h6"
              sx={{ fontWeight: 800, fontFamily: 'monospace', color: compressionPct >= 0 ? '#2ECC71' : '#E74C3C' }}
            >
              {compressionPct.toFixed(2)}%
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
              {compressionPct >= 0 ? 'reducción de tamaño' : 'expansión'}
            </Typography>
          </Paper>
        </Grid>
      </Grid>

      <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, bgcolor: 'background.default' }}>
        <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 0.5 }}>
          Fórmula de compresión:
        </Typography>
        <Typography variant="body2" sx={{ fontFamily: 'monospace', color: 'primary.main' }}>
          Compresión = (1 − {compressedBits}/{originalBits}) × 100 = {compressionPct.toFixed(2)}%
        </Typography>
      </Paper>
    </Box>
  )
}
