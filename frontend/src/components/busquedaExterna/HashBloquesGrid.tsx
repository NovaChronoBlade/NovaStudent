/**
 * HashBloquesGrid — Visualización de Hash por bloques.
 * Soporta modo: enlazada (encadenamiento) y overflow (área de desbordamiento).
 * Las colisiones se encadenan verticalmente debajo de la estructura del bloque al que pertenecen.
 */
import React from 'react'
import { Box, Card, Chip, Stack, Typography } from '@mui/material'
import LinkIcon from '@mui/icons-material/Link'
import DeviceHubIcon from '@mui/icons-material/DeviceHub'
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

/** Celda individual del bloque principal */
const Celda: React.FC<{
  valor: string | null
  resaltKey: string
  label: string | number
  tieneColision?: boolean
  resaltados: Record<string, TipoResaltado>
}> = ({ valor, resaltKey, label, tieneColision, resaltados }) => {
  const tipo = resaltados[resaltKey]
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 0.75,
        px: 0.75,
        py: 0.45,
        borderRadius: 1,
        border: `1.5px solid ${tipo ? COLOR_BORDE[tipo] : '#CBD5E1'}`,
        bgcolor: tipo ? COLOR_BG[tipo] : valor ? 'background.paper' : 'action.hover',
        transition: 'all 0.25s ease',
        transform: tipo ? 'scale(1.03)' : 'scale(1)',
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
          fontWeight: tipo ? 700 : 500,
          color: tipo ? COLOR_BORDE[tipo] : valor ? 'text.primary' : 'text.disabled',
          flex: 1,
          textAlign: 'center',
          fontSize: 13,
        }}
      >
        {valor ?? '—'}
      </Typography>
      {tieneColision && (
        <Typography
          variant="caption"
          title="Tiene registros encadenados por colisión"
          sx={{ fontSize: 10, color: 'warning.main', fontWeight: 700 }}
        >
          ⛓
        </Typography>
      )}
    </Box>
  )
}

interface ColisionItem {
  id: string
  resaltKey: string
  valor: string
  origenSlot: number
  nivel: number
  tipo: 'enlazada' | 'overflow'
}

export const HashBloquesGrid: React.FC<Props> = ({ estado, resaltados }) => {
  const { tabla, lista, overflow, overflowTamano, config } = estado
  const { tamano, tamanoBloque, cantidadBloques, metodoColision } = config

  // Contar colisiones globales para el banner informativo
  let totalColisiones = 0
  if (metodoColision === 'enlazada') {
    totalColisiones = lista.reduce((acc, l) => acc + Math.max(0, l.length - 1), 0)
  } else {
    totalColisiones = overflow.filter(Boolean).length
  }

  return (
    <Box>
      {/* Banner de estado de colisiones */}
      <Stack direction="row" spacing={1} sx={{ mb: 2, flexWrap: 'wrap', alignItems: 'center' }}>
        <Chip
          icon={metodoColision === 'enlazada' ? <DeviceHubIcon fontSize="small" /> : <LinkIcon fontSize="small" />}
          label={metodoColision === 'enlazada' ? 'Modo: Área de Excedentes Enlazada' : 'Modo: Área de Overflow Común'}
          size="small"
          color="primary"
          variant="outlined"
          sx={{ fontWeight: 600 }}
        />
        <Chip
          label={`Colisiones encadenadas: ${totalColisiones}`}
          size="small"
          color={totalColisiones > 0 ? 'warning' : 'default'}
          sx={{ fontWeight: 600 }}
        />
        {metodoColision === 'overflow' && (
          <Chip
            label={`Capacidad Overflow: ${totalColisiones} / ${overflowTamano} slots`}
            size="small"
            variant="outlined"
            color={totalColisiones >= overflowTamano ? 'error' : 'default'}
            sx={{ fontWeight: 500 }}
          />
        )}
      </Stack>

      {/* Grid de bloques con sus respectivos encadenamientos debajo */}
      <Box
        sx={{
          display: 'flex',
          gap: 2,
          flexWrap: 'wrap',
          alignItems: 'flex-start',
          mb: 2,
        }}
      >
        {Array.from({ length: cantidadBloques }).map((_, b) => {
          // Obtener los slots que pertenecen a este bloque
          const slotsEnBloque: number[] = []
          for (let i = 0; i < tamanoBloque; i++) {
            const globalIdx = b * tamanoBloque + i
            if (globalIdx < tamano) slotsEnBloque.push(globalIdx)
          }

          // Recolectar las colisiones que pertenecen a este bloque
          const colisiones: ColisionItem[] = []

          if (metodoColision === 'enlazada') {
            slotsEnBloque.forEach((globalIdx) => {
              const l = lista[globalIdx]
              if (l && l.length > 1) {
                for (let k = 1; k < l.length; k++) {
                  colisiones.push({
                    id: `enlazada-${globalIdx}-${k}`,
                    resaltKey: `enlazada-${globalIdx}-${k}`,
                    valor: l[k],
                    origenSlot: globalIdx + 1,
                    nivel: k,
                    tipo: 'enlazada',
                  })
                }
              }
            })
          } else {
            // Modo overflow: buscar qué registros de overflow tienen origen en este bloque
            for (let o = 0; o < overflowTamano; o++) {
              const val = overflow[o]
              const orig = estado.overflowIndices[o]
              if (val !== null && orig !== null && orig !== undefined && slotsEnBloque.includes(orig)) {
                colisiones.push({
                  id: `ovf-${o}`,
                  resaltKey: `ovf-${o}`,
                  valor: val,
                  origenSlot: orig + 1,
                  nivel: o + 1,
                  tipo: 'overflow',
                })
              }
            }
          }

          return (
            <Box
              key={b}
              sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                minWidth: 140,
                flex: '1 1 150px',
                maxWidth: 220,
              }}
            >
              {/* Tarjeta del Bloque Principal */}
              <Card elevation={2} sx={{ width: '100%', borderRadius: 2, overflow: 'hidden' }}>
                <Box sx={{ bgcolor: NAVY, px: 1.5, py: 0.75, textAlign: 'center' }}>
                  <Typography variant="caption" sx={{ color: '#fff', fontWeight: 700, fontSize: 11 }}>
                    Bloque {b + 1}
                  </Typography>
                </Box>
                <Box sx={{ p: 1, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                  {slotsEnBloque.map((globalIdx) => {
                    const valor = metodoColision === 'enlazada'
                      ? (lista[globalIdx]?.[0] ?? null)
                      : tabla[globalIdx]
                    
                    const tieneColision = metodoColision === 'enlazada'
                      ? (lista[globalIdx]?.length > 1)
                      : overflow.some((v, o) => v !== null && estado.overflowIndices[o] === globalIdx)

                    return (
                      <Celda
                        key={globalIdx}
                        valor={valor}
                        resaltKey={`main-${globalIdx}`}
                        label={globalIdx + 1}
                        tieneColision={tieneColision}
                        resaltados={resaltados}
                      />
                    )
                  })}
                </Box>
              </Card>

              {/* Nodos de colisión / encadenamiento DEBAJO del bloque perteneciente */}
              {colisiones.length > 0 && (
                <Box
                  sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    width: '100%',
                    mt: 0.5,
                  }}
                >
                  {/* Conector visual hacia abajo */}
                  <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', my: 0.25 }}>
                    <Box sx={{ width: 2, height: 12, bgcolor: '#94A3B8' }} />
                    <Typography sx={{ fontSize: 10, color: '#64748B', lineHeight: 1 }}>▼</Typography>
                  </Box>

                  <Typography
                    variant="caption"
                    sx={{
                      fontSize: 9.5,
                      fontWeight: 700,
                      color: metodoColision === 'enlazada' ? 'warning.dark' : 'error.dark',
                      mb: 0.75,
                      textTransform: 'uppercase',
                      letterSpacing: 0.5,
                    }}
                  >
                    {metodoColision === 'enlazada' ? 'Excedentes Enlazados' : 'Overflow Encadenado'}
                  </Typography>

                  {/* Nodos encadenados verticalmente */}
                  <Stack spacing={0.75} sx={{ width: '100%' }}>
                    {colisiones.map((col, idx) => {
                      const tipo = resaltados[col.resaltKey]
                      return (
                        <React.Fragment key={col.id}>
                          {idx > 0 && (
                            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                              <Box sx={{ width: 2, height: 8, bgcolor: '#CBD5E1' }} />
                              <Typography sx={{ fontSize: 9, color: '#94A3B8', lineHeight: 1 }}>▼</Typography>
                            </Box>
                          )}
                          <Box
                            sx={{
                              p: 0.75,
                              borderRadius: 1.5,
                              border: `1.5px solid ${tipo ? COLOR_BORDE[tipo] : '#CBD5E1'}`,
                              bgcolor: tipo ? COLOR_BG[tipo] : 'background.paper',
                              boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
                              transition: 'all 0.25s ease',
                              transform: tipo ? 'scale(1.04)' : 'scale(1)',
                            }}
                          >
                            <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                              <Typography
                                variant="caption"
                                sx={{
                                  fontSize: 9.5,
                                  fontWeight: 700,
                                  bgcolor: 'action.hover',
                                  px: 0.6,
                                  py: 0.2,
                                  borderRadius: 0.75,
                                  color: 'text.secondary',
                                  fontFamily: 'var(--font-mono)',
                                }}
                              >
                                ↳ Pos {col.origenSlot}
                              </Typography>
                              <Typography
                                variant="caption"
                                sx={{ fontSize: 9, color: 'text.disabled', fontFamily: 'var(--font-mono)' }}
                              >
                                {col.tipo === 'enlazada' ? `Nodo ${col.nivel}` : `Ovf ${col.nivel}`}
                              </Typography>
                            </Stack>
                            <Typography
                              variant="body2"
                              sx={{
                                mt: 0.25,
                                fontFamily: 'var(--font-mono)',
                                fontWeight: tipo ? 700 : 600,
                                textAlign: 'center',
                                fontSize: 13,
                                color: tipo ? COLOR_BORDE[tipo] : 'text.primary',
                              }}
                            >
                              {col.valor}
                            </Typography>
                          </Box>
                        </React.Fragment>
                      )
                    })}
                  </Stack>
                </Box>
              )}
            </Box>
          )
        })}
      </Box>
    </Box>
  )
}
