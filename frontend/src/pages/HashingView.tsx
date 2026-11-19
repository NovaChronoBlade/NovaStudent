/**
 * HashingView — Vista completa para Hashing con encadenamiento.
 * Flujo: Config → Inserción/Tabla → Operaciones.
 * Incluye CollisionDialog animado cuando ocurre una colisión.
 */
import React, { useMemo, useState } from 'react'
import {
  Alert,
  Box,
  Card,
  CardContent,
  Container,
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
import { HashTableVisualizer } from '../components/busqueda/HashTableVisualizer'
import { CollisionDialog } from '../components/busqueda/CollisionDialog'
import { OperationsPanel } from '../components/busqueda/OperationsPanel'
import { HelpDialog } from '../components/busqueda/HelpDialog'
import { NotificationBanner } from '../components/shared/NotificationBanner'
import { GuardarCargarButtons } from '../components/shared/GuardarCargarButtons'
import type { ConfigEstructura, EtapaVista, PasoHash, PasoColision } from '../algorithms/types'
import type { ArchivoBusqueda } from '../algorithms/persistencia'
import {
  tablaVacia,
  insertarEnTabla,
  eliminarDeTabla,
  generarAleatoriosHash,
  generarPasosInsertHash,
  generarPasosColision,
  valorExisteEnTabla,
} from '../algorithms/hashing'

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------
interface HashingViewProps {
  onVolver: () => void
}

// ---------------------------------------------------------------------------
// Componente
// ---------------------------------------------------------------------------
export const HashingView: React.FC<HashingViewProps> = ({ onVolver }) => {
  const [etapa, setEtapa] = useState<EtapaVista>('config')
  const [config, setConfig] = useState<ConfigEstructura | null>(null)
  const [tabla, setTabla] = useState<number[][]>([])
  const [helpOpen, setHelpOpen] = useState(false)
  const [snackbar, setSnackbar] = useState<{ open: boolean; msg: string; sev: AlertColor }>({
    open: false, msg: '', sev: 'info',
  })
  // Colisión dialog
  const [colisionData, setColisionData] = useState<{
    open: boolean
    pasosColision: PasoColision[]
    valorInsertado: number
    indice: number
  }>({ open: false, pasosColision: [], valorInsertado: 0, indice: 0 })
  // Animación de inserción (para resaltar índice en HashTableVisualizer)
  const [pasoHash, setPasoHash] = useState<PasoHash | undefined>()

  const closeSnack = () => setSnackbar(s => ({ ...s, open: false }))
  const showSnack = (msg: string, sev: AlertColor = 'error') =>
    setSnackbar({ open: true, msg, sev })

  // ---------------------------------------------------------------------------
  // Handlers
  // ---------------------------------------------------------------------------
  const handleConfig = (cfg: ConfigEstructura) => {
    setConfig(cfg)
    setTabla(tablaVacia(cfg.n))
    setEtapa('estructura')
    setPasoHash(undefined)
  }

  const handleInsertar = (clave: number) => {
    if (!config) return
    // Verificar duplicado
    if (valorExisteEnTabla(tabla, clave)) {
      showSnack(`El clave ${clave} ya existe en la tabla hash.`, 'warning')
      return
    }
    const fHash = config.funcionHash || 'mod'
    const resol = config.resolutor || 'anidados'
    const len = config.longitud || 2

    // Verificar si la tabla está llena en Direccionamiento Abierto
    const totalValores = tabla.reduce((acc, c) => acc + c.length, 0)
    if (resol !== 'anidados' && totalValores >= config.n) {
      showSnack(`La tabla está completamente llena (${config.n}/${config.n} slots ocupados). En Direccionamiento Abierto no se pueden insertar más elementos.`, 'error')
      return
    }

    // Generar pasos hash
    const pasos = generarPasosInsertHash(tabla, clave, fHash, resol, len)
    const ultimo = pasos[pasos.length - 1]
    setPasoHash(ultimo)

    if (ultimo.colision) {
      // Hay colisión → abrir dialog animado
      const pasosCol = generarPasosColision(tabla, clave, fHash, resol, len)
      setColisionData({
        open: true,
        pasosColision: pasosCol,
        valorInsertado: clave,
        indice: ultimo.indiceCalculado,
      })
    }
    // Insertar en tabla
    const nuevaTabla = insertarEnTabla(tabla, clave, fHash, resol, len)
    setTabla(nuevaTabla)
    // Limpiar resalte después de 1.5s
    setTimeout(() => setPasoHash(undefined), 1500)
  }

  const handleLlenarAleatorio = () => {
    if (!config) return
    const totalActual = tabla.reduce((acc, c) => acc + c.length, 0)
    const libres = config.n - totalActual
    if (libres <= 0) {
      showSnack('La tabla ya está completamente llena.', 'warning')
      return
    }
    const fHash = config.funcionHash || 'mod'
    const resol = config.resolutor || 'anidados'
    const len = config.longitud || 2

    const nuevos = generarAleatoriosHash(Math.min(libres, config.n), config.longitud, tabla)
    let t = tabla
    for (const v of nuevos) {
      t = insertarEnTabla(t, v, fHash, resol, len)
    }
    setTabla(t)
    showSnack(`Se insertaron ${nuevos.length} valores aleatorios.`, 'success')
  }

  const handleEliminarHash = (clave: number) => {
    if (!config) return
    const fHash = config.funcionHash || 'mod'
    const resol = config.resolutor || 'anidados'
    const len = config.longitud || 2
    const nuevaTabla = eliminarDeTabla(tabla, clave, fHash, resol, len)
    setTabla(nuevaTabla)
  }

  const handleLimpiarTodo = () => {
    if (!config) return
    setTabla(Array.from({ length: config.n }, () => []))
    showSnack('Se ha limpiado toda la estructura.', 'success')
  }

  const handleCloseColision = () => {
    setColisionData(d => ({ ...d, open: false }))
  }

  // Claves actuales (aplanadas desde la tabla) para guardar en archivo .json
  const clavesActuales = useMemo(() => tabla.flat(), [tabla])

  // Carga desde archivo .json (puede venir de hashing, secuencial o binaria).
  // Reconstruye la tabla hash reinsertando las claves con la función/resolución
  // de colisiones: la guardada si viene de hashing, o la actual en caso contrario.
  const handleCargarArchivo = (archivo: ArchivoBusqueda) => {
    const claves = archivo.claves.map(c => Number(c)).filter(c => Number.isFinite(c))

    const longitud = archivo.config?.longitud
      ?? (claves.length ? Math.max(1, Math.max(...claves).toString().length) : 2)
    const n = Math.max(archivo.config?.n ?? 0, claves.length, 1)
    // La función hash y el resolutor solo son fiables si el origen es hashing.
    const funcionHash = (archivo.tipoOrigen === 'hashing' ? archivo.config?.funcionHash : config?.funcionHash) || 'mod'
    const resolutor = (archivo.tipoOrigen === 'hashing' ? archivo.config?.resolutor : config?.resolutor) || 'anidados'
    const cfg: ConfigEstructura = { n, longitud, funcionHash, resolutor }

    let t = tablaVacia(n)
    const unicas = Array.from(new Set(claves))
    for (const v of unicas) {
      if (resolutor !== 'anidados' && t.reduce((a, c) => a + c.length, 0) >= n) break
      if (!valorExisteEnTabla(t, v)) {
        t = insertarEnTabla(t, v, funcionHash, resolutor, longitud)
      }
    }

    setConfig(cfg)
    setTabla(t)
    setEtapa('estructura')
    setPasoHash(undefined)
  }

  const mostrarMensaje = (msg: string, sev: 'success' | 'warning' | 'error') => showSnack(msg, sev)

  // Stats
  const totalValores = useMemo(() => tabla.reduce((acc, c) => acc + c.length, 0), [tabla])
  const slotsLibres = config ? Math.max(0, config.n - totalValores) : 0
  const factorCarga = config && config.n > 0 ? (totalValores / config.n).toFixed(2) : '0.00'
  const hayColisionesActuales = tabla.some(c => c.length > 1)

  // Textos y nombres dinámicos según la configuración
  const fHashActiva = config?.funcionHash || 'mod'
  const resolActivo = config?.resolutor || 'anidados'

  const nombreFuncionHash: Record<string, string> = {
    mod: 'Hash Mod (Módulo)',
    cuadrado: 'Centro al Cuadrado (Mid-Square)',
    plegamiento: 'Plegamiento (Folding)',
    truncamiento: 'Truncamiento (Truncation)',
  }

  const nombreResolutor: Record<string, string> = {
    anidados: 'Arreglos Anidados (Encadenamiento)',
    lineal: 'Prueba Lineal (Linear Probing)',
    cuadratica: 'Prueba Cuadrática (Quadratic Probing)',
    doble: 'Doble Función Hash (Double Hashing)',
  }

  // ---------------------------------------------------------------------------
  // Render: Config
  // ---------------------------------------------------------------------------
  if (etapa === 'config') {
    return (
      <>
        <Box sx={{ borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', px: 2, py: 1 }}>
          <Stack sx={{ flexDirection: 'row', alignItems: 'center', gap: 1 }}>
            <IconButton onClick={onVolver} size="small" color="primary"><ArrowBackIcon /></IconButton>
            <Typography variant="body2" color="text.secondary">
              Búsquedas Internas / Transformación de Claves (Hashing)
            </Typography>
          </Stack>
        </Box>
        <ConfigForm tipo="hashing" onConfirmar={handleConfig} onAyuda={() => setHelpOpen(true)} />
        <HelpDialog open={helpOpen} onClose={() => setHelpOpen(false)} tipoInicial="hashing" />
      </>
    )
  }

  // ---------------------------------------------------------------------------
  // Render: Estructura / Operaciones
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
              setTabla([])
            }}
            size="small"
            color="primary"
          >
            <ArrowBackIcon />
          </IconButton>
          <Typography variant="body2" color="text.secondary">
            Búsquedas Internas / Transformación de Claves / Simulación
          </Typography>
        </Stack>
        <Stack sx={{ flexDirection: 'row', gap: 1 }}>
          <Tooltip title="Ayuda">
            <IconButton size="small" onClick={() => setHelpOpen(true)}><HelpOutlinedIcon sx={{ fontSize: 20 }} /></IconButton>
          </Tooltip>
          <GuardarCargarButtons
            tipo="hashing"
            claves={clavesActuales}
            config={config ?? undefined}
            guardarDeshabilitado={clavesActuales.length === 0}
            onCargar={handleCargarArchivo}
            onMensaje={mostrarMensaje}
          />
        </Stack>
      </Box>

      <Container maxWidth="lg" sx={{ py: 3 }}>
        {/* Advertencia de colisiones existentes */}
        {hayColisionesActuales && (
          <NotificationBanner
            tipo="info"
            mensaje={`Colisiones presentes en la tabla. Estrategia activa: ${nombreResolutor[resolActivo]}. Factor de carga: ${factorCarga}.`}
          />
        )}

        {/* Métricas rápidas */}
        <Stack sx={{ flexDirection: 'row', gap: 1, mb: 2, flexWrap: 'wrap' }}>
          <Typography variant="caption" sx={{ bgcolor: 'action.selected', color: 'text.primary', px: 1.5, py: 0.5, borderRadius: 99, fontFamily: 'var(--font-mono)' }}>
            tamaño = {config?.n}
          </Typography>
          <Typography variant="caption" sx={{ bgcolor: 'action.selected', color: 'text.primary', px: 1.5, py: 0.5, borderRadius: 99, fontFamily: 'var(--font-mono)' }}>
            longitud = {config?.longitud}d
          </Typography>
          <Typography variant="caption" sx={{ bgcolor: 'rgba(0,194,168,0.15)', color: 'secondary.main', px: 1.5, py: 0.5, borderRadius: 99, fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
            λ = {factorCarga} ({totalValores} valores)
          </Typography>
          <Typography variant="caption" sx={{ bgcolor: 'primary.main', color: 'primary.contrastText', px: 1.5, py: 0.5, borderRadius: 99, fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
            Hash: {nombreFuncionHash[fHashActiva]}
          </Typography>
          <Typography variant="caption" sx={{ bgcolor: 'secondary.main', color: 'secondary.contrastText', px: 1.5, py: 0.5, borderRadius: 99, fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
            Colisión: {nombreResolutor[resolActivo]}
          </Typography>
        </Stack>

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 360px' }, gap: 3 }}>
          {/* Columna principal */}
          <Box>
            {/* Tabla hash visual */}
            <Card sx={{ mb: 3 }}>
              <CardContent>
                <Typography variant="h6" color="primary.main" sx={{ mb: 2 }}>
                  Tabla Hash — {nombreResolutor[resolActivo]}
                </Typography>
                <HashTableVisualizer tabla={tabla} pasoActual={pasoHash} />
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
                    tipo="hashing"
                    config={config!}
                    tabla={tabla}
                    onEliminarHash={handleEliminarHash}
                    onLimpiarTodo={handleLimpiarTodo}
                    onPasoChange={(p) => setPasoHash(p as PasoHash | undefined)}
                  />
                </CardContent>
              </Card>
          </Box>
        </Box>
      </Container>

      {/* Collision dialog animado */}
      <CollisionDialog
        open={colisionData.open}
        onClose={handleCloseColision}
        pasosColision={colisionData.pasosColision}
        valorInsertado={colisionData.valorInsertado}
        indice={colisionData.indice}
        resolutor={config?.resolutor}
      />

      <HelpDialog open={helpOpen} onClose={() => setHelpOpen(false)} tipoInicial="hashing" />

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
