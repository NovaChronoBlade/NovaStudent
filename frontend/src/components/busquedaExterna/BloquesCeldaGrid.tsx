/**
 * BloquesCeldaGrid — Visualización de bloques para Secuencial / Binaria.
 */
import React from 'react'
import { Box, Card, Typography } from '@mui/material'

const NAVY = '#1E2761'

type TipoResaltado = 'comparando' | 'buscando' | 'encontrado' | 'eliminando' | 'insertado'

const COLOR_BORDE: Record<TipoResaltado, string> = {
  comparando: '#F5A623',
  buscando:   '#3B82F6',
  encontrado: '#10B981',
  eliminando: '#E74C3C',
  insertado:  '#00C2A8',
}

const COLOR_BG: Record<TipoResaltado, string> = {
  comparando: '#FFFBEB',
  buscando:   '#EFF6FF',
  encontrado: '#D1FAE5',
  eliminando: '#FEE2E2',
  insertado:  '#CCFBF1',
}

interface Props {
  arreglo: (string | null)[]
  tamanoBloque: number
  cantidadBloques: number
  cantidadMax: number
  resaltados: Record<number, TipoResaltado>
}

export const BloquesCeldaGrid: React.FC<Props> = ({
  arreglo,
  tamanoBloque,
  cantidadBloques,
  cantidadMax,
  resaltados,
}) => (
  <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
    {Array.from({ length: cantidadBloques }).map((_, b) => (
      <Card key={b} elevation={1} sx={{ minWidth: 120 }}>
        <Box sx={{ bgcolor: NAVY, px: 1.5, py: 0.5 }}>
          <Typography variant="caption" sx={{ color: '#fff', fontWeight: 700 }}>
            Bloque {b + 1}
          </Typography>
        </Box>

        <Box sx={{ p: 1, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
          {Array.from({ length: tamanoBloque }).map((_, i) => {
            const globalIdx = b * tamanoBloque + i
            const utilizable = globalIdx < cantidadMax
            const valor = utilizable ? arreglo[globalIdx] : null
            const tipo = resaltados[globalIdx]

            return (
              <Box
                key={i}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 0.75,
                  px: 0.75,
                  py: 0.4,
                  borderRadius: 1,
                  border: `1.5px solid ${tipo ? COLOR_BORDE[tipo] : '#CBD5E1'}`,
                  bgcolor: tipo
                    ? COLOR_BG[tipo]
                    : utilizable
                    ? 'background.paper'
                    : 'action.hover',
                  opacity: utilizable ? 1 : 0.3,
                  transition: 'all 0.25s ease',
                  transform: tipo ? 'scale(1.04)' : 'scale(1)',
                }}
              >
                <Typography
                  variant="caption"
                  sx={{
                    color: 'text.disabled',
                    fontFamily: 'var(--font-mono)',
                    fontSize: 10,
                    minWidth: 18,
                  }}
                >
                  {utilizable ? globalIdx + 1 : ''}
                </Typography>
                <Typography
                  variant="body2"
                  sx={{
                    fontFamily: 'var(--font-mono)',
                    fontWeight: tipo ? 700 : 400,
                    color: tipo
                      ? COLOR_BORDE[tipo]
                      : valor
                      ? 'text.primary'
                      : 'text.disabled',
                    flex: 1,
                    textAlign: 'center',
                    fontSize: 13,
                  }}
                >
                  {valor ?? (utilizable ? '—' : '')}
                </Typography>
              </Box>
            )
          })}
        </Box>
      </Card>
    ))}
  </Box>
)
