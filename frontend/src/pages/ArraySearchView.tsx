/**
 * ArraySearchView — Vista completa para Búsqueda Secuencial y Binaria.
 * Maneja el flujo: Config → Inserción/Estructura → Operaciones.
 * El visualizador se mantiene visible en todas las etapas (no se oculta).
 */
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
import HelpOutlinedIcon from '@mui/icons-material/HelpOutlined'
import { ConfigForm } from '../components/busqueda/ConfigForm'
import { InsertForm } from '../components/busqueda/InsertForm'
import { ArrayVisualizer } from '../components/busqueda/ArrayVisualizer'
import { OperationsPanel } from '../components/busqueda/OperationsPanel'
import { HelpDialog } from '../components/busqueda/HelpDialog'
import { NotificationBanner } from '../components/shared/NotificationBanner'
import { GuardarCargarButtons } from '../components/shared/GuardarCargarButtons'
import type { ConfigEstructura, EtapaVista, PasoSecuencial, PasoBinaria, TemaAlgoritmo } from '../algorithms/types'
import type { ArchivoBusqueda } from '../algorithms/persistencia'
import {
  insertarOrdenado,
  eliminarDelArreglo,
  generarAleatorios,
} from '../algorithms/busqueda'

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------
interface ArraySearchViewProps {
  tipo: 'secuencial' | 'binaria'
  onVolver: () => void
}

// ---------------------------------------------------------------------------
// Componente
// ---------------------------------------------------------------------------
export const ArraySearchView: React.FC<ArraySearchViewProps> = ({ tipo, onVolver }) => {
  const [etapa, setEtapa] = useState<EtapaVista>('config')
  const [config, setConfig] = useState<ConfigEstructura | null>(null)
  const [slots, setSlots] = useState<(number | null)[]>([])
  const [helpOpen, setHelpOpen] = useState(false)
  const [snackbar, setSnackbar] = useState<{ open: boolean; msg: string; sev: AlertColor }>({
    open: false, msg: '', sev: 'info',
  })
  // Advertencias persistentes
  const [warnDesordenado, setWarnDesordenado] = useState(false)
  const [warnDuplicados, setWarnDuplicados] = useState(false)
  // Paso actual de simulación enviado desde OperationsPanel
  const [pasoActual, setPasoActual] = useState<PasoSecuencial | PasoBinaria | undefined>()

  const closeSnack = () => setSnackbar(s => ({ ...s, open: false }))
  const showSnack = (msg: string, sev: AlertColor = 'error') =>
    setSnackbar({ open: true, msg, sev })

  const titulo = tipo === 'secuencial' ? 'Búsqueda Secuencial' : 'Búsqueda Binaria'

  // ---------------------------------------------------------------------------
  // Handlers
  // ---------------------------------------------------------------------------
  const handleConfig = (cfg: ConfigEstructura) => {
    setConfig(cfg)
    setSlots(Array(cfg.n).fill(null))
    setEtapa('estructura')
    setPasoActual(undefined)
    setWarnDesordenado(false)
    setWarnDuplicados(false)
  }

  const checkAdvertencias = (newSlots: (number | null)[]) => {
    const valores = newSlots.filter((v): v is number => v !== null)
    // Duplicados
    setWarnDuplicados(new Set(valores).size !== valores.length)
    // Desordenado (solo binaria — aunque auto-sort, puede ocurrir tras editar)
    if (tipo === 'binaria') {
      setWarnDesordenado(valores.some((v, i) => i > 0 && v < valores[i - 1]))
    }
  }

  const handleInsertar = (clave: number) => {
    if (!config) return
    const valores = slots.filter((v): v is number => v !== null)
    // Duplicados
    if (valores.includes(clave)) {
      showSnack(`El clave ${clave} ya existe en el arreglo. Prueba con otro clave.`, 'warning')
      return
    }
    // Estructura llena
    if (valores.length >= config.n) {
      showSnack('La estructura está llena. Elimina un clave para continuar.', 'error')
      return
    }
    const newSlots = insertarOrdenado(slots, clave)
    setSlots(newSlots)
    checkAdvertencias(newSlots)
    setPasoActual(undefined)
  }

  const handleLlenarAleatorio = () => {
    if (!config) return
    const valores = slots.filter((v): v is number => v !== null)
    const libres = config.n - valores.length
    if (libres === 0) {
      showSnack('La estructura está llena.', 'warning')
      return
    }
    const nuevos = generarAleatorios(libres, config.longitud, slots)
    let newSlots = [...slots]
    for (const v of nuevos) {
      newSlots = insertarOrdenado(newSlots, v)
    }
    setSlots(newSlots)
    checkAdvertencias(newSlots)
    setPasoActual(undefined)
    showSnack(`Se insertaron ${nuevos.length} valores aleatorios.`, 'success')
  }

  const handleOrdenar = () => {
    const valores = slots.filter((v): v is number => v !== null).sort((a, b) => a - b)
    const newSlots: (number | null)[] = [...valores, ...Array(config!.n - valores.length).fill(null)]
    setSlots(newSlots)
    setWarnDesordenado(false)
    showSnack('Arreglo ordenado automáticamente.', 'success')
  }

  const handleEliminarDuplicados = () => {
    const valores = Array.from(new Set(slots.filter((v): v is number => v !== null)))
    valores.sort((a, b) => a - b)
    const newSlots: (number | null)[] = [...valores, ...Array(config!.n - valores.length).fill(null)]
    setSlots(newSlots)
    setWarnDuplicados(false)
    showSnack('Duplicados eliminados.', 'success')
  }


  const handleEliminarArray = (clave: number) => {
    const newSlots = eliminarDelArreglo(slots, clave)
    setSlots(newSlots)
    checkAdvertencias(newSlots)
  }

  const handleLimpiarTodo = () => {
    if (!config) return
    setSlots(Array(config.n).fill(null))
    setWarnDuplicados(false)
    setWarnDesordenado(false)
    setPasoActual(undefined)
    showSnack('Se ha limpiado toda la estructura.', 'success')
  }

  // Carga desde archivo .json (puede venir de secuencial, binaria o hashing).
  // Reconstruye la estructura reinsertando las claves de forma ordenada.
  const handleCargarArchivo = (archivo: ArchivoBusqueda) => {
    const claves = archivo.claves.map(c => Number(c)).filter(c => Number.isFinite(c))

    // Config: reutiliza la del archivo si la trae; si no, deriva una válida.
    const longitud = archivo.config?.longitud
      ?? (claves.length ? Math.max(1, Math.max(...claves).toString().length) : 2)
    const n = Math.max(archivo.config?.n ?? 0, claves.length, 1)
    const cfg: ConfigEstructura = { ...archivo.config, n, longitud }

    // Ordena e inserta respetando la capacidad n.
    let nuevosSlots: (number | null)[] = Array(n).fill(null)
    const unicas = Array.from(new Set(claves)).slice(0, n)
    for (const v of unicas) {
      nuevosSlots = insertarOrdenado(nuevosSlots, v)
    }

    setConfig(cfg)
    setSlots(nuevosSlots)
    setEtapa('estructura')
    setPasoActual(undefined)
    checkAdvertencias(nuevosSlots)
  }

  const mostrarMensaje = (msg: string, sev: 'success' | 'warning' | 'error') => showSnack(msg, sev)

  const valoresExistentes = useMemo(
    () => slots.filter((v): v is number => v !== null),
    [slots]
  )
  const slotsLibres = config ? config.n - valoresExistentes.length : 0

  // ---------------------------------------------------------------------------
  // Render: Etapa Config
  // ---------------------------------------------------------------------------
  if (etapa === 'config') {
    return (
      <>
        {/* Barra superior con botón Volver */}
        <Box sx={{ borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', px: 2, py: 1 }}>
          <Stack sx={{ flexDirection: 'row', alignItems: 'center', gap: 1 }}>
            <IconButton onClick={onVolver} size="small" color="primary">
              <ArrowBackIcon />
            </IconButton>
            <Typography variant="body2" color="text.secondary">
              Módulo de Búsqueda / {titulo}
            </Typography>
          </Stack>
        </Box>
        <ConfigForm tipo={tipo as TemaAlgoritmo} onConfirmar={handleConfig} onAyuda={() => setHelpOpen(true)} />
        <HelpDialog open={helpOpen} onClose={() => setHelpOpen(false)} tipoInicial={tipo} />
      </>
    )
  }

  // ---------------------------------------------------------------------------
  // Render: Etapa Estructura y Operaciones
  // ---------------------------------------------------------------------------
  return (
    <>
      {/* Barra superior */}
      <Box
        sx={{
          borderBottom: '1px solid',
          borderColor: 'divider',
          bgcolor: 'background.paper',
          px: 3,
          py: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Stack sx={{ flexDirection: 'row', alignItems: 'center', gap: 1 }}>
          <IconButton
            onClick={() => {
              setEtapa('config')
              setConfig(null)
              setSlots([])
            }}
            size="small"
            color="primary"
          >
            <ArrowBackIcon />
          </IconButton>
          <Typography variant="body2" color="text.secondary">
            Módulo de Búsqueda / {titulo} / Interacción
          </Typography>
        </Stack>

        <Stack sx={{ flexDirection: 'row', gap: 1, alignItems: 'center' }}>
          <Tooltip title="Ayuda contextual">
            <IconButton size="small" onClick={() => setHelpOpen(true)}>
              <HelpOutlinedIcon sx={{ fontSize: 20 }} />
            </IconButton>
          </Tooltip>
          <GuardarCargarButtons
            tipo={tipo}
            claves={valoresExistentes}
            config={config ?? undefined}
            guardarDeshabilitado={valoresExistentes.length === 0}
            onCargar={handleCargarArchivo}
            onMensaje={mostrarMensaje}
          />
        </Stack>
      </Box>

      <Container maxWidth="lg" sx={{ py: 3 }}>
        {/* Advertencias */}
        {warnDuplicados && (
          <NotificationBanner
            tipo="warning"
            mensaje="Se detectaron valores duplicados en el arreglo."
            accionLabel="Eliminar duplicados"
            onAccion={handleEliminarDuplicados}
          />
        )}
        {warnDesordenado && tipo === 'binaria' && (
          <NotificationBanner
            tipo="warning"
            mensaje="El arreglo no está ordenado. La búsqueda binaria podría fallar."
            accionLabel="Ordenar automáticamente"
            onAccion={handleOrdenar}
          />
        )}

        {/* Info: config */}
        <Stack sx={{ flexDirection: 'row', gap: 1, mb: 2, flexWrap: 'wrap' }}>
          <Typography variant="caption" sx={{ bgcolor: 'action.selected', color: 'text.primary', px: 1.5, py: 0.5, borderRadius: 99, fontFamily: 'var(--font-mono)' }}>
            n = {config?.n}
          </Typography>
          <Typography variant="caption" sx={{ bgcolor: 'action.selected', color: 'text.primary', px: 1.5, py: 0.5, borderRadius: 99, fontFamily: 'var(--font-mono)' }}>
            longitud = {config?.longitud} dígito(s)
          </Typography>
          <Typography variant="caption" sx={{ bgcolor: 'rgba(0,194,168,0.15)', color: 'secondary.main', px: 1.5, py: 0.5, borderRadius: 99, fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
            {valoresExistentes.length} / {config?.n} ocupados
          </Typography>
        </Stack>

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 380px' }, gap: 3 }}>
          {/* Columna principal: Visualizador */}
          <Box>
            {/* Visualizador del arreglo */}
            <Card sx={{ mb: 3 }}>
              <CardContent>
                <Typography variant="h6" color="primary.main" sx={{ mb: 2 }}>
                  {titulo} — Estructura Visual
                </Typography>
                <ArrayVisualizer
                  slots={slots}
                  tipo={tipo}
                  pasoActual={pasoActual}
                />
              </CardContent>
            </Card>

            {/* Inserción */}
            <Card sx={{ mb: 3 }}>
              <CardContent>
                <Typography variant="h6" color="primary.main" sx={{ mb: 2 }}>
                  Insertar Datos
                </Typography>
                <InsertForm
                  longitud={config?.longitud || 2}
                  slotsLibres={slotsLibres}
                  onInsertar={handleInsertar}
                  onLlenarAleatorio={handleLlenarAleatorio}
                />
              </CardContent>
            </Card>

            {/* Operaciones */}
            <Card>
              <CardContent>
                  <Typography variant="h6" color="primary.main" sx={{ mb: 2 }}>
                    Operaciones
                  </Typography>
                  <OperationsPanel
                    tipo={tipo}
                    config={config!}
                    slots={slots}
                    onEliminarArray={handleEliminarArray}
                    onLimpiarTodo={handleLimpiarTodo}
                    onPasoChange={(p) => setPasoActual(p as PasoSecuencial | PasoBinaria | undefined)}
                  />
                </CardContent>
              </Card>
          </Box>

          {/* Columna lateral: Complejidad */}
          <Box>
            <Card sx={{ position: 'sticky', top: 16 }}>
              <CardContent>
                <Typography variant="h6" color="primary.main" sx={{ mb: 2 }}>
                  Complejidad
                </Typography>
                <Stack sx={{ gap: 1.5 }}>
                  {[
                    { label: 'Mejor caso', clave: 'O(1)' },
                    { label: 'Caso promedio', clave: tipo === 'secuencial' ? 'O(n)' : 'O(log n)' },
                    { label: 'Peor caso', clave: tipo === 'secuencial' ? 'O(n)' : 'O(log n)' },
                    { label: 'Espacio auxiliar', clave: 'O(1)' },
                  ].map(({ label, clave }) => (
                    <Box key={label} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Typography variant="body2" color="text.secondary">{label}</Typography>
                      <Typography
                        variant="body1"
                        sx={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'secondary.main' }}
                      >
                        {clave}
                      </Typography>
                    </Box>
                  ))}
                </Stack>
                <Divider sx={{ my: 2 }} />
                <Typography variant="caption" color="text.secondary">
                  {tipo === 'secuencial'
                    ? 'No requiere datos ordenados. Útil para búsquedas únicas o arreglos pequeños.'
                    : `Requiere arreglo ordenado. Con ${config?.n || 30} elementos, necesita como máximo ${Math.ceil(Math.log2((config?.n || 30) + 1))} comparaciones.`}
                </Typography>
              </CardContent>
            </Card>
          </Box>
        </Box>
      </Container>

      <HelpDialog open={helpOpen} onClose={() => setHelpOpen(false)} tipoInicial={tipo} />

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={closeSnack}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity={snackbar.sev} onClose={closeSnack} variant="filled">
          {snackbar.msg}
        </Alert>
      </Snackbar>
    </>
  )
}
