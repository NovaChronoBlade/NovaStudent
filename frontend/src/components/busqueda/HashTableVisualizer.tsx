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
  const n = tabla.length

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
  const esEncontrado = pasoActual && pasoActual.mensaje.includes('✓')

  // Para tablas grandes (n > 20), usar 2 columnas
  const usarColumnas = n > 16

  const renderFila = (i: number) => {
    const cadena = tabla[i]
    const esActivo = i === indiceActivo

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
          borderColor: esActivo
            ? esColision
              ? '#F5A623'
              : esEncontrado
              ? 'secondary.main'
              : 'primary.main'
            : 'divider',
          bgcolor: esActivo
            ? esColision
              ? 'rgba(245,166,35,0.08)'
              : esEncontrado
              ? 'rgba(0,194,168,0.08)'
              : 'rgba(30,39,97,0.06)'
            : 'background.paper',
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
            bgcolor: esActivo
              ? esColision
                ? '#F5A623'
                : esEncontrado
                ? 'secondary.main'
                : 'primary.main'
              : 'rgba(30,39,97,0.08)',
            color: esActivo ? '#fff' : 'primary.main',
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
            color: esActivo ? (esColision ? '#F5A623' : 'primary.main') : 'text.secondary',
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
              const esNuevo =
                esActivo && pasoActual && val === pasoActual.valor && vi === cadena.length - 1
              return (
                <Chip
                  key={vi}
                  label={val}
                  size="small"
                  sx={{
                    fontFamily: 'var(--font-mono)',
                    fontWeight: 700,
                    fontSize: 12,
                    bgcolor: esNuevo
                      ? 'secondary.main'
                      : esActivo && esEncontrado && val === pasoActual?.valor
                      ? 'secondary.main'
                      : 'rgba(30,39,97,0.1)',
                    color: esNuevo || (esActivo && esEncontrado && val === pasoActual?.valor)
                      ? '#fff'
                      : 'primary.main',
                    border: '1px solid',
                    borderColor: esNuevo ? 'secondary.main' : 'transparent',
                    animation:
                      esActivo && esEncontrado && val === pasoActual?.valor
                        ? 'pop 0.5s cubic-bezier(0.34, 1.56, 0.64, 1)'
                        : esActivo && val === pasoActual?.valor
                        ? 'pulse 1s infinite'
                        : esNuevo
                        ? 'pop 0.5s ease'
                        : 'none',
                    '@keyframes pop': {
                      '0%': { transform: 'scale(1)' },
                      '50%': { transform: 'scale(1.2)', boxShadow: '0 0 15px rgba(0,194,168,0.7)' },
                      '100%': { transform: 'scale(1)' },
                    },
                    '@keyframes pulse': {
                      '0%': { transform: 'scale(1)' },
                      '50%': { transform: 'scale(1.1)', boxShadow: '0 0 10px rgba(30,39,97,0.4)' },
                      '100%': { transform: 'scale(1)' },
                    },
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
        {tabla.map((_, i) => renderFila(i))}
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
