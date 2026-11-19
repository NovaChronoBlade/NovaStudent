import React from 'react'
import { Box, Typography } from '@mui/material'
import type { BloqueDatos, PasoExterna } from '../../algorithms/externalSearch'

export type TipoExterno = 'secuencial-externa' | 'binaria-indexada' | 'hashing-externo' | 'arboles-b'

export interface BloqueVisualizerProps {
  bloques: BloqueDatos[]
  tipo: TipoExterno | string
  pasoActual?: PasoExterna
}

export const BloquesVisualizer: React.FC<BloqueVisualizerProps> = ({ bloques, tipo, pasoActual }) => {
  const isIndexada = tipo === 'binaria-indexada'
  const isHashing  = tipo === 'hashing-externo'
  const isBTree    = tipo === 'arboles-b'
  const bloqueLabel = isHashing ? 'Cubeta' : isBTree ? 'Nodo' : 'Bloque'

  // Si hay snapshot de post-eliminación, usar eso para el disco
  const bloquesDisco = pasoActual?.bloquesSnapshot ?? bloques

  return (
    <Box>
      {/* Memoria Principal (RAM) */}
      <Box
        sx={{
          border: '2px solid',
          borderColor: 'secondary.main',
          borderRadius: 2,
          p: 2,
          mb: 2,
          bgcolor: 'background.paper',
        }}
      >
        <Typography variant="caption" sx={{ fontWeight: 700, color: 'secondary.main', display: 'block', mb: 1.5 }}>
          Memoria Principal (RAM)
        </Typography>
        <Box sx={{ display: 'flex', gap: 2, minHeight: 80, flexWrap: 'wrap' }}>
          {/* ÍÍndice / Directorio */}
          {(isIndexada || isHashing) && (
            <Box
              sx={{
                flex: 1,
                border: '1px solid',
                borderColor: 'warning.main',
                borderTop: '4px solid',
                borderTopColor: 'warning.main',
                borderRadius: 1,
                p: 1.5,
                bgcolor: 'rgba(245,166,35,0.04)',
                minWidth: 120,
              }}
            >
              <Typography variant="caption" sx={{ fontWeight: 700, display: 'block', mb: 1, color: 'warning.main' }}>
                {isHashing ? 'Directorio Hash' : 'Tabla de ÍÍÍndices'}
              </Typography>
              <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                {bloques.map((b, i) => {
                  const maxVal = b.valores[b.valores.length - 1]
                  const activo = pasoActual?.fase === 'lectura_indice' && pasoActual.indiceEnBloque === i
                  return (
                    <Box
                      key={i}
                      sx={{
                        border: `2px solid ${activo ? '#F5A623' : '#CBD5E1'}`,
                        bgcolor: activo ? 'rgba(245, 166, 35, 0.12)' : 'background.paper',
                        px: 1, py: 0.5, borderRadius: 1, fontSize: 11,
                        fontWeight: activo ? 700 : 400,
                        transition: 'all 0.2s ease',
                      }}
                    >
                      {isHashing ? `h(k)=${i}→C${i}` : `Max B${i}: ${maxVal}`}
                    </Box>
                  )
                })}
              </Box>
            </Box>
          )}

          {/* Bloque/Cubeta/Nodo cargado */}
          <Box
            sx={{
              flex: 2,
              border: '1px solid',
              borderColor: '#3B82F6',
              borderTop: '4px solid #3B82F6',
              borderRadius: 1,
              p: 1.5,
              bgcolor: 'rgba(59,130,246,0.04)',
              minWidth: 160,
            }}
          >
            <Typography variant="caption" sx={{ fontWeight: 700, display: 'block', mb: 1, color: '#3B82F6' }}>
              {bloqueLabel} activo en RAM
            </Typography>
            {pasoActual?.bloqueActivo !== null && pasoActual?.bloqueActivo !== undefined ? (
              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                {bloques[pasoActual.bloqueActivo]?.valores.map((v, idx) => {
                  const isComparing = pasoActual.indiceEnBloque === idx
                  const isMatch = isComparing && pasoActual.fase === 'coincidencia'
                  const isElim  = isComparing && (pasoActual.fase === 'eliminado' || pasoActual.fase === 'desplazamiento')
                  return (
                    <Box
                      key={idx}
                      sx={{
                        border: `2px solid ${isMatch ? '#10B981' : isElim ? '#E02424' : isComparing ? '#F5A623' : '#94A3B8'}`,
                        bgcolor: isMatch ? 'rgba(16, 185, 129, 0.15)' : isElim ? 'rgba(224, 36, 36, 0.15)' : isComparing ? 'rgba(245, 166, 35, 0.12)' : 'action.hover',
                        width: 40, height: 40,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        borderRadius: 1, fontWeight: 700, fontSize: 13,
                        transform: isComparing ? 'scale(1.12)' : 'scale(1)',
                        transition: 'all 0.2s ease',
                      }}
                    >
                      {v}
                    </Box>
                  )
                })}
              </Box>
            ) : (
              <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic', py: 1 }}>
                Ningún bloque cargado en memoria.
              </Typography>
            )}
          </Box>
        </Box>
      </Box>

      {/* Almacenamiento Secundario (Disco) */}
      <Box
        sx={{
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 2,
          p: 2,
          bgcolor: 'action.hover',
        }}
      >
        <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', display: 'block', mb: 1.5 }}>
          Almacenamiento Secundario (Disco)
        </Typography>
        {bloquesDisco.length === 0 ? (
          <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic', py: 1 }}>
            Disco vacío. Inserta registros para comenzar.
          </Typography>
        ) : (
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 1.5 }}>
            {bloquesDisco.map((b, i) => {
              const isLoaded = pasoActual?.bloqueActivo === i && !pasoActual?.bloquesSnapshot
              return (
                <Box
                  key={b.id}
                  sx={{
                    border: `2px solid ${isLoaded ? '#3B82F6' : 'divider'}`,
                    bgcolor: isLoaded ? 'action.selected' : 'background.paper',
                    borderRadius: 1.5,
                    p: 1.5,
                    opacity: isLoaded ? 0.8 : 1,
                    transition: 'all 0.3s ease',
                  }}
                >
                  <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', display: 'block', mb: 0.75, borderBottom: '1px solid', borderColor: 'divider', pb: 0.5 }}>
                    {bloqueLabel} {b.id}
                  </Typography>
                  <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                    {b.valores.map((v, idx) => (
                      <Box
                        key={idx}
                        sx={{
                          bgcolor: 'action.selected',
                          border: '1px solid',
                          borderColor: 'divider',
                          px: 0.75, py: 0.25,
                          borderRadius: 0.5,
                          fontSize: 12,
                          fontFamily: 'var(--font-mono)',
                        }}
                      >
                        {v}
                      </Box>
                    ))}
                  </Box>
                </Box>
              )
            })}
          </Box>
        )}
      </Box>
    </Box>
  )
}
