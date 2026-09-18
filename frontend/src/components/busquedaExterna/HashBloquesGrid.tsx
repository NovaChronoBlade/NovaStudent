/**
 * HashBloquesGrid — Visualización de Hash por bloques.
 * Soporta modo: enlazada (encadenamiento) y overflow (área de desbordamiento).
 */
import React from 'react'
import { Box, Card, Divider, Typography } from '@mui/material'
import type { EstadoHashExt } from '../../algorithms/externalSearchLogic'

const NAVY = '#1E2761'

type TipoResaltado = 'buscando' | 'encontrado' | 'insertado' | 'eliminando' | 'comparando'

const COLOR_BORDE: Record<TipoResaltado, string> = {
  buscando:   '#3B82F6',
  encontrado: '#10B981',
  insertado:  '#00C2A8',
  eliminando: '#E74C3C',
  comparando: '#F59E0B',
}

const COLOR_BG: Record<TipoResaltado, string> = {
  buscando:   '#EFF6FF',
  encontrado: '#D1FAE5',
  insertado:  '#CCFBF1',
  eliminando: '#FEE2E2',
  comparando: '#FEF3C7',
}

interface Props {
  estado: EstadoHashExt
  resaltados: Record<string, TipoResaltado>
}

/** Celda individual reutilizable */
const Celda: React.FC<{
  valor: string | null
  resaltKey: string
  label: string | number
  resaltados: Record<string, TipoResaltado>
}> = ({ valor, resaltKey, label, resaltados }) => {
  const tipo = resaltados[resaltKey]
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 0.75,
        px: 0.75,
        py: 0.4,
        borderRadius: 1,
        border: `1.5px solid ${tipo ? COLOR_BORDE[tipo] : '#CBD5E1'}`,
        bgcolor: tipo ? COLOR_BG[tipo] : valor ? 'background.paper' : 'action.hover',
        transition: 'all 0.25s ease',
        transform: tipo ? 'scale(1.04)' : 'scale(1)',
      }}
    >
      <Typography
        variant="caption"
        sx={{ color: 'text.disabled', fontFamily: 'var(--font-mono)', fontSize: 10, minWidth: 18 }}
      >
        {label}
      </Typography>
      <Typography
        variant="body2"
        sx={{
          fontFamily: 'var(--font-mono)',
          fontWeight: tipo ? 700 : 400,
          color: tipo ? COLOR_BORDE[tipo] : valor ? 'text.primary' : 'text.disabled',
          flex: 1,
          textAlign: 'center',
          fontSize: 13,
        }}
      >
        {valor ?? '—'}
      </Typography>
    </Box>
  )
}

export const HashBloquesGrid: React.FC<Props> = ({ estado, resaltados }) => {
  const { tabla, lista, overflow, overflowTamano, config } = estado
  const { tamano, tamanoBloque, cantidadBloques, metodoColision } = config

  /** Máximo nivel de colisión en modo enlazada */
  const maxNivel = metodoColision === 'enlazada'
    ? Math.max(0, ...lista.map(l => l.length - 1))
    : 0

  return (
    <Box>
      {/* Bloques principales */}
      <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', mb: 2 }}>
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
                if (globalIdx >= tamano) return null
                const valor = metodoColision === 'enlazada'
                  ? (lista[globalIdx]?.[0] ?? null)
                  : tabla[globalIdx]
                return (
                  <Celda
                    key={i}
                    valor={valor}
                    resaltKey={`main-${globalIdx}`}
                    label={globalIdx + 1}
                    resaltados={resaltados}
                  />
                )
              })}
            </Box>
          </Card>
        ))}
      </Box>

      {/* Nodos de colisión — modo enlazada */}
      {metodoColision === 'enlazada' && maxNivel > 0 && (
        <Box sx={{ mb: 2 }}>
          <Typography variant="caption" sx={{ color: 'warning.main', fontWeight: 700, display: 'block', mb: 1 }}>
            Nodos de Colisión (Encadenamiento)
          </Typography>
          {Array.from({ length: cantidadBloques }).flatMap((_, b) =>
            Array.from({ length: tamanoBloque }).flatMap((__, i) => {
              const globalIdx = b * tamanoBloque + i
              if (globalIdx >= tamano) return []
              return Array.from({ length: maxNivel }, (__, nivel) => {
                const val = lista[globalIdx]?.[nivel + 1] ?? null
                if (!val) return null
                return (
                  <Box
                    key={`${globalIdx}-${nivel + 1}`}
                    sx={{ display: 'flex', alignItems: 'center', gap: 0.5, ml: 1, mb: 0.25 }}
                  >
                    <Typography variant="caption" color="text.secondary">→</Typography>
                    <Celda
                      valor={val}
                      resaltKey={`enlazada-${globalIdx}-${nivel + 1}`}
                      label={`${globalIdx + 1}.${nivel + 1}`}
                      resaltados={resaltados}
                    />
                  </Box>
                )
              }).filter(Boolean)
            })
          )}
        </Box>
      )}

      {/* Zona de desbordamiento — modo overflow */}
      {metodoColision === 'overflow' && (
        <Box>
          <Divider sx={{ mb: 1 }} />
          <Typography variant="caption" sx={{ color: 'error.main', fontWeight: 700, display: 'block', mb: 1 }}>
            Zona de Desbordamiento ({overflowTamano} posiciones)
          </Typography>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            {Array.from({ length: overflowTamano }).map((_, o) => (
              <Box key={o} sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.25 }}>
                <Celda
                  valor={overflow[o]}
                  resaltKey={`ovf-${o}`}
                  label={o + 1}
                  resaltados={resaltados}
                />
                {overflow[o] !== null && estado.overflowIndices[o] !== null && (
                  <Typography variant="caption" sx={{ fontSize: 9, color: 'text.disabled' }}>
                    ←pos.{(estado.overflowIndices[o] ?? 0) + 1}
                  </Typography>
                )}
              </Box>
            ))}
          </Box>
        </Box>
      )}
    </Box>
  )
}
