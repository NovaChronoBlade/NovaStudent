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
import SaveIcon from '@mui/icons-material/Save'
import RestoreIcon from '@mui/icons-material/Restore'
import { ConfigForm } from '../components/busqueda/ConfigForm'
import { InsertForm } from '../components/busqueda/InsertForm'
import { ArrayVisualizer } from '../components/busqueda/ArrayVisualizer'
import { OperationsPanel } from '../components/busqueda/OperationsPanel'
import { HelpDialog } from '../components/busqueda/HelpDialog'
import { NotificationBanner } from '../components/shared/NotificationBanner'
import type { ConfigEstructura, EtapaVista, PasoSecuencial, PasoBinaria, TemaAlgoritmo } from '../algorithms/types'
import {
  insertarOrdenado,
  eliminarDelArreglo,
  editarEnArreglo,
  generarAleatorios,
} from '../algorithms/busqueda'
import { useSimulation } from '../components/shared/useSimulation'
import { SimulationControls } from '../components/shared/SimulationControls'
import { CodePanel } from '../components/shared/CodePanel'
import { PSEUDO_SECUENCIAL, PSEUDO_BINARIA } from '../algorithms/types'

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
  // Simulación de búsqueda (dentro del visualizador, gobernada desde OperationsPanel)
  const [pasosBusqueda, setPasosBusqueda] = useState<(PasoSecuencial | PasoBinaria)[]>([])
  const sim = useSimulation(Math.max(pasosBusqueda.length, 1), 1000)
  const pasoActual = pasosBusqueda[sim.indice] ?? undefined

  const closeSnack = () => setSnackbar(s => ({ ...s, open: false }))
  const showSnack = (msg: string, sev: AlertColor = 'error') =>
    setSnackbar({ open: true, msg, sev })

  const titulo = tipo === 'secuencial' ? 'Búsqueda Secuencial' : 'Búsqueda Binaria'
  const pseudocodigo = tipo === 'secuencial' ? PSEUDO_SECUENCIAL : PSEUDO_BINARIA

  // ---------------------------------------------------------------------------
  // Handlers
  // ---------------------------------------------------------------------------
  const handleConfig = (cfg: ConfigEstructura) => {
    setConfig(cfg)
    setSlots(Array(cfg.n).fill(null))
    setEtapa('estructura')
    setPasosBusqueda([])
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

  const handleInsertar = (valor: number) => {
    if (!config) return
    const valores = slots.filter((v): v is number => v !== null)
    // Duplicados
    if (valores.includes(valor)) {
      showSnack(`El valor ${valor} ya existe en el arreglo. Prueba con otro valor.`, 'warning')
      return
    }
    // Estructura llena
    if (valores.length >= config.n) {
      showSnack('La estructura está llena. Elimina un valor para continuar.', 'error')
      return
    }
    const newSlots = insertarOrdenado(slots, valor)
    setSlots(newSlots)
    checkAdvertencias(newSlots)
    setPasosBusqueda([])
    sim.reiniciar()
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
    setPasosBusqueda([])
    sim.reiniciar()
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


  const handleEditarArray = (viejo: number, nuevo: number) => {
    const newSlots = editarEnArreglo(slots, viejo, nuevo)
    setSlots(newSlots)
    checkAdvertencias(newSlots)
    setPasosBusqueda([])
    sim.reiniciar()
  }

  const handleEliminarArray = (valor: number) => {
    const newSlots = eliminarDelArreglo(slots, valor)
    setSlots(newSlots)
    checkAdvertencias(newSlots)
    setPasosBusqueda([])
    sim.reiniciar()
  }

  const handleLimpiarTodo = () => {
    if (!config) return
    setSlots(Array(config.n).fill(null))
    setWarnDuplicados(false)
    setWarnDesordenado(false)
    setPasosBusqueda([])
    sim.reiniciar()
    showSnack('Se ha limpiado toda la estructura.', 'success')
  }

  // Persistencia local simple
  const storageKey = `novastudent_${tipo}`
  const guardar = () => {
    if (!config) return
    localStorage.setItem(storageKey, JSON.stringify({ config, slots }))
    showSnack('Estado guardado.', 'success')
  }
  const recuperar = () => {
    const raw = localStorage.getItem(storageKey)
    if (!raw) { showSnack('No hay estado guardado para este módulo.', 'warning'); return }
    const { config: cfg, slots: sl } = JSON.parse(raw)
    setConfig(cfg)
    setSlots(sl)
    setEtapa('estructura')
    setPasosBusqueda([])
    sim.reiniciar()
    showSnack('Estado recuperado.', 'success')
  }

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
          <Tooltip title="Guardar estado">
            <IconButton size="small" onClick={guardar}><SaveIcon sx={{ fontSize: 20 }} /></IconButton>
          </Tooltip>
          <Tooltip title="Recuperar estado guardado">
            <IconButton size="small" onClick={recuperar}><RestoreIcon sx={{ fontSize: 20 }} /></IconButton>
          </Tooltip>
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
          <Typography variant="caption" sx={{ bgcolor: 'rgba(30,39,97,0.07)', px: 1.5, py: 0.5, borderRadius: 99, fontFamily: 'var(--font-mono)' }}>
            n = {config?.n}
          </Typography>
          <Typography variant="caption" sx={{ bgcolor: 'rgba(30,39,97,0.07)', px: 1.5, py: 0.5, borderRadius: 99, fontFamily: 'var(--font-mono)' }}>
            longitud = {config?.longitud} dígito(s)
          </Typography>
          <Typography variant="caption" sx={{ bgcolor: 'rgba(0,194,168,0.1)', color: 'secondary.main', px: 1.5, py: 0.5, borderRadius: 99, fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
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
                  pasoActual={pasosBusqueda.length > 0 ? pasoActual : undefined}
                />

                {/* Controles de la animación de búsqueda (si hay) */}
                {pasosBusqueda.length > 0 && (
                  <Box sx={{ mt: 2 }}>
                    <Box
                      sx={{
                        borderLeft: '4px solid',
                        borderColor: 'secondary.main',
                        bgcolor: 'rgba(0,194,168,0.05)',
                        px: 2, py: 1.5, borderRadius: '0 8px 8px 0', mb: 2, minHeight: 44,
                        display: 'flex', alignItems: 'center',
                      }}
                    >
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>
                        {pasoActual && 'mensaje' in pasoActual ? pasoActual.mensaje : ''}
                      </Typography>
                    </Box>
                    <SimulationControls
                      indice={sim.indice}
                      maxPasos={pasosBusqueda.length}
                      reproduciendo={sim.reproduciendo}
                      velocidad={sim.velocidad}
                      onSetIndice={sim.setIndice}
                      onSetReproduciendo={sim.setReproduciendo}
                      onSetVelocidad={sim.setVelocidad}
                    />
                    <Box sx={{ mt: 2 }}>
                      <CodePanel
                        titulo={titulo}
                        lineas={pseudocodigo}
                        lineaActiva={pasoActual && 'lineaPseudocodigo' in pasoActual ? pasoActual.lineaPseudocodigo : undefined}
                      />
                    </Box>
                  </Box>
                )}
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
                    onEditarArray={handleEditarArray}
                    onEliminarArray={handleEliminarArray}
                    onLimpiarTodo={handleLimpiarTodo}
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
                    { label: 'Mejor caso', valor: 'O(1)' },
                    { label: 'Caso promedio', valor: tipo === 'secuencial' ? 'O(n)' : 'O(log n)' },
                    { label: 'Peor caso', valor: tipo === 'secuencial' ? 'O(n)' : 'O(log n)' },
                    { label: 'Espacio auxiliar', valor: 'O(1)' },
                  ].map(({ label, valor }) => (
                    <Box key={label} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Typography variant="body2" color="text.secondary">{label}</Typography>
                      <Typography
                        variant="body1"
                        sx={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'secondary.main' }}
                      >
                        {valor}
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
