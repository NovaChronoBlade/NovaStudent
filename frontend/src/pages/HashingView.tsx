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
import { HashTableVisualizer } from '../components/busqueda/HashTableVisualizer'
import { CollisionDialog } from '../components/busqueda/CollisionDialog'
import { OperationsPanel } from '../components/busqueda/OperationsPanel'
import { HelpDialog } from '../components/busqueda/HelpDialog'
import { NotificationBanner } from '../components/shared/NotificationBanner'
import type { ConfigEstructura, EtapaVista, PasoHash, PasoColision } from '../algorithms/types'
import {
  tablaVacia,
  insertarEnTabla,
  eliminarDeTabla,
  editarEnTabla,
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

  const handleInsertar = (valor: number) => {
    if (!config) return
    // Verificar duplicado
    if (valorExisteEnTabla(tabla, valor)) {
      showSnack(`El valor ${valor} ya existe en la tabla hash.`, 'warning')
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
    const pasos = generarPasosInsertHash(tabla, valor, fHash, resol, len)
    const ultimo = pasos[pasos.length - 1]
    setPasoHash(ultimo)

    if (ultimo.colision) {
      // Hay colisión → abrir dialog animado
      const pasosCol = generarPasosColision(tabla, valor, fHash, resol, len)
      setColisionData({
        open: true,
        pasosColision: pasosCol,
        valorInsertado: valor,
        indice: ultimo.indiceCalculado,
      })
    }
    // Insertar en tabla
    const nuevaTabla = insertarEnTabla(tabla, valor, fHash, resol, len)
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

  const handleEditarHash = (viejo: number, nuevo: number) => {
    if (!config) return
    const fHash = config.funcionHash || 'mod'
    const resol = config.resolutor || 'anidados'
    const len = config.longitud || 2
    const nuevaTabla = editarEnTabla(tabla, viejo, nuevo, fHash, resol, len)
    setTabla(nuevaTabla)
  }

  const handleEliminarHash = (valor: number) => {
    if (!config) return
    const fHash = config.funcionHash || 'mod'
    const resol = config.resolutor || 'anidados'
    const len = config.longitud || 2
    const nuevaTabla = eliminarDeTabla(tabla, valor, fHash, resol, len)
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

  // Persistencia local
  const storageKey = 'novastudent_hashing'
  const guardar = () => {
    if (!config) return
    localStorage.setItem(storageKey, JSON.stringify({ config, tabla }))
    showSnack('Estado guardado.', 'success')
  }
  const recuperar = () => {
    const raw = localStorage.getItem(storageKey)
    if (!raw) { showSnack('No hay estado guardado para hashing.', 'warning'); return }
    const { config: cfg, tabla: t } = JSON.parse(raw)
    setConfig(cfg)
    setTabla(t)
    setEtapa('estructura')
    showSnack('Estado recuperado.', 'success')
  }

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

  const formulaFuncionHash: Record<string, string> = {
    mod: `h(k) = k mod ${config?.n ?? 'N'}`,
    cuadrado: `h(k) = centro(k²) mod ${config?.n ?? 'N'}`,
    plegamiento: `h(k) = sumaBloques(k) mod ${config?.n ?? 'N'}`,
    truncamiento: `h(k) = truncar(k) mod ${config?.n ?? 'N'}`,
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
          <Tooltip title="Guardar">
            <IconButton size="small" onClick={guardar}><SaveIcon sx={{ fontSize: 20 }} /></IconButton>
          </Tooltip>
          <Tooltip title="Recuperar">
            <IconButton size="small" onClick={recuperar}><RestoreIcon sx={{ fontSize: 20 }} /></IconButton>
          </Tooltip>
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
          <Typography variant="caption" sx={{ bgcolor: 'primary.main', color: '#fff', px: 1.5, py: 0.5, borderRadius: 99, fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
            Hash: {nombreFuncionHash[fHashActiva]}
          </Typography>
          <Typography variant="caption" sx={{ bgcolor: 'secondary.main', color: '#fff', px: 1.5, py: 0.5, borderRadius: 99, fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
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
                    onEditarHash={handleEditarHash}
                    onEliminarHash={handleEliminarHash}
                    onLimpiarTodo={handleLimpiarTodo}
                    onPasoChange={(p) => setPasoHash(p as PasoHash | undefined)}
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
                    { label: 'Insertar (prom.)', valor: 'O(1)' },
                    { label: 'Buscar (prom.)', valor: 'O(1)' },
                    { label: 'Eliminar (prom.)', valor: 'O(1)' },
                    { label: 'Peor caso', valor: 'O(n)' },
                    { label: 'Espacio', valor: `O(n + ${config?.n ?? 'N'})` },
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
                <Typography variant="subtitle2" color="primary.main" sx={{ mb: 1 }}>
                  Función hash usada
                </Typography>
                <Typography
                  sx={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: 13,
                    bgcolor: 'rgba(30,39,97,0.06)',
                    p: 1.5,
                    borderRadius: 2,
                    color: 'primary.main',
                    fontWeight: 700,
                  }}
                >
                  {formulaFuncionHash[fHashActiva]}
                </Typography>
                <Divider sx={{ my: 2 }} />
                <Typography variant="caption" color="text.secondary">
                  Factor de carga λ = n/N. Rendimiento óptimo con λ &lt; 0.7.
                </Typography>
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
