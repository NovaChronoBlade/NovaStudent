/**
 * HashTableVisualizer — Visualiza la tabla hash con encadenamiento.
 * Cada fila muestra el índice y su cadena de valores.
 * Resalta el índice activo del paso de animación.
 */
import React from 'react'
import { Box, Chip, Stack, Typography } from '@mui/material'
import type { PasoHash } from '../../algorithms/types'

interface HashTableVisualizerProps {
  tabla: number[][]          // tabla[i] = cadena de valores en posición i
  pasoActual?: PasoHash      // paso de animación actual (puede ser null)
  indiceResaltado?: number   // índice a resaltar (ej: durante inserción)
}

export const HashTableVisualizer: React.FC<HashTableVisualizerProps> = ({
  tabla,
  pasoActual,
  indiceResaltado,
}) => {
  const activeTabla = pasoActual?.tablaSnapshot ?? tabla
  const n = activeTabla.length

  if (n === 0) {
    return (
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: 80,
          border: '2px dashed',
          borderColor: 'divider',
          borderRadius: 2,
          p: 3,
        }}
      >
        <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center' }}>
          Tabla vacía (n = 0).
        </Typography>
      </Box>
    )
  }

  const indiceActivo = pasoActual?.indiceCalculado ?? indiceResaltado ?? -1
  const esColision   = pasoActual?.colision ?? false
  const esEncontrado = Boolean(pasoActual && pasoActual.mensaje.includes('✓'))
  const esEliminacion = pasoActual?.tipoOperacion === 'eliminar'

  // Para tablas grandes (n > 20), usar 2 columnas
  const usarColumnas = n > 16

  const renderFila = (i: number) => {
    const cadena = activeTabla[i]
    const esActivo = i === indiceActivo

    const borderActivo = esEliminacion
      ? esColision ? '#F5A623' : '#E02424'
      : esColision
      ? '#F5A623'
      : esEncontrado
      ? 'secondary.main'
      : 'primary.main'

    const bgActivo = esEliminacion
      ? esColision ? 'rgba(245,166,35,0.08)' : 'rgba(224,36,36,0.08)'
      : esColision
      ? 'rgba(245,166,35,0.08)'
      : esEncontrado
      ? 'rgba(0,194,168,0.08)'
      : 'rgba(245,166,35,0.08)'

    const badgeBgActivo = esEliminacion
      ? esColision ? '#F5A623' : '#E02424'
      : esColision
      ? '#F5A623'
      : esEncontrado
      ? 'secondary.main'
      : '#F5A623'

    return (
      <Box
        key={i}
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          px: 1.5,
          py: 0.75,
          borderRadius: '8px',
          border: '1px solid',
          borderColor: esActivo ? borderActivo : 'divider',
          bgcolor: esActivo ? bgActivo : 'background.paper',
          transition: 'all 0.3s ease',
          boxShadow: esActivo ? 'var(--shadow-sm)' : 'none',
        }}
      >
        {/* Índice */}
        <Box
          sx={{
            minWidth: 36,
            height: 36,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: '6px',
            bgcolor: esActivo ? badgeBgActivo : 'action.selected',
            color: esActivo ? '#fff' : 'text.primary',
            fontWeight: 700,
            fontSize: 13,
            fontFamily: 'var(--font-mono)',
            transition: 'all 0.3s ease',
          }}
        >
          {i}
        </Box>

        {/* Flecha */}
        <Typography
          sx={{
            color: esActivo ? (esColision ? '#F5A623' : esEliminacion ? '#E02424' : 'primary.main') : 'text.secondary',
            fontSize: 14,
            fontFamily: 'var(--font-mono)',
            userSelect: 'none',
          }}
        >
          →
        </Typography>

        {/* Cadena de valores */}
        {cadena.length === 0 ? (
          <Typography
            variant="caption"
            sx={{ color: 'text.secondary', fontStyle: 'italic', fontSize: 12 }}
          >
            vacío
          </Typography>
        ) : (
          <Stack sx={{ flexDirection: 'row', gap: 0.5, flexWrap: 'wrap' }}>
            {cadena.map((val, vi) => {
              const esValorActivo = esActivo && val === pasoActual?.valor
              const esNuevo = esValorActivo && vi === cadena.length - 1 && !esEncontrado && !esEliminacion
              const esEliminadoChip = esEliminacion && esValorActivo

              const chipBg = esEliminadoChip
                ? '#E02424'
                : esEncontrado && esValorActivo
                ? 'secondary.main'
                : esNuevo
                ? '#F5A623'
                : 'action.hover'

              const chipColor = (esEliminadoChip || esNuevo || (esActivo && esEncontrado && val === pasoActual?.valor))
                ? '#fff'
                : 'text.primary'

              const chipBorder = esEliminadoChip
                ? '#E02424'
                : esEncontrado && esValorActivo
                ? 'secondary.main'
                : esNuevo
                ? '#F5A623'
                : 'transparent'

              return (
                <Chip
                  key={vi}
                  label={val}
                  size="small"
                  sx={{
                    fontFamily: 'var(--font-mono)',
                    fontWeight: 700,
                    fontSize: 12,
                    bgcolor: chipBg,
                    color: chipColor,
                    border: '1px solid',
                    borderColor: chipBorder,
                    animation:
                      esEliminadoChip || (esEncontrado && esValorActivo)
                        ? 'pop 0.5s cubic-bezier(0.34, 1.56, 0.64, 1)'
                        : esValorActivo
                        ? 'pulse 1s infinite'
                        : esNuevo
                        ? 'pulse 1s infinite'
                        : 'none',
                  }}
                />
              )
            })}
          </Stack>
        )}
      </Box>
    )
  }

  if (!usarColumnas) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75, maxHeight: 480, overflowY: 'auto', pr: 0.5 }}>
        {activeTabla.map((_, i) => renderFila(i))}
      </Box>
    )
  }

  // Dividir en 2 columnas para tablas grandes
  const mitad = Math.ceil(n / 2)
  const col1 = Array.from({ length: mitad }, (_, i) => i)
  const col2 = Array.from({ length: n - mitad }, (_, i) => i + mitad)

  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1, maxHeight: 520, overflowY: 'auto' }}>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
        {col1.map(i => renderFila(i))}
      </Box>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
        {col2.map(i => renderFila(i))}
      </Box>
    </Box>
  )
}
