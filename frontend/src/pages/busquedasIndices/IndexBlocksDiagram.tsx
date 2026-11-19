import React, { useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  Box,
  Card,
  Chip,
  Paper,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import type { UnNivelCalculo, MultinivelCalculo, RutaBusquedaRegistro } from './types'

interface IndexBlocksDiagramProps {
  calculo: UnNivelCalculo | MultinivelCalculo
  tipoVista: 'un-nivel' | 'multinivel'
  ruta?: RutaBusquedaRegistro | null
  onSeleccionarBloque?: (info: { columna: string; bloque: number }) => void
}

interface CeldaInfo {
  clave: number | string
  valor: string
  esAncla?: boolean
  esVacia?: boolean
  esOverflow?: boolean
  destinoBloque?: number
}

interface BloqueVisual {
  numero: number
  celdas: CeldaInfo[]
  totalUsados: number
  capacidad: number
}

interface ColumnaVisual {
  id: string
  titulo: string
  subtitulo: string
  totalBloques: number
  capacidadPorBloque: number
  totalRegistros: number
  bloques: BloqueVisual[]
  hayOmisionDespuesDe: Set<number>
  colorHeader: string
}

export const IndexBlocksDiagram: React.FC<IndexBlocksDiagramProps> = ({
  calculo,
  tipoVista,
  ruta,
}) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const [lineas, setLineas] = useState<
    { id: string; x1: number; y1: number; x2: number; y2: number; destacada: boolean }[]
  >([])

  const esUnNivel = tipoVista === 'un-nivel'
  const unNivel = calculo as UnNivelCalculo
  const multi = calculo as MultinivelCalculo

  // Construir columnas visuales memoizadas para evitar re-creación en cada render
  const columnas = useMemo<ColumnaVisual[]>(() => {
    const cols: ColumnaVisual[] = []

  const construirBloque = (
    numBloque: number,
    capacidad: number,
    totalRegs: number,
    etiqueta: string,
    calcularDestino?: (claveNum: number) => number
  ): BloqueVisual => {
    const inicio = (numBloque - 1) * capacidad + 1
    const usados = Math.max(0, Math.min(capacidad, totalRegs - inicio + 1))
    const finReal = usados > 0 ? inicio + usados - 1 : 0

    const celdas: CeldaInfo[] = []
    if (usados <= 0) {
      celdas.push({ clave: '-', valor: 'Sin registros', esVacia: true })
    } else {
      const agregarReal = (val: number) => {
        celdas.push({
          clave: val,
          valor: `${etiqueta} ${val}`,
          esAncla: true,
          destinoBloque: calcularDestino ? calcularDestino(val) : undefined,
        })
      }

      agregarReal(inicio)
      if (finReal > inicio) {
        if (finReal - inicio > 2) {
          celdas.push({ clave: '...', valor: '...', esVacia: true })
        }
        agregarReal(finReal)
      }

      const sobrantes = capacidad - usados
      if (sobrantes > 0) {
        celdas.push({
          clave: 'libre',
          valor: `${sobrantes} slot${sobrantes > 1 ? 's' : ''} libre${sobrantes > 1 ? 's' : ''}`,
          esOverflow: true,
          esVacia: true,
        })
      }
    }

    return {
      numero: numBloque,
      celdas,
      totalUsados: usados,
      capacidad,
    }
  }

  const obtenerBloquesSeleccionados = (totalBloques: number, bloqueClave?: number): number[] => {
    if (totalBloques <= 0) return []
    const seleccion = new Set<number>()
    seleccion.add(1)
    if (totalBloques >= 2) seleccion.add(2)
    if (bloqueClave && bloqueClave >= 1 && bloqueClave <= totalBloques) {
      seleccion.add(bloqueClave)
    }
    if (totalBloques >= 3) seleccion.add(totalBloques)
    return Array.from(seleccion).sort((a, b) => a - b)
  }

  if (esUnNivel) {
    // 1. Columna Índice
    const bloqueClaveIndice = ruta ? ruta.pasos[0]?.bloque : undefined
    const numsIndice = obtenerBloquesSeleccionados(unNivel.bi, bloqueClaveIndice)
    const omisionesIndice = new Set<number>()

    const bloquesIndice: BloqueVisual[] = []
    for (let i = 0; i < numsIndice.length; i++) {
      const bNum = numsIndice[i]
      bloquesIndice.push(
        construirBloque(
          bNum,
          unNivel.bfri,
          unNivel.ri,
          'Entrada',
          (clave) => (unNivel.tipo === 'primario' ? clave : Math.ceil(clave / unNivel.bfr))
        )
      )
      const sig = numsIndice[i + 1]
      if (sig && sig - bNum > 1) {
        omisionesIndice.add(bNum)
      }
    }

    cols.push({
      id: 'indice',
      titulo: `Est. Índice ${unNivel.tipo === 'primario' ? '(No Denso)' : '(Denso)'}`,
      subtitulo: `${unNivel.bi} bloques / ${unNivel.ri} entradas`,
      totalBloques: unNivel.bi,
      capacidadPorBloque: unNivel.bfri,
      totalRegistros: unNivel.ri,
      bloques: bloquesIndice,
      hayOmisionDespuesDe: omisionesIndice,
      colorHeader: '#1E2761',
    })

    // 2. Columna Datos
    const bloqueClaveDato = ruta ? ruta.bloqueDato : undefined
    const numsDatos = obtenerBloquesSeleccionados(unNivel.b, bloqueClaveDato)
    const omisionesDatos = new Set<number>()

    const bloquesDatos: BloqueVisual[] = []
    for (let i = 0; i < numsDatos.length; i++) {
      const bNum = numsDatos[i]
      bloquesDatos.push(construirBloque(bNum, unNivel.bfr, unNivel.r, 'Reg.'))
      const sig = numsDatos[i + 1]
      if (sig && sig - bNum > 1) {
        omisionesDatos.add(bNum)
      }
    }

    cols.push({
      id: 'datos',
      titulo: 'Archivo de Datos',
      subtitulo: `${unNivel.b} bloques / ${unNivel.r} registros`,
      totalBloques: unNivel.b,
      capacidadPorBloque: unNivel.bfr,
      totalRegistros: unNivel.r,
      bloques: bloquesDatos,
      hayOmisionDespuesDe: omisionesDatos,
      colorHeader: '#00C2A8',
    })
  } else {
    // Multinivel: De Raíz a Nivel 1 y Datos
    const nivelesVisuales = [...multi.niveles].reverse()

    nivelesVisuales.forEach((niv, idx) => {
      const numNivel = multi.t - idx
      const esRaiz = numNivel === multi.t
      const pasoRuta = ruta?.pasos.find((p) => p.nivel.includes(`Nivel ${numNivel}`))
      const bloqueClave = pasoRuta ? pasoRuta.bloque : undefined

      const nums = obtenerBloquesSeleccionados(niv.bloques, bloqueClave)
      const omisiones = new Set<number>()
      const bloques: BloqueVisual[] = []

      for (let i = 0; i < nums.length; i++) {
        const bNum = nums[i]
        bloques.push(
          construirBloque(
            bNum,
            multi.fo,
            niv.riEntradas,
            `Ptr`,
            (clave) => clave
          )
        )
        const sig = nums[i + 1]
        if (sig && sig - bNum > 1) {
          omisiones.add(bNum)
        }
      }

      cols.push({
        id: `nivel-${numNivel}`,
        titulo: esRaiz ? `Nivel ${numNivel} (Raíz)` : `Nivel ${numNivel}`,
        subtitulo: `${niv.bloques} blq. / fo = ${multi.fo}`,
        totalBloques: niv.bloques,
        capacidadPorBloque: multi.fo,
        totalRegistros: niv.riEntradas,
        bloques,
        hayOmisionDespuesDe: omisiones,
        colorHeader: esRaiz ? '#1E2761' : '#34495E',
      })
    })

    // Columna Datos para multinivel
    const bloqueClaveDato = ruta ? ruta.bloqueDato : undefined
    const numsDatos = obtenerBloquesSeleccionados(multi.b, bloqueClaveDato)
    const omisionesDatos = new Set<number>()

    const bloquesDatos: BloqueVisual[] = []
    for (let i = 0; i < numsDatos.length; i++) {
      const bNum = numsDatos[i]
      bloquesDatos.push(construirBloque(bNum, multi.bfr, multi.r, 'Reg.'))
      const sig = numsDatos[i + 1]
      if (sig && sig - bNum > 1) {
        omisionesDatos.add(bNum)
      }
    }

    cols.push({
      id: 'datos',
      titulo: 'Archivo de Datos',
      subtitulo: `${multi.b} bloques / ${multi.r} registros`,
      totalBloques: multi.b,
      capacidadPorBloque: multi.bfr,
      totalRegistros: multi.r,
      bloques: bloquesDatos,
      hayOmisionDespuesDe: omisionesDatos,
      colorHeader: '#00C2A8',
    })
  }

  return cols
}, [esUnNivel, unNivel, multi, ruta])

  // Recalcular líneas SVG conectando celdas a bloques destino
  useLayoutEffect(() => {
    const contenedor = containerRef.current
    if (!contenedor) return

    const calcular = () => {
      const rectContenedor = contenedor.getBoundingClientRect()
      const nuevasLineas: {
        id: string
        x1: number
        y1: number
        x2: number
        y2: number
        destacada: boolean
      }[] = []

      for (let colIdx = 0; colIdx < columnas.length - 1; colIdx++) {
        const colOrigen = columnas[colIdx]
        const colDestino = columnas[colIdx + 1]

        colOrigen.bloques.forEach((b) => {
          b.celdas.forEach((c) => {
            if (typeof c.clave === 'number' && c.destinoBloque) {
              const elOrigen = contenedor.querySelector(
                `[data-col="${colOrigen.id}"][data-block="${b.numero}"][data-key="${c.clave}"]`
              )
              const elDestino = contenedor.querySelector(
                `[data-col="${colDestino.id}"][data-block-header="${c.destinoBloque}"]`
              )

              if (elOrigen && elDestino) {
                const rOrig = elOrigen.getBoundingClientRect()
                const rDest = elDestino.getBoundingClientRect()

                const x1 = rOrig.right - rectContenedor.left + contenedor.scrollLeft
                const y1 = rOrig.top + rOrig.height / 2 - rectContenedor.top + contenedor.scrollTop
                const x2 = rDest.left - rectContenedor.left + contenedor.scrollLeft
                const y2 = rDest.top + rDest.height / 2 - rectContenedor.top + contenedor.scrollTop

                // Determinar si esta conexión pertenece a la ruta buscada
                let esRuta = false
                if (ruta) {
                  if (colDestino.id === 'datos' && c.destinoBloque === ruta.bloqueDato) {
                    esRuta = true
                  }
                }

                nuevasLineas.push({
                  id: `${colOrigen.id}-${b.numero}-${c.clave}->${colDestino.id}-${c.destinoBloque}`,
                  x1,
                  y1,
                  x2,
                  y2,
                  destacada: esRuta,
                })
              }
            }
          })
        })
      }

      setLineas((prev) => {
        if (
          prev.length === nuevasLineas.length &&
          prev.every(
            (p, idx) =>
              p.id === nuevasLineas[idx].id &&
              Math.abs(p.x1 - nuevasLineas[idx].x1) < 1 &&
              Math.abs(p.y1 - nuevasLineas[idx].y1) < 1 &&
              Math.abs(p.x2 - nuevasLineas[idx].x2) < 1 &&
              Math.abs(p.y2 - nuevasLineas[idx].y2) < 1 &&
              p.destacada === nuevasLineas[idx].destacada
          )
        ) {
          return prev
        }
        return nuevasLineas
      })
    }

    calcular()
    window.addEventListener('resize', calcular)
    return () => window.removeEventListener('resize', calcular)
  }, [columnas, ruta])

  return (
    <Card
      elevation={0}
      sx={{
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 3,
        overflow: 'hidden',
        bgcolor: 'background.paper',
        mb: 3,
      }}
    >
      {/* Barra superior de estado */}
      <Box
        sx={{
          p: 2,
          px: 3,
          bgcolor: 'action.hover',
          borderBottom: '1px solid',
          borderColor: 'divider',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 1.5,
        }}
      >
        <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'primary.main' }}>
          Jerarquía de Bloques y Accesos Conectados
        </Typography>

        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
          <Chip
            size="small"
            label="Flechas conectan punteros de índice a bloques"
            variant="outlined"
            sx={{ fontSize: '11px', color: 'text.secondary' }}
          />
          {ruta && (
            <Chip
              size="small"
              color="secondary"
              label={`Ruta activa: Registro #${ruta.registroBuscado}`}
              sx={{ fontWeight: 700, color: '#ffffff' }}
            />
          )}
        </Stack>
      </Box>

      {/* Contenedor desplazable con overlay SVG */}
      <Box
        ref={containerRef}
        sx={{
          position: 'relative',
          overflowX: 'auto',
          overflowY: 'hidden',
          p: 3,
          minHeight: 320,
          bgcolor: 'rgba(244, 247, 252, 0.4)',
        }}
      >
        {/* Capa SVG para dibujar curvas de Bézier entre celdas y bloques */}
        <svg
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
            zIndex: 1,
            minWidth: 900,
          }}
        >
          <defs>
            <marker
              id="indices-arrow"
              viewBox="0 -5 10 10"
              refX="8"
              refY="0"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              <path d="M0,-4L8,0L0,4" fill="#00C2A8" />
            </marker>
            <marker
              id="indices-arrow-gray"
              viewBox="0 -5 10 10"
              refX="8"
              refY="0"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              <path d="M0,-4L8,0L0,4" fill="#94A3B8" />
            </marker>
          </defs>

          {lineas.map((linea) => {
            const dx = Math.max(30, (linea.x2 - linea.x1) * 0.4)
            const d = `M ${linea.x1} ${linea.y1} C ${linea.x1 + dx} ${linea.y1}, ${
              linea.x2 - dx
            } ${linea.y2}, ${linea.x2} ${linea.y2}`

            return (
              <path
                key={linea.id}
                d={d}
                fill="none"
                stroke={linea.destacada ? '#00C2A8' : '#CBD5E1'}
                strokeWidth={linea.destacada ? 2.5 : 1.2}
                strokeDasharray={linea.destacada ? 'none' : '3 3'}
                markerEnd={linea.destacada ? 'url(#indices-arrow)' : 'url(#indices-arrow-gray)'}
                opacity={linea.destacada ? 1 : 0.65}
              />
            )
          })}
        </svg>

        {/* Columnas de bloques */}
        <Stack
          direction="row"
          spacing={6}
          sx={{
            alignItems: 'flex-start',
            position: 'relative',
            zIndex: 2,
            minWidth: 'max-content',
            py: 1,
          }}
        >
          {columnas.map((col, idxCol) => (
            <React.Fragment key={col.id}>
              <Box sx={{ width: 220, flexShrink: 0 }}>
                {/* Header de la columna */}
                <Box
                  sx={{
                    p: 1.2,
                    borderRadius: 2,
                    bgcolor: col.colorHeader,
                    color: '#ffffff',
                    textAlign: 'center',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
                    mb: 2,
                  }}
                >
                  <Typography variant="body2" sx={{ fontWeight: 800, fontSize: '13px' }}>
                    {col.titulo}
                  </Typography>
                  <Typography variant="caption" sx={{ opacity: 0.85, fontSize: '11px' }}>
                    {col.subtitulo}
                  </Typography>
                </Box>

                {/* Stack de bloques de la columna */}
                <Stack spacing={2}>
                  {col.bloques.map((bloque) => {
                    const esBloqueRuta =
                      (ruta && col.id === 'datos' && bloque.numero === ruta.bloqueDato) ||
                      (ruta && ruta.pasos.some((p) => p.bloque === bloque.numero))

                    return (
                      <React.Fragment key={bloque.numero}>
                        <Paper
                          elevation={0}
                          sx={{
                            border: '1.5px solid',
                            borderColor: esBloqueRuta ? 'secondary.main' : 'divider',
                            borderRadius: 2,
                            overflow: 'hidden',
                            bgcolor: 'background.paper',
                            boxShadow: esBloqueRuta
                              ? '0 0 0 2px rgba(0, 194, 168, 0.25), 0 4px 12px rgba(0,0,0,0.08)'
                              : '0 2px 6px rgba(0,0,0,0.04)',
                            transition: 'all 0.2s ease',
                          }}
                        >
                          {/* Encabezado del Bloque */}
                          <Box
                            data-col={col.id}
                            data-block-header={bloque.numero}
                            sx={{
                              px: 1.5,
                              py: 0.6,
                              bgcolor: esBloqueRuta ? 'secondary.main' : 'action.hover',
                              color: esBloqueRuta ? 'secondary.contrastText' : 'text.primary',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              borderBottom: '1px solid',
                              borderColor: 'divider',
                            }}
                          >
                            <Typography variant="caption" sx={{ fontWeight: 800, fontFamily: 'var(--font-mono)' }}>
                              Bloque B{bloque.numero}
                            </Typography>
                            <Typography variant="caption" sx={{ fontSize: '10px', opacity: 0.75 }}>
                              {bloque.totalUsados}/{bloque.capacidad} reg
                            </Typography>
                          </Box>

                          {/* Celdas del Bloque */}
                          <Box sx={{ p: 0.5 }}>
                            {bloque.celdas.map((celda, cIdx) => {
                              const esCeldaRuta =
                                ruta &&
                                ((col.id === 'datos' &&
                                  bloque.numero === ruta.bloqueDato &&
                                  celda.clave === ruta.registroBuscado) ||
                                  (typeof celda.clave === 'number' &&
                                    ruta.pasos.some((p) => p.bloque === bloque.numero)))

                              return (
                                <Box
                                  key={cIdx}
                                  data-col={col.id}
                                  data-block={bloque.numero}
                                  data-key={celda.clave}
                                  sx={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    px: 1,
                                    py: 0.5,
                                    my: 0.25,
                                    borderRadius: 1,
                                    bgcolor: esCeldaRuta
                                      ? 'rgba(0, 194, 168, 0.15)'
                                      : celda.esOverflow
                                      ? 'action.hover'
                                      : 'transparent',
                                    border: esCeldaRuta ? '1px solid #00C2A8' : 'none',
                                    color: esCeldaRuta
                                      ? 'secondary.dark'
                                      : celda.esVacia
                                      ? 'text.disabled'
                                      : 'text.primary',
                                    fontSize: '11.5px',
                                    fontFamily: 'var(--font-mono)',
                                  }}
                                >
                                  <span>{celda.valor}</span>
                                  {celda.destinoBloque && (
                                    <Tooltip title={`Apunta al Bloque B${celda.destinoBloque}`}>
                                      <Chip
                                        size="small"
                                        label={`→ B${celda.destinoBloque}`}
                                        sx={{
                                          height: 18,
                                          fontSize: '9.5px',
                                          fontWeight: 700,
                                          bgcolor: esCeldaRuta ? 'secondary.main' : 'action.selected',
                                          color: esCeldaRuta ? 'secondary.contrastText' : 'text.secondary',
                                        }}
                                      />
                                    </Tooltip>
                                  )}
                                </Box>
                              )
                            })}
                          </Box>
                        </Paper>

                        {/* Indicador de bloques omitidos */}
                        {col.hayOmisionDespuesDe.has(bloque.numero) && (
                          <Box
                            sx={{
                              textAlign: 'center',
                              py: 0.5,
                              color: 'text.secondary',
                              fontWeight: 700,
                              letterSpacing: 3,
                            }}
                          >
                            ⋮
                          </Box>
                        )}
                      </React.Fragment>
                    )
                  })}
                </Stack>
              </Box>

              {/* Separador de flecha entre columnas */}
              {idxCol < columnas.length - 1 && (
                <Box
                  sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    pt: 8,
                    color: 'text.disabled',
                  }}
                >
                  <ArrowForwardIcon sx={{ fontSize: 24, opacity: 0.4 }} />
                </Box>
              )}
            </React.Fragment>
          ))}
        </Stack>
      </Box>
    </Card>
  )
}
