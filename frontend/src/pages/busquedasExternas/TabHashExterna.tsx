import React, { useState, useRef } from 'react'
import {
  Alert, Box, Card, CardContent, Container, IconButton,
  Stack, Tooltip, Typography, Snackbar
} from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import SaveIcon from '@mui/icons-material/Save'
import ClearIcon from '@mui/icons-material/Clear'
import { HashBloquesGrid } from '../../components/busquedaExterna/HashBloquesGrid'
import { InsertForm } from '../../components/busqueda/InsertForm'
import { OperationsExt, type AnimFrame } from '../../components/busquedaExterna/OperationsExt'
import { ConfigForm } from '../../components/busqueda/ConfigForm'
import {
  crearEstadoHashExt,
  insertarHashExt,
  buscarHashExt,
  eliminarHashExt,
  limpiarHashExt,
  validarClaveHashExt,
  contarElementosHashExt,
  DESCRIPCIONES_HASH,
  DESCRIPCIONES_COLISION,
  type EstadoHashExt,
  type ConfigHashExt,
  type MetodoHash,
  type MetodoColision,
  type Mensaje,
} from '../../algorithms/externalSearchLogic'

type TipoResaltado = 'buscando' | 'encontrado' | 'insertado' | 'eliminando' | 'comparando'

function sev(tipo: string) {
  if (tipo === 'danger') return 'error' as const
  if (tipo === 'warning') return 'warning' as const
  if (tipo === 'success') return 'success' as const
  return 'info' as const
}

interface Props {
  onVolver: () => void
}

export const TabHashExterna: React.FC<Props> = ({ onVolver }) => {
  const [etapa, setEtapa] = useState<'config' | 'operaciones'>('config')
  
  const [estado, setEstado] = useState<EstadoHashExt | null>(null)
  const [estadoVisual, setEstadoVisual] = useState<EstadoHashExt | null>(null)

  const [clave, setClave] = useState('')
  const [mensaje, setMensaje] = useState<Mensaje | null>(null)
  const [resaltados, setResaltados] = useState<Record<string, TipoResaltado>>({})
  const animRef = useRef<ReturnType<typeof setTimeout>[]>([])

  const closeSnack = () => setMensaje(null)
  const limpiarAnim = () => { animRef.current.forEach(clearTimeout); animRef.current = [] }

  const guardar = () => {
    if (!estado) return
    localStorage.setItem('ext_hash', JSON.stringify({
      estado
    }))
    setMensaje({ texto: 'Estructura guardada', tipo: 'success' })
  }

  const limpiar = () => {
    if (!estado) return
    limpiarAnim()
    setEstado(limpiarHashExt(estado))
    setEstadoVisual(null)
    setResaltados({})
    setFramesBusqueda([])
    setFramesEliminacion([])
    setClave('')
    setMensaje({ texto: 'Estructura y operaciones limpiadas correctamente', tipo: 'success' })
  }

  const insertar = (c?: string) => {
    const claveAUsar = c !== undefined ? c : clave
    if (!estado) return
    const err = validarClaveHashExt(claveAUsar.trim(), estado.config.tamanoClaveHash || 3)
    if (err) { setMensaje(err); return }

    const { nuevoEstado, mensaje: m, filaAnimada, ovfAnimado } = insertarHashExt(estado, claveAUsar.trim())
    setEstado(nuevoEstado)
    setEstadoVisual(null)
    setMensaje(m)
    if (m.tipo === 'success') {
      setClave('')
      limpiarAnim()
      const r: Record<string, TipoResaltado> = {}
      if (estado.config.metodoColision === 'enlazada') {
        const nivel = nuevoEstado.lista[filaAnimada]?.length - 1
        if (nivel > 0) {
          r[`enlazada-${filaAnimada}-${nivel}`] = 'insertado'
        } else if (filaAnimada >= 0) {
          r[`main-${filaAnimada}`] = 'insertado'
        }
      } else {
        if (ovfAnimado >= 0) r[`ovf-${ovfAnimado}`] = 'insertado'
        else if (filaAnimada >= 0) r[`main-${filaAnimada}`] = 'insertado'
      }
      setResaltados(r)
      animRef.current.push(setTimeout(() => setResaltados({}), 1200))
    }
  }

  const [framesBusqueda, setFramesBusqueda] = useState<AnimFrame[]>([])
  const [framesEliminacion, setFramesEliminacion] = useState<AnimFrame[]>([])

  const buscar = (c?: string) => {
    const claveAUsar = (c !== undefined ? c : clave).trim()
    if (!estado) return
    const err = validarClaveHashExt(claveAUsar, estado.config.tamanoClaveHash || 3)
    if (err) { setMensaje(err); return }

    const res = buscarHashExt(estado, claveAUsar)
    const frames: AnimFrame[] = []
    const fila = res.fila
    const bloqueNum = Math.floor(fila / (estado.config.tamanoBloque || 1)) + 1

    // Paso 1: Cálculo de hash y verificación en celda principal del bloque
    if (fila >= 0) {
      frames.push({
        resaltados: { [`main-${fila}`]: 'comparando' },
        mensaje: {
          texto: `Paso 1: Clave "${claveAUsar}" produce posición hash ${fila + 1} (Bloque ${bloqueNum}). Evaluando celda principal...`,
          tipo: 'info'
        },
        estadoSnapshot: estado,
      })
    }

    if (!res.encontrado) {
      // Si no fue encontrado, animar el recorrido de colisiones existentes si las hubo
      if (estado.config.metodoColision === 'enlazada') {
        const chain = estado.lista[fila] || []
        for (let lvl = 1; lvl < chain.length; lvl++) {
          frames.push({
            resaltados: { [`enlazada-${fila}-${lvl}`]: 'comparando' },
            mensaje: {
              texto: `Colisión en pos. ${fila + 1}. Siguiendo encadenamiento al nodo excedente ${lvl}...`,
              tipo: 'info'
            },
            estadoSnapshot: estado,
          })
        }
      } else {
        for (let o = 0; o < estado.overflowTamano; o++) {
          if (estado.overflowIndices[o] === fila && estado.overflow[o] !== null) {
            frames.push({
              resaltados: { [`ovf-${o}`]: 'comparando' },
              mensaje: {
                texto: `Colisión en pos. ${fila + 1}. Siguiendo encadenamiento a overflow pos. ${o + 1}...`,
                tipo: 'info'
              },
              estadoSnapshot: estado,
            })
          }
        }
      }
      frames.push({
        resaltados: {},
        mensaje: { texto: `✕ Clave "${claveAUsar}" no encontrada en el bloque ni en su cadena de colisión`, tipo: 'danger' },
        estadoSnapshot: estado,
      })
    } else {
      if (res.nivel > 0) {
        // Encontrado en nodo excedente enlazado
        for (let lvl = 1; lvl < res.nivel; lvl++) {
          frames.push({
            resaltados: { [`enlazada-${fila}-${lvl}`]: 'comparando' },
            mensaje: {
              texto: `Colisión en celda principal. Siguiendo encadenamiento al nodo excedente ${lvl}...`,
              tipo: 'info'
            },
            estadoSnapshot: estado,
          })
        }
        frames.push({
          resaltados: { [`enlazada-${fila}-${res.nivel}`]: 'encontrado' },
          mensaje: {
            texto: `✓ Clave "${claveAUsar}" encontrada en el nodo excedente ${res.nivel} encadenado a pos. ${fila + 1} (Bloque ${bloqueNum})`,
            tipo: 'success'
          },
          estadoSnapshot: estado,
        })
      } else if (res.ovfPos >= 0) {
        // Encontrado en overflow
        for (let o = 0; o < res.ovfPos; o++) {
          if (estado.overflowIndices[o] === fila && estado.overflow[o] !== null) {
            frames.push({
              resaltados: { [`ovf-${o}`]: 'comparando' },
              mensaje: {
                texto: `Colisión en celda principal. Inspeccionando overflow encadenado pos. ${o + 1}...`,
                tipo: 'info'
              },
              estadoSnapshot: estado,
            })
          }
        }
        frames.push({
          resaltados: { [`ovf-${res.ovfPos}`]: 'encontrado' },
          mensaje: {
            texto: `✓ Clave "${claveAUsar}" encontrada en overflow encadenado pos. ${res.ovfPos + 1} (pertenece a Bloque ${bloqueNum})`,
            tipo: 'success'
          },
          estadoSnapshot: estado,
        })
      } else {
        // Encontrado en celda principal
        frames.push({
          resaltados: { [`main-${fila}`]: 'encontrado' },
          mensaje: {
            texto: `✓ Clave "${claveAUsar}" encontrada en celda principal de posición ${fila + 1} (Bloque ${bloqueNum})`,
            tipo: 'success'
          },
          estadoSnapshot: estado,
        })
      }
    }

    setFramesBusqueda(frames)
  }

  const eliminar = (c?: string) => {
    const claveAUsar = (c !== undefined ? c : clave).trim()
    if (!estado) return
    const err = validarClaveHashExt(claveAUsar, estado.config.tamanoClaveHash || 3)
    if (err) { setMensaje(err); return }

    const res = buscarHashExt(estado, claveAUsar)
    const frames: AnimFrame[] = []
    const fila = res.fila
    const bloqueNum = Math.floor(fila / (estado.config.tamanoBloque || 1)) + 1
    const estadoConClave = estado

    // Paso 1: Búsqueda del elemento a eliminar
    if (fila >= 0) {
      frames.push({
        resaltados: { [`main-${fila}`]: 'comparando' },
        mensaje: {
          texto: `Paso 1: Calculando hash para "${claveAUsar}" → Posición ${fila + 1} (Bloque ${bloqueNum}). Comparando...`,
          tipo: 'info'
        },
        estadoSnapshot: estadoConClave,
      })
    }

    if (!res.encontrado) {
      frames.push({
        resaltados: {},
        mensaje: { texto: `✕ Clave "${claveAUsar}" no encontrada. No se puede eliminar.`, tipo: 'danger' },
        estadoSnapshot: estadoConClave,
      })
      setMensaje({ texto: `Clave "${claveAUsar}" no encontrada`, tipo: 'danger' })
    } else {
      const { nuevoEstado, mensaje: mElim } = eliminarHashExt(estado, claveAUsar)

      if (res.nivel > 0) {
        for (let lvl = 1; lvl < res.nivel; lvl++) {
          frames.push({
            resaltados: { [`enlazada-${fila}-${lvl}`]: 'comparando' },
            mensaje: { texto: `Siguiendo encadenamiento hacia nodo excedente ${lvl}...`, tipo: 'info' },
            estadoSnapshot: estadoConClave,
          })
        }
      } else if (res.ovfPos >= 0) {
        for (let o = 0; o < res.ovfPos; o++) {
          if (estado.overflowIndices[o] === fila && estado.overflow[o] !== null) {
            frames.push({
              resaltados: { [`ovf-${o}`]: 'comparando' },
              mensaje: { texto: `Siguiendo encadenamiento de overflow pos. ${o + 1}...`, tipo: 'info' },
              estadoSnapshot: estadoConClave,
            })
          }
        }
      }

      // Frame de marcado para eliminación (en rojo, clave todavía visible)
      const rTarget: Record<string, TipoResaltado> = {}
      if (res.nivel > 0) {
        rTarget[`enlazada-${fila}-${res.nivel}`] = 'eliminando'
      } else if (res.ovfPos >= 0) {
        rTarget[`ovf-${res.ovfPos}`] = 'eliminando'
      } else if (fila >= 0) {
        rTarget[`main-${fila}`] = 'eliminando'
      }

      frames.push({
        resaltados: rTarget,
        mensaje: {
          texto: `Clave "${claveAUsar}" localizada en ${res.nivel > 0 ? `nodo excedente ${res.nivel}` : res.ovfPos >= 0 ? `overflow pos. ${res.ovfPos + 1}` : `celda principal ${fila + 1}`}. Marcando para eliminar...`,
          tipo: 'warning'
        },
        estadoSnapshot: estadoConClave,
      })

      // Frame final: clave eliminada de la estructura
      frames.push({
        resaltados: {},
        mensaje: mElim,
        estadoSnapshot: nuevoEstado,
      })

      setEstado(nuevoEstado)
    }

    setFramesEliminacion(frames)
  }


  if (etapa === 'config') {
    return (
      <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
        <Box sx={{ borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', px: 2, py: 1, mb: 3 }}>
          <Stack sx={{ flexDirection: 'row', alignItems: 'center', gap: 1 }}>
            <IconButton onClick={onVolver} size="small" color="primary">
              <ArrowBackIcon />
            </IconButton>
            <Typography variant="body2" color="text.secondary">
              Módulo de Búsqueda / Búsqueda Hash Externa
            </Typography>
          </Stack>
        </Box>
        
        <ConfigForm
          tipo="hashing-externo"
          onConfirmar={(cfg) => {
            const hashCfg: ConfigHashExt = {
              tamano: cfg.n,
              tamanoBloque: 0,
              cantidadBloques: 0,
              tamanoClaveHash: cfg.longitud,
              metodoHash: cfg.funcionHash as MetodoHash || 'modulo',
              metodoColision: cfg.resolutor as MetodoColision || 'overflow',
              baseConversion: cfg.baseConversion || 7,
            }
            setEstado(crearEstadoHashExt(hashCfg))
            setResaltados({})
            setEtapa('operaciones')
            setMensaje({ texto: `Estructura hash creada (${cfg.n} posiciones)`, tipo: 'success' })
          }}
          onAyuda={() => {}}
        />

        <Snackbar open={!!mensaje} autoHideDuration={4000} onClose={closeSnack} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
          {mensaje ? <Alert severity={sev(mensaje.tipo)} onClose={closeSnack} variant="filled">{mensaje.texto}</Alert> : <div />}
        </Snackbar>
      </Box>
    )
  }

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <Box sx={{ borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', px: 2, py: 1, mb: 3 }}>
        <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
          <Stack direction="row" sx={{ alignItems: 'center' }} spacing={1}>
            <IconButton onClick={() => setEtapa('config')} size="small" color="primary">
              <ArrowBackIcon />
            </IconButton>
            <Typography variant="body2" color="text.secondary">
              Módulo de Búsqueda / Búsquedas Externas / Búsqueda Hash
            </Typography>
          </Stack>
          <Stack direction="row" spacing={1}>
            <Tooltip title="Limpiar todo"><IconButton color="error" onClick={limpiar} size="small"><ClearIcon /></IconButton></Tooltip>
            <Tooltip title="Guardar"><IconButton onClick={guardar} size="small" color="primary"><SaveIcon /></IconButton></Tooltip>
          </Stack>
        </Stack>
      </Box>

      <Container maxWidth="xl" sx={{ pb: 8 }}>
        <Stack sx={{ flexDirection: 'row', gap: 1, mb: 2, flexWrap: 'wrap' }}>
          <Typography variant="caption" sx={{ bgcolor: 'action.selected', color: 'text.primary', px: 1.5, py: 0.5, borderRadius: 99, fontFamily: 'var(--font-mono)' }}>
            N = {estado?.config.tamano}
          </Typography>
          <Typography variant="caption" sx={{ bgcolor: 'action.selected', color: 'text.primary', px: 1.5, py: 0.5, borderRadius: 99, fontFamily: 'var(--font-mono)' }}>
            {estado?.config.metodoHash && DESCRIPCIONES_HASH[estado.config.metodoHash]}
          </Typography>
          <Typography variant="caption" sx={{ bgcolor: 'action.selected', color: 'text.primary', px: 1.5, py: 0.5, borderRadius: 99, fontFamily: 'var(--font-mono)' }}>
            {estado?.config.metodoColision && `Colisión: ${DESCRIPCIONES_COLISION[estado.config.metodoColision]}`}
          </Typography>
          <Typography variant="caption" sx={{ bgcolor: 'rgba(0,194,168,0.15)', color: 'secondary.main', px: 1.5, py: 0.5, borderRadius: 99, fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
            {estado ? contarElementosHashExt(estado) : 0} / {estado?.config.tamano} registros
          </Typography>
        </Stack>

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 380px' }, gap: 3 }}>
          <Box>
            <Card sx={{ mb: 3 }}>
              <CardContent>
                <Typography variant="h6" color="primary.main" sx={{ mb: 2 }}>Búsqueda Hash Externa — Estructura Visual</Typography>
                {estado ? (
                  <HashBloquesGrid estado={estadoVisual || estado} resaltados={resaltados} />
                ) : (
                  <Typography>Estructura no inicializada</Typography>
                )}
              </CardContent>
            </Card>

            <Card sx={{ mb: 3 }}>
              <CardContent>
                <Typography variant="h6" color="primary.main" sx={{ mb: 2 }}>
                  Insertar Datos
                </Typography>
                <InsertForm
                  longitud={estado?.config.tamanoClaveHash || 3}
                  slotsLibres={estado ? estado.config.tamano - contarElementosHashExt(estado) : 0}
                  onInsertar={(val) => { setClave(String(val).padStart(estado?.config.tamanoClaveHash || 3, '0')); setTimeout(() => insertar(String(val)), 0) }}
                  onLlenarAleatorio={() => {
                    if (estado) {
                      const libres = estado.config.tamano - contarElementosHashExt(estado);
                      for (let i = 0; i < libres; i++) {
                        const r = Math.floor(Math.random() * Math.pow(10, estado.config.tamanoClaveHash)).toString().padStart(estado.config.tamanoClaveHash, '0');
                        insertar(r);
                      }
                    }
                  }}
                />
              </CardContent>
            </Card>

            <Card>
              <CardContent>
                <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>Operaciones</Typography>
                <OperationsExt
                  digitosClave={estado?.config.tamanoClaveHash || 3}
                  onBuscar={(c) => buscar(c)}
                  onEliminar={(c) => eliminar(c)}
                  onLimpiarTodo={limpiar}
                  framesBusqueda={framesBusqueda}
                  framesEliminacion={framesEliminacion}
                  onFrameChange={(frame) => {
                    if (frame) {
                      if (frame.estadoSnapshot) {
                        setEstadoVisual(frame.estadoSnapshot)
                      }
                      setResaltados(frame.resaltados as any)
                    } else {
                      setEstadoVisual(null)
                      setResaltados({})
                    }
                  }}
                  onLimpiarAnimacion={() => {
                    setEstadoVisual(null)
                    setResaltados({})
                  }}
                />
              </CardContent>
            </Card>
          </Box>

          <Box>
            <Card sx={{ position: 'sticky', top: 16 }}>
              <CardContent>
                <Typography variant="h6" color="primary.main" sx={{ mb: 2 }}>Información</Typography>
                <Typography variant="caption" color="text.secondary">
                  <strong>Direccionamiento Abierto (Lista Enlazada):</strong> Cada posición de la tabla principal apunta a una lista dinámica. Las colisiones se encadenan verticalmente debajo del bloque al que pertenecen.
                  <br/><br/>
                  <strong>Área de Desbordamiento (Overflow):</strong> Un porcentaje de la tabla (10%) se reserva para overflow común. Las claves con colisión quedan encadenadas directamente debajo de su bloque de origen.
                </Typography>
              </CardContent>
            </Card>
          </Box>
        </Box>
      </Container>
      
      <Snackbar
        open={!!mensaje}
        autoHideDuration={4000}
        onClose={(_, reason) => {
          if (reason === 'clickaway') return
          closeSnack()
        }}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        {mensaje ? <Alert severity={sev(mensaje.tipo)} onClose={closeSnack} variant="filled">{mensaje.texto}</Alert> : <div />}
      </Snackbar>
    </Box>
  )
}
