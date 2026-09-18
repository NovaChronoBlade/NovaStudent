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
    setResaltados({})
    setMensaje({ texto: 'Estructura limpia', tipo: 'success' })
  }

  const insertar = (c?: string) => {
    const claveAUsar = c !== undefined ? c : clave;
    if (!estado) return
    const err = validarClaveHashExt(claveAUsar.trim(), estado.config.tamanoClaveHash || 3)
    if (err) { setMensaje(err); return }

    const { nuevoEstado, mensaje: m, filaAnimada, ovfAnimado } = insertarHashExt(estado, claveAUsar.trim())
    setEstado(nuevoEstado)
    setMensaje(m)
    if (m.tipo === 'success') {
      setClave('')
      limpiarAnim()
      const r: Record<string, TipoResaltado> = {}
      if (filaAnimada >= 0 && ovfAnimado < 0) r[`main-${filaAnimada}`] = 'insertado'
      if (ovfAnimado >= 0) r[`ovf-${ovfAnimado}`] = 'insertado'
      setResaltados(r)
      animRef.current.push(setTimeout(() => setResaltados({}), 1200))
    }
  }

  const [framesBusqueda, setFramesBusqueda] = useState<AnimFrame[]>([])
  const [framesEliminacion, setFramesEliminacion] = useState<AnimFrame[]>([])

  const buscar = (c?: string) => {
    const claveAUsar = c !== undefined ? c : clave;
    if (!estado) return
    const res = buscarHashExt(estado, claveAUsar.trim())
    
    const frames: AnimFrame[] = []
    const r: Record<string, TipoResaltado> = {}
    if (res.fila >= 0) r[`main-${res.fila}`] = 'comparando'
    if (res.ovfPos >= 0) r[`ovf-${res.ovfPos}`] = 'comparando'
    
    frames.push({
      resaltados: r,
      mensaje: { texto: `Calculando hash...`, tipo: 'info' }
    })
    
    if (res.encontrado) {
      frames.push({
        resaltados: res.ovfPos >= 0 ? { [`ovf-${res.ovfPos}`]: 'encontrado' } : { [`main-${res.fila}`]: 'encontrado' },
        mensaje: res.mensaje
      })
    } else {
      frames.push({ resaltados: {}, mensaje: res.mensaje })
    }
    
    setFramesBusqueda(frames)
  }

  const eliminar = (c?: string) => {
    const claveAUsar = c !== undefined ? c : clave;
    if (!estado) return
    const res = buscarHashExt(estado, claveAUsar.trim())
    const frames: AnimFrame[] = []
    
    if (!res.encontrado) {
      frames.push({ resaltados: {}, mensaje: res.mensaje })
    } else {
      const r: Record<string, TipoResaltado> = {}
      if (res.ovfPos >= 0) r[`ovf-${res.ovfPos}`] = 'eliminando'
      else if (res.fila >= 0) r[`main-${res.fila}`] = 'eliminando'
      
      frames.push({ resaltados: r, mensaje: { texto: `Eliminando clave`, tipo: 'warning' } })
      frames.push({ resaltados: {}, mensaje: { texto: `Clave eliminada correctamente`, tipo: 'success' } })
      
      const { nuevoEstado } = eliminarHashExt(estado, claveAUsar.trim())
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
                  <HashBloquesGrid estado={estado} resaltados={resaltados} />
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
                      setMensaje(frame.mensaje || null)
                      setResaltados(frame.resaltados as any)
                    } else {
                      setResaltados({})
                    }
                  }}
                  onLimpiarAnimacion={() => setResaltados({})}
                />
              </CardContent>
            </Card>
          </Box>

          <Box>
            <Card sx={{ position: 'sticky', top: 16 }}>
              <CardContent>
                <Typography variant="h6" color="primary.main" sx={{ mb: 2 }}>Información</Typography>
                <Typography variant="caption" color="text.secondary">
                  <strong>Direccionamiento Abierto (Lista Enlazada):</strong> Cada posición de la tabla principal apunta a una lista dinámica. No hay límite estricto de colisiones por celda.
                  <br/><br/>
                  <strong>Área de Desbordamiento (Overflow):</strong> Un porcentaje de la tabla (10%) se reserva. Si la celda destino está ocupada, se busca en el área de desbordamiento (hashing abierto).
                </Typography>
              </CardContent>
            </Card>
          </Box>
        </Box>
      </Container>
      
      <Snackbar open={!!mensaje} autoHideDuration={4000} onClose={closeSnack} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        {mensaje ? <Alert severity={sev(mensaje.tipo)} onClose={closeSnack} variant="filled">{mensaje.texto}</Alert> : <div />}
      </Snackbar>
    </Box>
  )
}
