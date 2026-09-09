import React, { useMemo, useState } from 'react'
import {
  Alert,
  Box,
  Card,
  CardContent,
  Container,
  Divider,
  IconButton,
  Snackbar,
  Stack,
  Tooltip,
  Typography,
  type AlertColor,
} from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import SaveIcon from '@mui/icons-material/Save'
import RestoreIcon from '@mui/icons-material/Restore'
import { ConfigForm } from '../components/busqueda/ConfigForm'
import { InsertForm } from '../components/busqueda/InsertForm'
import { OperationsPanel } from '../components/busqueda/OperationsPanel'

import {
  generarAleatoriosBloques,
  insertarEnBloques,
  eliminarDeBloques,
  type BloqueDatos,
  type PasoExterna,
} from '../algorithms/externalSearch'
import { BloquesVisualizer } from '../components/busqueda/BloquesVisualizer'

type TipoExterno = 'secuencial-externa' | 'binaria-indexada' | 'hashing-externo' | 'aÁárboles-b'

interface Props {
  tipo: TipoExterno
  onVolver: () => void
}

const TITULOS: Record<TipoExterno, string> = {
  'secuencial-externa': 'Búsqueda Secuencial Externa',
  'binaria-indexada': 'Búsqueda Binaria / Indexada',
  'hashing-externo': 'Hashing Dinámico / Extensible',
  'aÁárboles-b': 'ÁÁárboles B y B+',
}

const COMPLEJIDAD: Record<TipoExterno, { mejor: string; promedio: string; peor: string; espacio: string; nota: string }> = {
  'secuencial-externa': {
    mejor: 'O(1) bloques',
    promedio: 'O(N/B) bloques',
    peor: 'O(N/B) bloques',
    espacio: 'O(1) bloque RAM',
    nota: 'Lee secuencialmente cada bloque desde el disco hasta encontrar la clave.',
  },
  'binaria-indexada': {
    mejor: 'O(1) bloques',
    promedio: 'O(log(N/B)) bloques',
    peor: 'O(log(N/B)) bloques',
    espacio: 'O(1) bloque RAM',
    nota: 'Requiere que los bloques estén ordenados. Salta a la mitad del espacio de bloques iterativamente.',
  },
  'hashing-externo': {
    mejor: 'O(1) bloque',
    promedio: 'O(1) a O(2) bloques',
    peor: 'O(k) bloques (colisiones)',
    espacio: 'O(1) bloque RAM',
    nota: 'Mapea claves a cubetas de disco. Altamente eficiente si la función hash distribuye bien.',
  },
  'aÁárboles-b': {
    mejor: 'O(1) bloque',
    promedio: 'O(log_B(N)) bloques',
    peor: 'O(log_B(N)) bloques',
    espacio: 'O(1) bloque RAM',
    nota: 'Minimiza la altura del áárbol maximizando las ramificaciones por bloque.',
  },
}

export const ExternalBlockSearchView: React.FC<Props> = ({ tipo, onVolver }) => {
  const [etapa, setEtapa] = useState<'config' | 'estructura' | 'operaciones'>('config')
  const [config, setConfig] = useState<{ n: number; b: number; longitud: number } | null>(null)
  const [bloques, setBloques] = useState<BloqueDatos[]>([])
  
  // Para visualización
  const [pasoViz, setPasoViz] = useState<PasoExterna | undefined>()

  const [snackbar, setSnackbar] = useState<{ open: boolean; msg: string; sev: AlertColor }>({ open: false, msg: '', sev: 'info' })
  const closeSnack = () => setSnackbar(s => ({ ...s, open: false }))
  const showSnack  = (msg: string, sev: AlertColor = 'error') => setSnackbar({ open: true, msg, sev })

  const titulo = TITULOS[tipo]
  const comp = COMPLEJIDAD[tipo]

  const totalRegistros = useMemo(() => bloques.reduce((s, b) => s + b.valores.length, 0), [bloques])
  const totalBloques   = bloques.length

  const handleConfig = (cfg: { n: number; b?: number; longitud: number }) => {
    setConfig({ n: cfg.n, b: cfg.b || 4, longitud: cfg.longitud })
    setBloques([])
    setPasoViz(undefined)
    setEtapa('estructura')
  }

  const handleLlenarAleatorio = () => {
    if (!config) return
    const actuales = totalRegistros
    const libres   = config.n - actuales
    if (libres <= 0) { showSnack('La estructura está llena.', 'warning'); return }
    const nuevos = generarAleatoriosBloques(libres, bloques)
    let b = [...bloques]
    for (const v of nuevos) b = insertarEnBloques(b, v, config.b)
    setBloques(b)
    setPasoViz(undefined)
    showSnack(`Se insertaron ${nuevos.length} valores aleatorios.`, 'success')
  }

  const handleLimpiarTodo = () => {
    setBloques([])
    setPasoViz(undefined)
    showSnack('Estructura limpiada.', 'success')
  }

  const storageKey = `novastudent_ext_${tipo}`
  const guardar = () => {
    if (!config) return
    localStorage.setItem(storageKey, JSON.stringify({ config, bloques }))
    showSnack('Estado guardado.', 'success')
  }
  const recuperar = () => {
    const raw = localStorage.getItem(storageKey)
    if (!raw) { showSnack('No hay estado guardado.', 'warning'); return }
    const parsed = JSON.parse(raw)
    setConfig(parsed.config)
    setBloques(parsed.bloques)
    setEtapa('estructura')
    setPasoViz(undefined)
    showSnack('Estado recuperado.', 'success')
  }

  if (etapa === 'config') {
    return (
      <Box sx={{ pb: 8 }}>
        <Box sx={{ borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', px: 2, py: 1 }}>
          <Stack sx={{ flexDirection: 'row', alignItems: 'center', gap: 1 }}>
            <IconButton onClick={onVolver} size="small" color="primary"><ArrowBackIcon /></IconButton>
            <Typography variant="body2" color="text.secondary">Módulo de Búsqueda / {titulo}</Typography>
          </Stack>
        </Box>
        <ConfigForm tipo={tipo} onConfirmar={handleConfig} onAyuda={() => {}} />
      </Box>
    )
  }

  return (
    <>
      <Box sx={{ borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', px: 3, py: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Stack sx={{ flexDirection: 'row', alignItems: 'center', gap: 1 }}>
          <IconButton
            onClick={() => { setEtapa('config'); setBloques([]); setPasoViz(undefined) }}
            size="small" color="primary"
          >
            <ArrowBackIcon />
          </IconButton>
          <Typography variant="body2" color="text.secondary">
            Módulo de Búsqueda / {titulo} / Interacción
          </Typography>
        </Stack>
        <Stack sx={{ flexDirection: 'row', gap: 1 }}>
          <Tooltip title="Guardar estado"><IconButton size="small" onClick={guardar}><SaveIcon sx={{ fontSize: 20 }} /></IconButton></Tooltip>
          <Tooltip title="Recuperar estado"><IconButton size="small" onClick={recuperar}><RestoreIcon sx={{ fontSize: 20 }} /></IconButton></Tooltip>
        </Stack>
      </Box>

      <Container maxWidth="xl" sx={{ py: 3, pb: 8 }}>
        <Stack sx={{ flexDirection: 'row', gap: 1, mb: 2, flexWrap: 'wrap' }}>
          <Typography variant="caption" sx={{ bgcolor: 'action.selected', color: 'text.primary', px: 1.5, py: 0.5, borderRadius: 99, fontFamily: 'var(--font-mono)' }}>
            N = {config?.n}
          </Typography>
          <Typography variant="caption" sx={{ bgcolor: 'action.selected', color: 'text.primary', px: 1.5, py: 0.5, borderRadius: 99, fontFamily: 'var(--font-mono)' }}>
            B = {config?.b} reg/bloque
          </Typography>
          <Typography variant="caption" sx={{ bgcolor: 'rgba(0,194,168,0.15)', color: 'secondary.main', px: 1.5, py: 0.5, borderRadius: 99, fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
            {totalRegistros} / {config?.n} registros · {totalBloques} bloques
          </Typography>
        </Stack>

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 380px' }, gap: 3 }}>
          <Box>
            <Card sx={{ mb: 3 }}>
              <CardContent>
                <Typography variant="h6" color="primary.main" sx={{ mb: 2 }}>{titulo} — Estructura Visual</Typography>
                <BloquesVisualizer bloques={bloques} tipo={tipo} pasoActual={pasoViz} />
              </CardContent>
            </Card>

            <InsertForm 
              onInsertar={(v) => {
                if (bloques.some(b => b.valores.includes(v))) {
                  showSnack(`El valor ${v} ya existe en la estructura.`)
                  return
                }
                setBloques(prev => insertarEnBloques(prev, v, config!.b))
                setPasoViz(undefined)
              }}
              onRandom={handleLlenarAleatorio}
              onClear={handleLimpiarTodo}
              disabled={totalRegistros >= (config?.n || 0)}
              config={config as typeof config & { tipo?: any }}
            />

            <Box sx={{ mt: 3 }}>
              <OperationsPanel 
                tipo={tipo}
                config={config as typeof config & { tipo?: any }}
                bloques={bloques}
                onEliminarExterna={(v) => {
                  setBloques(prev => eliminarDeBloques(prev, v, config!.b))
                }}
                onLimpiarTodo={handleLimpiarTodo}
                onPasoChange={(paso) => {
                  setPasoViz(paso as PasoExterna | undefined)
                }}
              />
            </Box>
          </Box>

          <Box>
            <Card sx={{ position: 'sticky', top: 16 }}>
              <CardContent>
                <Typography variant="h6" color="primary.main" sx={{ mb: 2 }}>Complejidad (I/O)</Typography>
                <Stack sx={{ gap: 1.5 }}>
                  {[
                    { label: 'Mejor caso',     valor: comp.mejor    },
                    { label: 'Caso promedio',   valor: comp.promedio },
                    { label: 'Peor caso',       valor: comp.peor     },
                    { label: 'Espacio aux.',    valor: comp.espacio  },
                  ].map(({ label, valor }) => (
                    <Box key={label} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Typography variant="body2" color="text.secondary">{label}</Typography>
                      <Typography variant="body1" sx={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'secondary.main' }}>
                        {valor}
                      </Typography>
                    </Box>
                  ))}
                </Stack>
                <Divider sx={{ my: 2 }} />
                <Typography variant="caption" color="text.secondary">{comp.nota}</Typography>
              </CardContent>
            </Card>
          </Box>
        </Box>
      </Container>

      <Snackbar open={snackbar.open} autoHideDuration={4000} onClose={closeSnack} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert severity={snackbar.sev} onClose={closeSnack} variant="filled">{snackbar.msg}</Alert>
      </Snackbar>
    </>
  )
}
