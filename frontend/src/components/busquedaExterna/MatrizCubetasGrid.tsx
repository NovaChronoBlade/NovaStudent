/**
 * MatrizCubetasGrid — Tabla visual de cubetas para Búsquedas Dinámicas.
 */
import React from 'react'
import { Box } from '@mui/material'
import type { EstadoDinamica } from '../../algorithms/externalSearchLogic'

const TEAL = '#00C2A8'

interface Props {
  estado: EstadoDinamica
  colActiva: number
}

export const MatrizCubetasGrid: React.FC<Props> = ({ estado, colActiva }) => {
  const { cubetas, registros } = estado.config
  const { matriz, colisiones } = estado
  const maxCol = Math.max(0, ...colisiones.map(a => a.length))

  return (
    <Box sx={{ overflowX: 'auto' }}>
      <Box
        component="table"
        sx={{
          borderCollapse: 'collapse',
          fontFamily: 'var(--font-mono)',
          fontSize: 13,
          '& td, & th': {
            border: '1px solid',
            borderColor: 'divider',
            px: 1.5,
            py: 0.75,
            textAlign: 'center',
            minWidth: 48,
          },
        }}
      >
        {/* Encabezado de columnas */}
        <Box component="thead">
          <Box component="tr">
            <Box component="th" sx={{ bgcolor: 'action.hover', color: 'text.secondary' }} />
            {Array.from({ length: cubetas }).map((_, c) => (
              <Box
                component="th"
                key={c}
                sx={{
                  bgcolor: c === colActiva ? `${TEAL}22` : 'action.hover',
                  color: c === colActiva ? 'secondary.main' : 'text.secondary',
                  fontWeight: 700,
                }}
              >
                {c}
              </Box>
            ))}
          </Box>
        </Box>

        <Box component="tbody">
          {/* Filas de registros */}
          {Array.from({ length: registros }).map((_, r) => (
            <Box component="tr" key={r}>
              <Box
                component="td"
                sx={{ color: 'text.secondary', fontWeight: 600, bgcolor: 'action.hover' }}
              >
                {r + 1}
              </Box>
              {Array.from({ length: cubetas }).map((_, c) => {
                const v = matriz[c]?.[r]
                const isActive = c === colActiva
                return (
                  <Box
                    component="td"
                    key={c}
                    sx={{
                      bgcolor: v
                        ? isActive
                          ? `${TEAL}15`
                          : 'background.paper'
                        : 'action.hover',
                      color: v
                        ? isActive
                          ? 'secondary.main'
                          : 'text.primary'
                        : 'text.disabled',
                      fontWeight: v && isActive ? 700 : 400,
                    }}
                  >
                    {v ?? ''}
                  </Box>
                )
              })}
            </Box>
          ))}

          {/* Filas de colisiones */}
          {Array.from({ length: maxCol }).map((_, r) => (
            <Box component="tr" key={`col-${r}`}>
              <Box
                component="td"
                sx={{
                  color: 'warning.main',
                  fontWeight: 600,
                  bgcolor: '#FFFBEB',
                  fontSize: 11,
                }}
              >
                Col {r + 1}
              </Box>
              {Array.from({ length: cubetas }).map((_, c) => {
                const v = colisiones[c]?.[r]
                return (
                  <Box
                    component="td"
                    key={c}
                    sx={{
                      bgcolor: v ? '#FFFBEB' : 'action.hover',
                      color: v ? 'warning.dark' : 'text.disabled',
                      fontSize: 12,
                    }}
                  >
                    {v ?? ''}
                  </Box>
                )
              })}
            </Box>
          ))}
        </Box>
      </Box>
    </Box>
  )
}
