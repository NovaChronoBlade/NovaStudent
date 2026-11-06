import React, { useState, useRef } from 'react'
import {
  Alert, Box, Card, CardContent, Container, IconButton,
  Stack, Tooltip, Typography, Snackbar
} from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import SaveIcon from '@mui/icons-material/Save'
import ClearIcon from '@mui/icons-material/Clear'
import { MatrizCubetasGrid } from '../../components/busquedaExterna/MatrizCubetasGrid'
import { InsertForm } from '../../components/busqueda/InsertForm'
import { OperationsExt, type AnimFrame } from '../../components/busquedaExterna/OperationsExt'
import { ConfigForm } from '../../components/busqueda/ConfigForm'
import {
  crearEstadoDinamica,
  insertarDinamica,
  buscarDinamica,
  eliminarDinamica,
  limpiarDinamica,
  dinDO,
  type EstadoDinamica,
  type ModoDinamica,
  type Mensaje,
} from '../../algorithms/externalSearchLogic'

function sev(tipo: string) {
  if (tipo === 'danger') return 'error' as const
  if (tipo === 'warning') return 'warning' as const
  if (tipo === 'success') return 'success' as const
  return 'info' as const
}

/** Barra de progreso simple */
const BarraDO: React.FC<{
  label: string
  valor: number
  color: 'success' | 'warning' | 'error' | 'primary' | 'secondary'
}> = ({ label, valor, color }) => (
  <Box sx={{ width: '100%', mb: 1 }}>
        <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
          <Typography variant="caption">{label}</Typography>
          <Typography variant="caption" sx={{ fontWeight: 700 }}>{valor.toFixed(1)}%</Typography>
        </Stack>
        <Box sx={{ width: '100%', height: 6, bgcolor: 'action.hover', borderRadius: 3, mt: 0.5, overflow: 'hidden' }}>
          <Box sx={{ height: '100%', bgcolor: `${color}.main`, width: `${Math.min(valor, 100)}%`, transition: 'width 0.3s' }} />
        </Box>
      </Box>
    )

    interface Props {
      onVolver: () => void
    }

    export const TabDinamica: React.FC<Props> = ({ onVolver }) => {
      const [etapa, setEtapa] = useState<'config' | 'operaciones'>('config')

      const [estado, setEstado] = useState<EstadoDinamica | null>(null)
      const [estadoVisual, setEstadoVisual] = useState<EstadoDinamica | null>(null)

      const [clave, setClave] = useState('')
      const [mensaje, setMensaje] = useState<Mensaje | null>(null)
      const [colActiva, setColActiva] = useState<number>(-1)
      const [framesBusqueda, setFramesBusqueda] = useState<AnimFrame[]>([])
      const [framesEliminacion, setFramesEliminacion] = useState<AnimFrame[]>([])
      const animRef = useRef<ReturnType<typeof setTimeout>[]>([])

      const closeSnack = () => setMensaje(null)
      const limpiarAnim = () => { animRef.current.forEach(clearTimeout); animRef.current = [] }

  if (etapa === 'config') {
    return (
      <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
        <Box sx={{ borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', px: 2, py: 1, mb: 3 }}>
          <Stack sx={{ flexDirection: 'row', alignItems: 'center', gap: 1 }}>
            <IconButton onClick={onVolver} size="small" color="primary">
              <ArrowBackIcon />
            </IconButton>
            <Typography variant="body2" color="text.secondary">
              Módulo de Búsqueda / Búsqueda Dinámica Externa
            </Typography>
          </Stack>
        </Box>
        
        <ConfigForm
          tipo="dinamica"
          onConfirmar={(cfg) => {
            const c = cfg.n
            const r = cfg.b || 3
            const d = cfg.longitud
            const m = (cfg.modoDinamica as ModoDinamica) || 'total'
            if (c % 2 !== 0 || c < 2) { 
              setMensaje({ texto: 'Las cubetas deben ser un número par (ej. 2, 4, 6...)', tipo: 'warning' })
              return 
            }
            setEstado(crearEstadoDinamica({ cubetas: c, cubetasOrig: c, registros: r, digitosClave: d, modo: m }))
            setEstadoVisual(null)
            setColActiva(-1)
            setEtapa('operaciones')
            setMensaje({ texto: `Estructura dinámica inicializada con ${c} cubetas.`, tipo: 'success' })
          }}
          onAyuda={() => {}}
        />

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

      const guardar = () => {
        if (!estado) return
        localStorage.setItem('ext_dinamica', JSON.stringify({ estado }))
        setMensaje({ texto: 'Guardado localmente', tipo: 'success' })
      }

      const limpiar = () => {
        if (!estado) return
        limpiarAnim()
        setEstado(limpiarDinamica(estado))
        setEstadoVisual(null)
        setColActiva(-1)
        setFramesBusqueda([])
        setFramesEliminacion([])
        setClave('')
        setMensaje({ texto: 'Estructura y operaciones limpiadas correctamente', tipo: 'success' })
      }

      const insertar = (c?: string) => {
        const claveAUsar = c !== undefined ? c : clave;
        if (!estado) return
        limpiarAnim()
        // Las operaciones de búsqueda/eliminación anteriores dejan de ser válidas
        // una vez que cambia la estructura.
        setFramesBusqueda([])
        setFramesEliminacion([])
        const res = insertarDinamica(estado, claveAUsar.trim())

        // Errores / avisos sin cambio de estado: no hay nada que animar.
        if (res.col === -1 && !res.expandio) {
          setEstado(res.nuevoEstado)
          setEstadoVisual(null)
          setMensaje(res.mensaje)
          return
        }

        setClave('')

        if (res.expandio && res.estadoIntermedio) {
          // Paso 1: mostrar la inserción en la estructura AÚN sin expandir.
          setEstadoVisual(res.estadoIntermedio)
          setColActiva(res.col)
          setMensaje({
            texto: `H(${claveAUsar.trim()}) → Cubeta ${res.col}. Clave insertada. D.O. ≥ 75%: se expandirá...`,
            tipo: 'success',
          })
          // El estado lógico ya es el final (expandido); solo la vista va atrasada.
          setEstado(res.nuevoEstado)
          // Paso 2: tras una pausa, mostrar la expansión (estado final).
          animRef.current.push(setTimeout(() => {
            setEstadoVisual(null)
            setColActiva(-1)
            setMensaje(res.mensaje)
          }, 2000))
        } else {
          // Sin expansión: inserción directa.
          setEstado(res.nuevoEstado)
          setEstadoVisual(null)
          setColActiva(res.col)
          setMensaje(res.mensaje)
        }
      }

      const buscar = (c?: string) => {
        const claveAUsar = (c !== undefined ? c : clave).trim()
        if (!estado) return
        const res = buscarDinamica(estado, claveAUsar)
        
        const frames: AnimFrame[] = []
        frames.push({
          resaltados: { [`do-${res.col}`]: 'comparando' },
          mensaje: { texto: `Paso 1: Calculando dispersión dinámica para "${claveAUsar}" → Columna ${res.col + 1}`, tipo: 'info' },
          estadoSnapshot: estado,
        })
        if (res.encontrado) {
           frames.push({
             resaltados: { [`do-${res.col}`]: 'encontrado' },
             mensaje: { texto: `✓ Clave "${claveAUsar}" encontrada en columna ${res.col + 1}`, tipo: 'success' },
             estadoSnapshot: estado,
           })
        } else {
           frames.push({
             resaltados: {},
             mensaje: { texto: `✕ Clave "${claveAUsar}" no encontrada en la estructura dinámica`, tipo: 'danger' },
             estadoSnapshot: estado,
           })
        }
        setFramesBusqueda(frames)
        setColActiva(res.col)
      }

      const eliminar = (c?: string) => {
        const claveAUsar = (c !== undefined ? c : clave).trim()
        if (!estado) return
        const res = buscarDinamica(estado, claveAUsar)
        const frames: AnimFrame[] = []
        const estadoConClave = estado
        if (!res.encontrado) {
          frames.push({
            resaltados: {},
            mensaje: { texto: `✕ Clave "${claveAUsar}" no encontrada. No se puede eliminar.`, tipo: 'danger' },
            estadoSnapshot: estadoConClave,
          })
          setMensaje({ texto: `Clave "${claveAUsar}" no encontrada`, tipo: 'danger' })
          setFramesEliminacion(frames)
          return
        }

        const remRes = eliminarDinamica(estado, claveAUsar)

        // Paso 1: localizar la columna (clave aún presente).
        frames.push({
          resaltados: { [`do-${res.col}`]: 'comparando' },
          mensaje: { texto: `Paso 1: Localizando columna ${res.col + 1} para clave "${claveAUsar}"...`, tipo: 'info' },
          estadoSnapshot: estadoConClave,
        })
        // Paso 2: marcar para eliminar (clave aún presente, resaltada).
        frames.push({
          resaltados: { [`do-${res.col}`]: 'eliminando' },
          mensaje: { texto: `Clave "${claveAUsar}" localizada en columna ${res.col + 1}. Marcando para eliminar...`, tipo: 'warning' },
          estadoSnapshot: estadoConClave,
        })
        // Paso 3: la clave ya fue eliminada (estructura AÚN sin contraer).
        frames.push({
          resaltados: {},
          mensaje: { texto: `✓ Clave "${claveAUsar}" eliminada de la columna ${res.col + 1}`, tipo: 'success' },
          estadoSnapshot: remRes.estadoIntermedio ?? remRes.nuevoEstado,
        })
        // Paso 4 (solo si corresponde): contracción de la estructura.
        if (remRes.redujo) {
          frames.push({
            resaltados: {},
            mensaje: {
              texto: `D.O. < 112% → Contracción: ${remRes.prevCubetas} → ${remRes.nuevoEstado.config.cubetas} cubetas`,
              tipo: 'info',
            },
            estadoSnapshot: remRes.nuevoEstado,
          })
        }

        setEstado(remRes.nuevoEstado)
        setFramesEliminacion(frames)
      }

      // Datos D.O.
      const doData = estado ? dinDO(estado) : null
      const fillExp = doData ? Math.min(doData.porcExp * 100, 100) : 0
      const fillRed = doData ? Math.min((doData.porcRed * 100 / 300) * 100, 100) : 0
      const colorExp = doData && doData.porcExp >= 0.75 ? 'error' : doData && doData.porcExp >= 0.5 ? 'warning' : 'success'
      const colorRed = doData && doData.porcRed * 100 < 112 ? 'error' : doData && doData.porcRed * 100 < 150 ? 'warning' : 'success'

      return (
        <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
          <Box sx={{ borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', px: 2, py: 1, mb: 3 }}>
            <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
              <Stack direction="row" sx={{ alignItems: 'center' }} spacing={1}>
                <IconButton onClick={() => setEtapa('config')} size="small" color="primary">
                  <ArrowBackIcon />
                </IconButton>
                <Typography variant="body2" color="text.secondary">
                  Módulo de Búsqueda / Búsquedas Externas / Búsqueda Dinámica Extendida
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
                Modo: {estado?.config.modo?.toUpperCase() || 'N/A'}
              </Typography>
              <Typography variant="caption" sx={{ bgcolor: 'rgba(0,194,168,0.15)', color: 'secondary.main', px: 1.5, py: 0.5, borderRadius: 99, fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                {estado ? estado.matriz.flat().filter(Boolean).length : 0} registros
              </Typography>
            </Stack>

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 380px' }, gap: 3 }}>
          <Box>
            <Card sx={{ mb: 3 }}>
              <CardContent>
                <Typography variant="h6" color="primary.main" sx={{ mb: 2 }}>Búsqueda Dinámica — Estructura Visual</Typography>
                {estado ? (
                  <MatrizCubetasGrid estado={estadoVisual || estado} colActiva={colActiva} />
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
                  longitud={estado?.config.digitosClave || 3}
                  slotsLibres={estado ? estado.config.cubetas * estado.config.registros - estado.matriz.flat().filter(Boolean).length : 0}
                  onInsertar={(val) => { setClave(String(val).padStart(estado?.config.digitosClave || 3, '0')); setTimeout(() => insertar(String(val)), 0) }}
                  onLlenarAleatorio={() => {
                    if (estado) {
                      limpiarAnim()
                      const libres = estado.config.cubetas * estado.config.registros - estado.matriz.flat().filter(Boolean).length;
                      for (let i=0; i<Math.min(libres, 20); i++) {
                        const r = Math.floor(Math.random() * Math.pow(10, estado.config.digitosClave)).toString().padStart(estado.config.digitosClave, '0');
                        insertar(r);
                      }
                      // El llenado masivo no anima: mostrar siempre el estado final.
                      setEstadoVisual(null)
                      setColActiva(-1)
                    }
                  }}
                />
              </CardContent>
            </Card>

            <Card>
              <CardContent>
                <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>Operaciones</Typography>
                <OperationsExt
                  digitosClave={estado?.config.digitosClave || 3}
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
                      setColActiva(parseInt(Object.keys(frame.resaltados)[0]?.replace('do-', '') || '-1', 10))
                    } else {
                      setEstadoVisual(null)
                      setColActiva(-1)
                    }
                  }}
                  onLimpiarAnimacion={() => {
                    limpiarAnim()
                    setFramesBusqueda([])
                    setFramesEliminacion([])
                    setEstadoVisual(null)
                    setColActiva(-1)
                  }}
                />
              </CardContent>
            </Card>
          </Box>

          <Box>
            <Card sx={{ position: 'sticky', top: 16 }}>
              <CardContent>
                <Typography variant="h6" color="primary.main" sx={{ mb: 2 }}>D.O. (Densidad Ocupación)</Typography>
                {doData && (
                  <Box sx={{ mb: 2 }}>
                    <BarraDO label={`D.O. Global = ${(doData.porcExp * 100).toFixed(1)}% (Expande al 75%)`} valor={fillExp} color={colorExp} />
                    <BarraDO label={`D.O. Reducción = ${(doData.porcRed * 100).toFixed(1)}% (Reduce < 112%)`} valor={fillRed} color={colorRed} />
                  </Box>
                )}
                <Typography variant="caption" color="text.secondary">
                  <strong>Expansión:</strong> Si el D.O. general supera el 75%, la estructura se expande (las cubetas aumentan).
                  <br/><br/>
                  <strong>Reducción:</strong> Si se eliminan registros y el D.O. de reducción baja a menos de 112%, se reduce la estructura.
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
