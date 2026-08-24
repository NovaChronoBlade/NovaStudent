/**
 * ArrayVisualizer — Visualiza un arreglo con slots vacíos/ocupados.
 * Resalta el estado del paso actual de la animación.
 * Soporta indicadores de low/high/mid para búsqueda binaria.
 */
import React, { useMemo } from 'react'
import { Box, Typography, Tooltip } from '@mui/material'
import type { PasoSecuencial, PasoBinaria } from '../../algorithms/types'

// ---------------------------------------------------------------------------
// Tipos de estado visual por celda
// ---------------------------------------------------------------------------
type EstadoCelda =
  | 'vacia'       // null, no ocupado
  | 'ocupada'     // tiene valor, sin resaltar
  | 'revisando'   // valor activo en comparación (amarillo/pulse)
  | 'actual'      // valor activo de la estructura (navy)
  | 'encontrado'  // match de búsqueda (teal + glow)
  | 'eliminando'  // match para eliminación (rojo + glow)
  | 'desplazando' // elemento siendo desplazado / shift (ámbar + pulse)
  | 'descartado'  // fuera del rango activo (gris)
  | 'low'         // límite inferior binaria (navy claro)
  | 'high'        // límite superior binaria (navy claro)
  | 'mid'         // punto medio binaria (navy)

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------
interface ArrayVisualizerProps {
  slots: (number | null)[]
  tipo: 'secuencial' | 'binaria'
  pasoActual?: PasoSecuencial | PasoBinaria
  onSlotClick?: (idx: number, valor: number | null) => void
}

// ---------------------------------------------------------------------------
// Tamaño dinámico de celda según n
// ---------------------------------------------------------------------------
function cellSize(n: number) {
  if (n <= 8)  return { w: 60, h: 60, fs: 16, gap: 6 }
  if (n <= 12) return { w: 52, h: 52, fs: 15, gap: 4 }
  if (n <= 18) return { w: 44, h: 44, fs: 14, gap: 3 }
  if (n <= 24) return { w: 36, h: 36, fs: 13, gap: 2 }
  return        { w: 30, h: 30, fs: 11, gap: 2 }
}

// ---------------------------------------------------------------------------
// Colores por estado (paleta docs/05-diseño-ui.md)
// ---------------------------------------------------------------------------
const COLORS: Record<EstadoCelda, { bg: string; text: string; border: string }> = {
  vacia:       { bg: '#ffffff',  text: '#9AA3B2', border: '#CADCFC' },
  ocupada:     { bg: '#F4F7FC',  text: '#20263B', border: '#CADCFC' },
  revisando:   { bg: '#FDE9C8',  text: '#8A5A00', border: '#F5A623' },
  actual:      { bg: '#1E2761',  text: '#ffffff',  border: '#1E2761' },
  encontrado:  { bg: '#00C2A8',  text: '#ffffff',  border: '#00C2A8' },
  eliminando:  { bg: '#FDE8E8',  text: '#9B1C1C', border: '#E02424' },
  desplazando: { bg: '#FEF3C7',  text: '#92400E', border: '#F59E0B' },
  descartado:  { bg: '#F0F0F0',  text: '#9AA3B2', border: '#e0e0e0' },
  low:         { bg: '#E8ECF8',  text: '#1E2761',  border: '#1E2761' },
  high:        { bg: '#E8ECF8',  text: '#1E2761',  border: '#1E2761' },
  mid:         { bg: '#1E2761',  text: '#ffffff',  border: '#1E2761' },
}

// ---------------------------------------------------------------------------
// Componente
// ---------------------------------------------------------------------------
export const ArrayVisualizer: React.FC<ArrayVisualizerProps> = ({
  slots,
  tipo,
  pasoActual,
  onSlotClick,
}) => {
  // Si el paso de simulación tiene un snapshot del arreglo, usamos ese
  const activeSlots = pasoActual?.slotsSnapshot ?? slots
  const n = activeSlots.length
  const cell = useMemo(() => cellSize(n), [n])

  // Determinar el estado visual de cada celda
  const estados: EstadoCelda[] = useMemo(() => {
    return activeSlots.map((val, idx) => {
      if (val === null) return 'vacia'

      if (!pasoActual) return 'ocupada'

      const esEliminacion = pasoActual.tipoOperacion === 'eliminar'

      if (tipo === 'secuencial') {
        const paso = pasoActual as PasoSecuencial

        if (esEliminacion) {
          if (paso.fase === 'coincidencia' && paso.indiceActual === idx) {
            return 'eliminando'
          }
          if (paso.fase === 'desplazamiento') {
            if (paso.indiceDestino === idx) return 'desplazando'
            if (paso.indiceActual === idx) return 'revisando'
          }
          if (paso.fase === 'completado') return 'ocupada'
        }

        if (paso.indiceActual === idx) {
          return paso.encontrado
            ? esEliminacion ? 'eliminando' : 'encontrado'
            : 'revisando'
        }
        if (paso.indiceActual >= 0 && idx < paso.indiceActual) return 'descartado'
        return 'ocupada'
      }

      if (tipo === 'binaria') {
        const paso = pasoActual as PasoBinaria

        if (esEliminacion) {
          if (paso.fase === 'coincidencia' && paso.mid === idx) {
            return 'eliminando'
          }
          if (paso.fase === 'desplazamiento') {
            if (paso.indiceDestino === idx) return 'desplazando'
            if (paso.mid === idx) return 'revisando'
          }
          if (paso.fase === 'completado') return 'ocupada'
        }

        // Fuera del rango activo → descartado
        if (idx < paso.low || idx > paso.high) return 'descartado'
        // mid (puede coincidir con low o high)
        if (paso.mid >= 0 && idx === paso.mid) {
          return paso.encontrado
            ? esEliminacion ? 'eliminando' : 'encontrado'
            : 'revisando'
        }
        // Marcadores de límites
        if (idx === paso.low)  return 'low'
        if (idx === paso.high) return 'high'
        return 'ocupada'
      }

      return 'ocupada'
    })
  }, [activeSlots, pasoActual, tipo])

  // Estado vacío explícito
  if (n === 0) {
    return (
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: 100,
          border: '2px dashed',
          borderColor: 'divider',
          borderRadius: 2,
          p: 3,
        }}
      >
        <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center' }}>
          Estructura vacía (n = 0). Configura un tamaño mayor para agregar elementos.
        </Typography>
      </Box>
    )
  }

  // Indicadores de paso
  const pasoBinaria = tipo === 'binaria' ? (pasoActual as PasoBinaria | undefined) : undefined
  const pasoSecuencial = tipo === 'secuencial' ? (pasoActual as PasoSecuencial | undefined) : undefined

  return (
    <Box sx={{ maxHeight: 400, overflowY: 'auto', overflowX: 'hidden', py: 2, px: 1 }}>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: `repeat(auto-fill, minmax(${cell.w}px, 1fr))`,
          gap: `${cell.gap}px`,
        }}
      >
        {Array.from({ length: n }).map((_, idx) => {
            const estado = estados[idx]
            const val = activeSlots[idx]
            const c = COLORS[estado]
            const isClickable = onSlotClick && val !== null

            let indicadorTexto = ''
            let indicadorColor = 'transparent'

            if (tipo === 'binaria' && pasoBinaria) {
              const esElim = pasoBinaria.tipoOperacion === 'eliminar'
              if (esElim && pasoBinaria.fase === 'coincidencia' && idx === pasoBinaria.mid) {
                indicadorTexto = 'ELIM'
                indicadorColor = '#E02424'
              } else if (esElim && pasoBinaria.fase === 'desplazamiento' && idx === pasoBinaria.indiceDestino) {
                indicadorTexto = '←'
                indicadorColor = '#F59E0B'
              } else if (esElim && pasoBinaria.fase === 'desplazamiento' && idx === pasoBinaria.mid) {
                indicadorTexto = 'MOVE'
                indicadorColor = '#F59E0B'
              } else if (idx === pasoBinaria.mid) {
                indicadorTexto = 'MID'
                indicadorColor = pasoBinaria.encontrado ? 'secondary.main' : 'primary.main'
              } else if (idx === pasoBinaria.low && idx === pasoBinaria.high) {
                indicadorTexto = 'L=H'
                indicadorColor = 'primary.main'
              } else if (idx === pasoBinaria.low) {
                indicadorTexto = 'LOW'
                indicadorColor = 'primary.main'
              } else if (idx === pasoBinaria.high) {
                indicadorTexto = 'HGH'
                indicadorColor = 'primary.main'
              }
            } else if (tipo === 'secuencial' && pasoSecuencial) {
              const esElim = pasoSecuencial.tipoOperacion === 'eliminar'
              if (esElim && pasoSecuencial.fase === 'coincidencia' && idx === pasoSecuencial.indiceActual) {
                indicadorTexto = 'ELIM'
                indicadorColor = '#E02424'
              } else if (esElim && pasoSecuencial.fase === 'desplazamiento' && idx === pasoSecuencial.indiceDestino) {
                indicadorTexto = '←'
                indicadorColor = '#F59E0B'
              } else if (esElim && pasoSecuencial.fase === 'desplazamiento' && idx === pasoSecuencial.indiceActual) {
                indicadorTexto = 'MOVE'
                indicadorColor = '#F59E0B'
              }
            }

            const tooltipTitle =
              tipo === 'binaria' && pasoBinaria
                ? idx === pasoBinaria.mid
                  ? 'mid (punto medio evaluado)'
                  : idx === pasoBinaria.low
                  ? 'low (límite inferior)'
                  : idx === pasoBinaria.high
                  ? 'high (límite superior)'
                  : ''
                : ''

            const cell_el = (
              <Box
                key={idx}
                onClick={() => isClickable && onSlotClick!(idx, val)}
                sx={{
                  position: 'relative',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  cursor: isClickable ? 'pointer' : 'default',
                }}
              >
                {/* Indicador de estado */}
                <Typography
                  variant="caption"
                  sx={{
                    fontSize: 9,
                    fontWeight: 700,
                    color: indicadorColor,
                    mb: 0.25,
                    height: 12,
                    lineHeight: 1,
                  }}
                >
                  {indicadorTexto}
                </Typography>

                {/* Celda principal */}
                <Box
                  sx={{
                    width: cell.w,
                    height: cell.h,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: '8px',
                    bgcolor: c.bg,
                    color: c.text,
                    border: '2px solid',
                    borderColor: c.border,
                    fontSize: cell.fs,
                    fontWeight: 700,
                    fontFamily: 'var(--font-mono)',
                    transition: 'all 0.3s cubic-bezier(0.4,0,0.2,1)',
                    animation:
                      estado === 'encontrado' || estado === 'eliminando'
                        ? 'pop 0.5s cubic-bezier(0.34, 1.56, 0.64, 1)'
                        : estado === 'revisando' || estado === 'actual' || estado === 'mid' || estado === 'desplazando'
                        ? 'pulse 1s infinite'
                        : 'none',
                    boxShadow:
                      estado === 'encontrado'
                        ? '0 0 12px rgba(0,194,168,0.5)'
                        : estado === 'eliminando'
                        ? '0 0 12px rgba(224,36,36,0.55)'
                        : estado === 'desplazando'
                        ? '0 0 10px rgba(245,158,11,0.5)'
                        : estado === 'revisando'
                        ? '0 0 10px rgba(245,166,35,0.45)'
                        : estado === 'actual' || estado === 'mid'
                        ? '0 0 8px rgba(30,39,97,0.3)'
                        : 'var(--shadow-sm)',
                    '&:hover': isClickable
                      ? { transform: 'scale(1.05)', boxShadow: 'var(--shadow-md)' }
                      : {},
                  }}
                >
                  {val !== null ? val : ''}
                </Box>

                {/* Índice */}
                <Typography
                  variant="caption"
                  sx={{
                    fontSize: 10,
                    color: 'text.secondary',
                    mt: 0.5,
                    fontFamily: 'var(--font-mono)',
                    lineHeight: 1,
                  }}
                >
                  {idx}
                </Typography>
              </Box>
            )

            return tooltipTitle ? (
              <Tooltip key={idx} title={tooltipTitle} placement="top" arrow>
                {cell_el}
              </Tooltip>
            ) : (
              <React.Fragment key={idx}>{cell_el}</React.Fragment>
            )
          })}
      </Box>
    </Box>
  )
}
