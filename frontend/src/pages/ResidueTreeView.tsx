import React, { useEffect, useMemo, useState } from 'react'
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
  TextField,
  Tooltip,
  Typography,
} from '@mui/material'
import AccountTreeOutlinedIcon from '@mui/icons-material/AccountTreeOutlined'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import SearchIcon from '@mui/icons-material/Search'
import DeleteIcon from '@mui/icons-material/Delete'
import { ConfigForm } from '../components/busqueda/ConfigForm'
import { InsertForm } from '../components/busqueda/InsertForm'
import { SimulationControls } from '../components/shared/SimulationControls'
import { rangoSegunLongitud } from '../algorithms/types'
import {
  construirArbolResiduo,
  generarPasosBusquedaResiduo,
  generarPasosInsercionResiduo,
  type ArbolResiduo,
  type NodoResiduo,
  type PasoArbolResiduo,
} from '../algorithms/arbolResiduo'
import type { ConfigEstructura, EtapaVista } from '../algorithms/types'

interface ResidueTreeViewProps { onVolver: () => void }

const NodoVisual: React.FC<{
  nodo: NodoResiduo
  arbol: ArbolResiduo
  rutaActiva: string[]
}> = ({ nodo, arbol, rutaActiva }) => {
  const hijos = Object.entries(nodo.hijos).sort(([a], [b]) => Number(a) - Number(b))
  const activo = rutaActiva.includes(nodo.id)

  return (
    <Stack sx={{ alignItems: 'center', minWidth: hijos.length ? 170 : 116 }}>
      <Box
        sx={{
          px: 1.5,
          py: 1,
          minWidth: 92,
          textAlign: 'center',
          border: '2px solid',
          borderColor: activo ? 'secondary.main' : nodo.valor !== undefined ? 'primary.main' : 'divider',
          bgcolor: activo ? 'rgba(0,194,168,0.12)' : 'background.paper',
          borderRadius: 1,
          boxShadow: activo ? '0 0 0 3px rgba(0,194,168,0.12)' : 'none',
          transition: 'border-color 300ms ease, background-color 300ms ease, box-shadow 300ms ease',
          animation: activo ? 'residueNodePulse 500ms ease-out' : 'none',
          '@keyframes residueNodePulse': {
            '0%': { transform: 'scale(0.96)' },
            '100%': { transform: 'scale(1)' },
          },
        }}
      >
        <Typography variant="caption" sx={{ display: 'block', color: 'text.secondary' }}>
          {nodo.id === arbol.raizId ? 'RAÍZ' : `residuo ${nodo.residuo}`}
        </Typography>
        <Typography variant="body2" sx={{ fontWeight: 700 }}>
          {nodo.valor !== undefined ? `● ${nodo.valor}` : nodo.prefijo || '∅'}
        </Typography>
      </Box>
      {hijos.length > 0 && (
        <>
          <Box sx={{ width: 1, height: 18, borderLeft: '1px solid', borderColor: 'divider' }} />
          <Stack
            direction="row"
            spacing={1.5}
            sx={{
              alignItems: 'flex-start',
              position: 'relative',
              '&::before': {
                content: '""',
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                borderTop: '2px solid',
                borderColor: 'divider',
                transition: 'border-color 300ms ease',
              },
            }}
          >
            {hijos.map(([residuo, hijoId]) => (
              <Stack
                key={hijoId}
                sx={{
                  alignItems: 'center',
                  position: 'relative',
                  pt: 1.25,
                  '&::before, &::after': {
                    content: '""',
                    position: 'absolute',
                    top: 0,
                    width: '50%',
                    borderTop: '2px solid',
                    borderColor: rutaActiva.includes(hijoId) ? 'secondary.main' : 'divider',
                    transition: 'border-color 300ms ease',
                  },
                  '&::before': { right: '50%' },
                  '&::after': { left: '50%' },
                  '&:first-of-type::before': { borderColor: 'transparent' },
                  '&:last-of-type::after': { borderColor: 'transparent' },
                }}
              >
                <Typography variant="caption" color="text.secondary">{residuo}</Typography>
                <Box sx={{ width: 1, height: 10, borderLeft: '2px solid', borderColor: rutaActiva.includes(hijoId) ? 'secondary.main' : 'divider', transition: 'border-color 300ms ease' }} />
                <NodoVisual nodo={arbol.nodos[hijoId]} arbol={arbol} rutaActiva={rutaActiva} />
              </Stack>
            ))}
          </Stack>
        </>
      )}
    </Stack>
  )
}

export const ResidueTreeView: React.FC<ResidueTreeViewProps> = ({ onVolver }) => {
  const [etapa, setEtapa] = useState<EtapaVista>('config')
  const [config, setConfig] = useState<ConfigEstructura | null>(null)
  const [valores, setValores] = useState<number[]>([])
  const [pasos, setPasos] = useState<PasoArbolResiduo[]>([])
  const [indicePaso, setIndicePaso] = useState(0)
  const [reproduciendo, setReproduciendo] = useState(false)
  const [velocidad, setVelocidad] = useState(1000)
  const [valorBusqueda, setValorBusqueda] = useState('')
  const [aviso, setAviso] = useState<{ mensaje: string; severidad: 'success' | 'warning' | 'error' } | null>(null)

  const arbol = useMemo(
    () => construirArbolResiduo(valores, config?.longitud ?? 2),
    [valores, config?.longitud],
  )
  const pasoActual = pasos[indicePaso]
  const slotsLibres = config ? Math.max(0, config.n - valores.length) : 0

  useEffect(() => {
    if (!reproduciendo || pasos.length < 2) return undefined
    const temporizador = window.setInterval(() => {
      setIndicePaso(actual => {
        if (actual >= pasos.length - 1) {
          setReproduciendo(false)
          return actual
        }
        return actual + 1
      })
    }, velocidad)
    return () => window.clearInterval(temporizador)
  }, [reproduciendo, pasos.length, velocidad])

  const mostrarPasos = (nuevosPasos: PasoArbolResiduo[]) => {
    setPasos(nuevosPasos)
    setIndicePaso(0)
    setReproduciendo(false)
  }

  const insertar = (valor: number) => {
    if (!config) return
    if (valores.includes(valor)) {
      setAviso({ mensaje: `La clave ${valor} ya existe en el árbol.`, severidad: 'warning' })
      return
    }
    mostrarPasos(generarPasosInsercionResiduo(arbol, valor, config.longitud))
    setValores(actuales => [...actuales, valor])
    setAviso({ mensaje: `Clave ${valor} insertada siguiendo sus residuos binarios.`, severidad: 'success' })
  }

  const llenarAleatorio = () => {
    if (!config) return
    const { min, max } = rangoSegunLongitud(config.longitud)
    const disponibles: number[] = []
    for (let intento = 0; disponibles.length < slotsLibres && intento < 5000; intento += 1) {
      const candidato = Math.floor(Math.random() * (max - min + 1)) + min
      if (!valores.includes(candidato) && !disponibles.includes(candidato)) disponibles.push(candidato)
    }
    setValores(actuales => [...actuales, ...disponibles])
    setAviso({ mensaje: `Se insertaron ${disponibles.length} claves aleatorias.`, severidad: 'success' })
  }

  const buscar = () => {
    if (!config || valorBusqueda.trim() === '') return
    const valor = Number(valorBusqueda)
    if (!Number.isInteger(valor) || valor < rangoSegunLongitud(config.longitud).min || valor > rangoSegunLongitud(config.longitud).max) {
      setAviso({ mensaje: 'La clave de búsqueda está fuera del rango configurado.', severidad: 'error' })
      return
    }
    mostrarPasos(generarPasosBusquedaResiduo(arbol, valor, config.longitud))
  }

  const eliminar = () => {
    const valor = Number(valorBusqueda)
    if (!valores.includes(valor)) {
      setAviso({ mensaje: `La clave ${valor} no está en el árbol.`, severidad: 'warning' })
      return
    }
    setValores(actuales => actuales.filter(clave => clave !== valor))
    setAviso({ mensaje: `Clave ${valor} eliminada.`, severidad: 'success' })
    setPasos([])
  }

  if (etapa === 'config') {
    return (
      <>
        <Box sx={{ borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', px: 2, py: 1 }}>
          <Stack direction="row" sx={{ alignItems: 'center', gap: 1 }}>
            <IconButton onClick={onVolver} size="small" color="primary"><ArrowBackIcon /></IconButton>
            <Typography variant="body2" color="text.secondary">Búsquedas Internas / Árbol por Residuos Múltiples</Typography>
          </Stack>
        </Box>
        <ConfigForm tipo="arbol_residuo" onConfirmar={(cfg) => { setConfig(cfg); setValores([]); setPasos([]); setEtapa('estructura') }} onAyuda={() => undefined} />
      </>
    )
  }

  return (
    <Container maxWidth="xl" sx={{ py: 3, pb: 16 }}>
      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <Stack direction="row" sx={{ alignItems: 'center', gap: 1 }}>
          <Tooltip title="Volver a técnicas internas"><IconButton onClick={onVolver} color="primary"><ArrowBackIcon /></IconButton></Tooltip>
          <Box>
            <Typography variant="h5" sx={{ fontFamily: 'var(--font-title)', color: 'primary.main' }}>Árbol por Residuos Múltiples</Typography>
            <Typography variant="body2" color="text.secondary">Radix binario: cada nivel consume 2 bits y abre cuatro ramas.</Typography>
          </Box>
        </Stack>
        <Typography variant="body2" color="text.secondary">{valores.length} / {config?.n ?? 0} claves</Typography>
      </Stack>

      <Stack direction={{ xs: 'column', lg: 'row' }} spacing={2}>
        <Card sx={{ flex: 1, minWidth: 0 }}>
          <CardContent>
            <Stack direction="row" sx={{ alignItems: 'center', gap: 1, mb: 1 }}>
              <AccountTreeOutlinedIcon color="secondary" />
              <Typography variant="h6">Estructura radix</Typography>
            </Stack>
            <Typography variant="caption" color="text.secondary">Cada etiqueta de rama es un residuo de 2 bits: 00, 01, 10 o 11.</Typography>
            <Box sx={{ mt: 3, overflowX: 'auto', minHeight: 260, display: 'flex', justifyContent: 'center', alignItems: 'flex-start' }}>
              <NodoVisual nodo={arbol.nodos[arbol.raizId]} arbol={arbol} rutaActiva={pasoActual?.ruta ?? []} />
            </Box>
          </CardContent>
        </Card>

        <Card sx={{ width: { xs: '100%', lg: 390 }, flexShrink: 0 }}>
          <CardContent>
            <Typography variant="h6" sx={{ mb: 2 }}>Operaciones</Typography>
            <InsertForm longitud={config?.longitud ?? 2} slotsLibres={slotsLibres} onInsertar={insertar} onLlenarAleatorio={llenarAleatorio} />
            <Divider sx={{ my: 2 }} />
            <Stack direction="row" spacing={1}>
              <TextField size="small" fullWidth label="Clave" type="number" value={valorBusqueda} onChange={(evento) => setValorBusqueda(evento.target.value)} />
              <Tooltip title="Buscar"><span><IconButton color="primary" onClick={buscar} disabled={!valorBusqueda}><SearchIcon /></IconButton></span></Tooltip>
              <Tooltip title="Eliminar"><span><IconButton color="error" onClick={eliminar} disabled={!valorBusqueda}><DeleteIcon /></IconButton></span></Tooltip>
            </Stack>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 2 }}>Tiempo O(k), espacio O(n), donde k es el número de grupos de 2 bits.</Typography>
          </CardContent>
        </Card>
      </Stack>

      {pasoActual && (
        <Card sx={{ mt: 2, border: '1px solid', borderColor: pasoActual.encontrado ? 'secondary.main' : 'warning.main' }}>
          <CardContent>
            <Typography variant="overline" color="text.secondary">Paso {indicePaso + 1} de {pasos.length}</Typography>
            <Typography>{pasoActual.mensaje}</Typography>
            <Typography variant="caption" color="text.secondary">Prefijo actual: {pasoActual.prefijo || 'raíz'} · Residuo: {pasoActual.residuo ?? 'inicio'}</Typography>
          </CardContent>
        </Card>
      )}

      <SimulationControls indice={indicePaso} maxPasos={Math.max(1, pasos.length)} reproduciendo={reproduciendo} velocidad={velocidad} onSetIndice={setIndicePaso} onSetReproduciendo={setReproduciendo} onSetVelocidad={setVelocidad} />
      <Snackbar open={Boolean(aviso)} autoHideDuration={3500} onClose={() => setAviso(null)}>
        <Alert severity={aviso?.severidad ?? 'info'} onClose={() => setAviso(null)}>{aviso?.mensaje}</Alert>
      </Snackbar>
    </Container>
  )
}
