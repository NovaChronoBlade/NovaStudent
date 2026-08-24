/**
 * HashTableVisualizer — Visualiza la tabla hash con encadenamiento.
 * - Índices de fila desde 1 (internamente 0-based).
 * - Vista compacta para n > 16: filas vacías se colapsan con "···".
 */
import React, { useState } from 'react'
import { Box, Button, Chip, Stack, Typography } from '@mui/material'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import ExpandLessIcon from '@mui/icons-material/ExpandLess'
import type { PasoHash } from '../../algorithms/types'

interface HashTableVisualizerProps {
  tabla: number[][]          // tabla[i] = cadena de valores en posición i
  pasoActual?: PasoHash      // paso de animación actual
  indiceResaltado?: number   // índice a resaltar (ej: durante inserción)
}

const COMPACT_THRESHOLD = 16
const COMPACT_EDGE = 4  // Cuántas filas mostrar al inicio y al final

export const HashTableVisualizer: React.FC<HashTableVisualizerProps> = ({
  tabla,
  pasoActual,
  indiceResaltado,
}) => {
  const [expandido, setExpandido] = useState(false)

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

  // ── Modo compacto ──────────────────────────────────────────────────────────
  const usarCompacto = n > COMPACT_THRESHOLD

  // En modo compacto: mostrar primeras + activa + últimas filas, ocultar vacías intermedias
  const getIndicesVisibles = (): number[] => {
    if (!usarCompacto || expandido) return Array.from({ length: n }, (_, i) => i)

    const inicio = Array.from({ length: Math.min(COMPACT_EDGE, n) }, (_, i) => i)
    const fin    = Array.from({ length: Math.min(COMPACT_EDGE, n) }, (_, i) => n - Math.min(COMPACT_EDGE, n) + i)

    // Incluir el índice activo (si hay animación) y vecinos
    const extras: number[] = []
    if (indiceActivo >= 0 && indiceActivo < n) {
      for (let d = -1; d <= 1; d++) {
        const r = indiceActivo + d
        if (r >= 0 && r < n) extras.push(r)
      }
    }
    // También incluir filas ocupadas (hasta 3 adicionales)
    let ocupadasExtra = 0
    for (let i = COMPACT_EDGE; i < n - COMPACT_EDGE; i++) {
      if (activeTabla[i].length > 0 && ocupadasExtra < 3) {
        extras.push(i)
        ocupadasExtra++
      }
    }

    return [...new Set([...inicio, ...extras, ...fin])].sort((a, b) => a - b)
  }

  const indicesVisibles = getIndicesVisibles()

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
        {/* Índice (1-based) */}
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
          {i + 1}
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
              const esValorActivo = esActivo && val === pasoActual?.clave
              const esNuevo = esValorActivo && vi === cadena.length - 1 && !esEncontrado && !esEliminacion
              const esEliminadoChip = esEliminacion && esValorActivo

              const chipBg = esEliminadoChip
                ? '#E02424'
                : esEncontrado && esValorActivo
                ? 'secondary.main'
                : esNuevo
                ? '#F5A623'
                : 'action.hover'

              const chipColor = (esEliminadoChip || esNuevo || (esActivo && esEncontrado && val === pasoActual?.clave))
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

  // Separador visual entre grupos de filas colapsadas
  const renderSeparador = (key: string, ocultas: number) => (
    <Box
      key={key}
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        px: 1.5,
        py: 0.5,
        borderRadius: '8px',
        border: '1px dashed',
        borderColor: 'divider',
        bgcolor: 'transparent',
      }}
    >
      <Box
        sx={{
          minWidth: 36,
          height: 28,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: '6px',
          bgcolor: 'action.hover',
          color: 'text.disabled',
          fontWeight: 700,
          fontSize: 14,
          letterSpacing: 2,
          fontFamily: 'var(--font-mono)',
        }}
      >
        ···
      </Box>
      <Typography variant="caption" color="text.disabled" sx={{ fontStyle: 'italic' }}>
        {ocultas} fila{ocultas !== 1 ? 's' : ''} vacía{ocultas !== 1 ? 's' : ''} oculta{ocultas !== 1 ? 's' : ''}
      </Typography>
    </Box>
  )

  // Construir lista de filas con separadores intercalados
  const renderFilas = () => {
    if (!usarCompacto || expandido) {
      return indicesVisibles.map(i => renderFila(i))
    }

    const items: React.ReactNode[] = []
    let prev = -1
    for (const idx of indicesVisibles) {
      if (prev !== -1 && idx > prev + 1) {
        const ocultas = idx - prev - 1
        items.push(renderSeparador(`sep-${prev}-${idx}`, ocultas))
      }
      items.push(renderFila(idx))
      prev = idx
    }
    return items
  }

  // Layout: para tablas grandes no compactas, usar 2 columnas si expandido y n > 24
  const usarColumnas = expandido && n > 24
  const mitad = Math.ceil(indicesVisibles.length / 2)

  if (usarColumnas) {
    const col1 = indicesVisibles.slice(0, mitad)
    const col2 = indicesVisibles.slice(mitad)
    return (
      <Box>
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1, maxHeight: 520, overflowY: 'auto' }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
            {col1.map(i => renderFila(i))}
          </Box>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
            {col2.map(i => renderFila(i))}
          </Box>
        </Box>
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 1.5 }}>
          <Button
            size="small"
            variant="text"
            startIcon={<ExpandLessIcon />}
            onClick={() => setExpandido(false)}
            sx={{ textTransform: 'none', color: 'text.secondary', fontSize: 12 }}
          >
            Colapsar (mostrando {n})
          </Button>
        </Box>
      </Box>
    )
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75, maxHeight: 480, overflowY: 'auto', pr: 0.5 }}>
        {renderFilas()}
      </Box>

      {usarCompacto && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 1.5 }}>
          <Button
            size="small"
            variant="text"
            startIcon={expandido ? <ExpandLessIcon /> : <ExpandMoreIcon />}
            onClick={() => setExpandido(v => !v)}
            sx={{ textTransform: 'none', color: 'text.secondary', fontSize: 12 }}
          >
            {expandido
              ? `Colapsar (mostrando ${n})`
              : `Ver todo (${n} posiciones)`}
          </Button>
        </Box>
      )}
    </Box>
  )
}
