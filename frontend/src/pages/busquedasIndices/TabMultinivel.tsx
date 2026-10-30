import React, { useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  Grid,
  InputAdornment,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Snackbar,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from '@mui/material'
import PlayArrowIcon from '@mui/icons-material/PlayArrow'
import DeleteIcon from '@mui/icons-material/Delete'
import FileDownloadIcon from '@mui/icons-material/FileDownload'
import FileUploadIcon from '@mui/icons-material/FileUpload'
import SearchIcon from '@mui/icons-material/Search'
import AccountTreeIcon from '@mui/icons-material/AccountTree'
import ViewColumnIcon from '@mui/icons-material/ViewColumn'
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined'
import AutoFixHighIcon from '@mui/icons-material/AutoFixHigh'
import {
  calcularMultinivel,
  calcularRutaMultinivel,
  PRESETS_INDICES,
} from './calculosIndices'
import type { TipoIndice, MultinivelCalculo, RutaBusquedaRegistro } from './types'
import { CalculosTable } from './CalculosTable'
import { IndexBlocksDiagram } from './IndexBlocksDiagram'
import { IndexFlowDiagram } from './IndexFlowDiagram'

export const TabMultinivel: React.FC = () => {
  // Estado del Formulario
  const [tipo, setTipo] = useState<TipoIndice>('primario')
  const [r, setR] = useState<string>('80000')
  const [B, setB] = useState<string>('1024')
  const [R, setRVal] = useState<string>('120')
  const [Ri, setRi] = useState<string>('15')

  // Errores de validación
  const [errorValidacion, setErrorValidacion] = useState<string | null>(null)

  // Resultado del Cálculo Multinivel
  const [calculo, setCalculo] = useState<MultinivelCalculo | null>(() => {
    try {
      return calcularMultinivel('primario', 80000, 1024, 120, 15)
    } catch {
      return null
    }
  })

  // Modo de visualización: Bloques vs Grafo React Flow
  const [modoVisual, setModoVisual] = useState<'bloques' | 'grafo'>('bloques')

  // Búsqueda de un registro específico
  const [registroBuscar, setRegistroBuscar] = useState<string>('40000')
  const [rutaBusqueda, setRutaBusqueda] = useState<RutaBusquedaRegistro | null>(null)

  // Diálogo de teoría / ayuda
  const [teoriaOpen, setTeoriaOpen] = useState(false)

  // Notificación Snackbar
  const [snack, setSnack] = useState<{ open: boolean; mensaje: string; severidad: 'success' | 'info' | 'warning' | 'error' }>({
    open: false,
    mensaje: '',
    severidad: 'info',
  })

  // Handler para Crear/Calcular
  const handleCalcular = () => {
    setErrorValidacion(null)
    const numR = parseInt(r, 10)
    const numB = parseInt(B, 10)
    const numRVal = parseInt(R, 10)
    const numRi = parseInt(Ri, 10)

    if (isNaN(numR) || numR < 1) {
      setErrorValidacion('El número total de registros (r) debe ser un entero positivo.')
      return
    }
    if (isNaN(numB) || numB < 1) {
      setErrorValidacion('El tamaño de bloque (B) debe ser un entero positivo en bytes.')
      return
    }
    if (isNaN(numRVal) || numRVal < 1) {
      setErrorValidacion('El tamaño de registro de datos (R) debe ser un entero positivo.')
      return
    }
    if (isNaN(numRi) || numRi < 1) {
      setErrorValidacion('El tamaño de registro de índice (Ri) debe ser un entero positivo.')
      return
    }
    if (numRVal > numB) {
      setErrorValidacion('El registro de datos (R) no puede ser mayor que el bloque (B).')
      return
    }
    if (numRi > numB) {
      setErrorValidacion('El registro de índice (Ri) no puede ser mayor que el bloque (B).')
      return
    }

    try {
      const res = calcularMultinivel(tipo, numR, numB, numRVal, numRi)
      setCalculo(res)
      setRutaBusqueda(null)
      setSnack({
        open: true,
        mensaje: `Estructura multinivel calculada (${res.t} niveles, fanout=${res.fo}, ${res.accesos} accesos a disco).`,
        severidad: 'success',
      })
    } catch (err: any) {
      setErrorValidacion(err.message || 'Error en el cálculo.')
    }
  }

  // Cargar preset rápido
  const handleCargarPreset = (preset: (typeof PRESETS_INDICES)[0]) => {
    setTipo(preset.tipo)
    setR(preset.r.toString())
    setB(preset.B.toString())
    setRVal(preset.R.toString())
    setRi(preset.Ri.toString())
    setErrorValidacion(null)

    try {
      const res = calcularMultinivel(preset.tipo, preset.r, preset.B, preset.R, preset.Ri)
      setCalculo(res)
      setRutaBusqueda(null)
      setSnack({
        open: true,
        mensaje: `Preset cargado: ${preset.nombre}`,
        severidad: 'info',
      })
    } catch {}
  }

  // Simular búsqueda de registro
  const handleBuscarRegistro = () => {
    if (!calculo) return
    const regNum = parseInt(registroBuscar, 10)
    if (isNaN(regNum) || regNum < 1 || regNum > calculo.r) {
      setSnack({
        open: true,
        mensaje: `Ingresa un número de registro válido entre 1 y ${calculo.r.toLocaleString()}.`,
        severidad: 'warning',
      })
      return
    }

    const ruta = calcularRutaMultinivel(calculo, regNum)
    setRutaBusqueda(ruta)
    setSnack({
      open: true,
      mensaje: `Registro #${regNum} localizado en la jerarquía. Requiere exactamente ${ruta.totalAccesos} lecturas a disco (vs ${ruta.accesosSinIndice} sin índice).`,
      severidad: 'success',
    })
  }

  // Guardar archivo JSON
  const handleGuardarJSON = () => {
    if (!calculo) return
    const payload = {
      tipo_archivo: 'indice_multinivel',
      fecha: new Date().toISOString(),
      params: calculo,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `indice_multinivel_${calculo.tipo}_r${calculo.r}.json`
    a.click()
    URL.revokeObjectURL(url)
    setSnack({ open: true, mensaje: 'Estructura multinivel exportada en JSON.', severidad: 'success' })
  }

  // Cargar archivo JSON
  const handleCargarJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string)
        if (data.tipo_archivo !== 'indice_multinivel' || !data.params) {
          throw new Error('El archivo no corresponde a un formato válido de Índice Multinivel.')
        }
        const p = data.params
        setTipo(p.tipo || 'primario')
        setR(p.r.toString())
        setB(p.B.toString())
        setRVal(p.R.toString())
        setRi(p.Ri.toString())
        const res = calcularMultinivel(p.tipo, p.r, p.B, p.R, p.Ri)
        setCalculo(res)
        setRutaBusqueda(null)
        setSnack({ open: true, mensaje: 'Estructura cargada correctamente desde JSON.', severidad: 'success' })
      } catch (err: any) {
        setSnack({ open: true, mensaje: err.message || 'Error al procesar el archivo.', severidad: 'error' })
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  const handleLimpiar = () => {
    setR('80000')
    setB('1024')
    setRVal('120')
    setRi('15')
    setTipo('primario')
    setRegistroBuscar('40000')
    setRutaBusqueda(null)
    setErrorValidacion(null)
    try {
      setCalculo(calcularMultinivel('primario', 80000, 1024, 120, 15))
    } catch {
      setCalculo(null)
    }
    setSnack({ open: true, mensaje: 'Parámetros restablecidos a los valores iniciales.', severidad: 'info' })
  }

  return (
    <Box>
      {/* Tarjeta de Formulario de Configuración */}
      <Card
        elevation={0}
        sx={{
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 3,
          mb: 3.5,
          bgcolor: 'background.paper',
        }}
      >
        <CardContent sx={{ p: 3 }}>
          {/* Header del Formulario */}
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={2}
            sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' }, mb: 2.5 }}
          >
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 800, color: 'primary.main', display: 'flex', alignItems: 'center', gap: 1 }}>
                Parámetros de la Jerarquía Multinivel
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Configura los parámetros del archivo. Se calcularán iterativamente los niveles del árbol hasta compactar la raíz en 1 bloque.
              </Typography>
            </Box>

            <Button
              size="small"
              variant="outlined"
              startIcon={<InfoOutlinedIcon />}
              onClick={() => setTeoriaOpen(true)}
              sx={{ textTransform: 'none', fontWeight: 600 }}
            >
              Teoría y Niveles
            </Button>
          </Stack>

          {/* Presets Rápidos */}
          <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1, mb: 3 }}>
            <Typography variant="caption" sx={{ alignSelf: 'center', fontWeight: 700, color: 'text.secondary', mr: 0.5 }}>
              Casos Rápidos:
            </Typography>
            {PRESETS_INDICES.map((p, idx) => (
              <Chip
                key={idx}
                icon={<AutoFixHighIcon style={{ fontSize: 14 }} />}
                label={p.nombre}
                onClick={() => handleCargarPreset(p)}
                size="small"
                variant="outlined"
                sx={{
                  fontWeight: 600,
                  cursor: 'pointer',
                  '&:hover': { bgcolor: 'action.hover', borderColor: 'secondary.main' },
                }}
              />
            ))}
          </Stack>

          {/* Campos de Entrada */}
          <Grid container spacing={2.5}>
            <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
              <TextField
                fullWidth
                size="small"
                label="Registros de datos (r)"
                value={r}
                onChange={(e) => setR(e.target.value)}
                placeholder="ej. 80000"
                helperText="Total registros en el archivo"
                type="number"
                slotProps={{ htmlInput: { min: 1 } }}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
              <TextField
                fullWidth
                size="small"
                label="Bloque en disco (B)"
                value={B}
                onChange={(e) => setB(e.target.value)}
                placeholder="ej. 1024"
                helperText="Capacidad del bloque (bytes)"
                type="number"
                slotProps={{
                  htmlInput: { min: 1 },
                  input: { endAdornment: <InputAdornment position="end">B</InputAdornment> },
                }}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
              <TextField
                fullWidth
                size="small"
                label="Registro dato (R)"
                value={R}
                onChange={(e) => setRVal(e.target.value)}
                placeholder="ej. 120"
                helperText="Bytes por registro de datos"
                type="number"
                slotProps={{
                  htmlInput: { min: 1 },
                  input: { endAdornment: <InputAdornment position="end">B</InputAdornment> },
                }}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
              <TextField
                fullWidth
                size="small"
                label="Registro índice (Ri = V+P)"
                value={Ri}
                onChange={(e) => setRi(e.target.value)}
                placeholder="ej. 15"
                helperText="Clave (V) + Puntero (P)"
                type="number"
                slotProps={{
                  htmlInput: { min: 1 },
                  input: { endAdornment: <InputAdornment position="end">B</InputAdornment> },
                }}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
              <FormControl fullWidth size="small">
                <InputLabel id="tipo-multi-label">Tipo de Índice Base</InputLabel>
                <Select
                  labelId="tipo-multi-label"
                  value={tipo}
                  label="Tipo de Índice Base"
                  onChange={(e) => setTipo(e.target.value as TipoIndice)}
                >
                  <MenuItem value="primario">Primario (ri base = b)</MenuItem>
                  <MenuItem value="secundario">Secundario (ri base = r)</MenuItem>
                </Select>
              </FormControl>
            </Grid>
          </Grid>

          {/* Banner de error de validación */}
          {errorValidacion && (
            <Alert severity="error" sx={{ mt: 2.5, borderRadius: 2 }}>
              {errorValidacion}
            </Alert>
          )}

          {/* Botones de Acción */}
          <Divider sx={{ my: 2.5 }} />
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={2}
            sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' } }}
          >
            <Stack direction="row" spacing={1.5} sx={{ flexWrap: 'wrap' }}>
              <Button
                variant="contained"
                color="secondary"
                startIcon={<PlayArrowIcon />}
                onClick={handleCalcular}
                sx={{ color: '#ffffff', fontWeight: 700, textTransform: 'none', px: 3 }}
              >
                Crear Estructura / Calcular
              </Button>
              <Button
                variant="outlined"
                color="inherit"
                startIcon={<DeleteIcon />}
                onClick={handleLimpiar}
                sx={{ textTransform: 'none', fontWeight: 600 }}
              >
                Limpiar
              </Button>
            </Stack>

            <Stack direction="row" spacing={1.5}>
              <Button
                variant="outlined"
                size="small"
                startIcon={<FileDownloadIcon />}
                onClick={handleGuardarJSON}
                sx={{ textTransform: 'none', fontWeight: 600 }}
              >
                Guardar JSON
              </Button>
              <Button
                variant="outlined"
                size="small"
                component="label"
                startIcon={<FileUploadIcon />}
                sx={{ textTransform: 'none', fontWeight: 600 }}
              >
                Cargar JSON
                <input type="file" accept=".json" hidden onChange={handleCargarJSON} />
              </Button>
            </Stack>
          </Stack>
        </CardContent>
      </Card>

      {/* Contenido interactivo si hay cálculo */}
      {calculo && (
        <>
          {/* Barra de Simulación Interactiva de Búsqueda de Registro */}
          <Paper
            elevation={0}
            sx={{
              p: 2.5,
              mb: 3,
              borderRadius: 3,
              border: '1px solid',
              borderColor: 'divider',
              bgcolor: 'background.paper',
            }}
          >
            <Stack
              direction={{ xs: 'column', md: 'row' }}
              spacing={2}
              sx={{ justifyContent: 'space-between', alignItems: { md: 'center' } }}
            >
              <Box sx={{ maxWidth: 440 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'primary.main', display: 'flex', alignItems: 'center', gap: 1 }}>
                  <SearchIcon sx={{ color: 'secondary.main' }} />
                  Simulador de Búsqueda y Trazado de Accesos Multinivel
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Ingresa un número de registro ($1 \dots {calculo.r.toLocaleString()}$) para trazar el descenso por la jerarquía de niveles hasta el bloque de datos final.
                </Typography>
              </Box>

              <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                <TextField
                  size="small"
                  label="N° Registro a buscar"
                  type="number"
                  value={registroBuscar}
                  onChange={(e) => setRegistroBuscar(e.target.value)}
                  sx={{ width: 180 }}
                  slotProps={{ htmlInput: { min: 1, max: calculo.r } }}
                />
                <Button
                  variant="contained"
                  color="primary"
                  onClick={handleBuscarRegistro}
                  startIcon={<SearchIcon />}
                  sx={{ textTransform: 'none', fontWeight: 700 }}
                >
                  Buscar Registro
                </Button>
              </Stack>
            </Stack>

            {/* Resultado de la Ruta si está activa */}
            {rutaBusqueda && (
              <Box sx={{ mt: 2.5, pt: 2, borderTop: '1px dashed', borderColor: 'divider' }}>
                <Stack spacing={1}>
                  <Typography variant="caption" sx={{ fontWeight: 800, color: 'secondary.dark', textTransform: 'uppercase' }}>
                    Ruta Jerárquica de Acceso (Registro #{rutaBusqueda.registroBuscado}):
                  </Typography>
                  {rutaBusqueda.pasos.map((paso, idx) => (
                    <Box
                      key={idx}
                      sx={{
                        p: 1.2,
                        borderRadius: 1.5,
                        bgcolor: 'action.hover',
                        borderLeft: '4px solid #00C2A8',
                        fontSize: '12.5px',
                      }}
                    >
                      <strong>Paso {idx + 1} [{paso.nivel}]:</strong> {paso.descripcion}
                    </Box>
                  ))}
                </Stack>
              </Box>
            )}
          </Paper>

          {/* Toggle de Modo Visual: Bloques Conectados vs Grafo React Flow */}
          <Stack
            direction="row"
            spacing={2}
            sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 2 }}
          >
            <Typography variant="h6" sx={{ fontWeight: 800, color: 'primary.main' }}>
              Jerarquía Multinivel de Bloques
            </Typography>

            <ToggleButtonGroup
              size="small"
              value={modoVisual}
              exclusive
              onChange={(_, val) => val && setModoVisual(val)}
              sx={{ bgcolor: 'background.paper' }}
            >
              <ToggleButton value="bloques">
                <Tooltip title="Vista de columnas jerárquicas con conectores">
                  <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                    <ViewColumnIcon fontSize="small" />
                    <span style={{ textTransform: 'none', fontWeight: 600, fontSize: '12px' }}>
                      Bloques Arquitectónicos
                    </span>
                  </Stack>
                </Tooltip>
              </ToggleButton>
              <ToggleButton value="grafo">
                <Tooltip title="Vista de nodos interactivos con React Flow">
                  <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                    <AccountTreeIcon fontSize="small" />
                    <span style={{ textTransform: 'none', fontWeight: 600, fontSize: '12px' }}>
                      Grafo Interactivo
                    </span>
                  </Stack>
                </Tooltip>
              </ToggleButton>
            </ToggleButtonGroup>
          </Stack>

          {/* Diagrama según modo seleccionado */}
          {modoVisual === 'bloques' ? (
            <IndexBlocksDiagram
              calculo={calculo}
              tipoVista="multinivel"
              ruta={rutaBusqueda}
            />
          ) : (
            <IndexFlowDiagram
              calculo={calculo}
              tipoVista="multinivel"
              ruta={rutaBusqueda}
            />
          )}

          {/* Tabla de Cálculos */}
          <Typography variant="h6" sx={{ fontWeight: 800, color: 'primary.main', mb: 1.5 }}>
            Desglose Matemático de la Jerarquía Multinivel
          </Typography>
          <CalculosTable calculo={calculo} tipoVista="multinivel" />
        </>
      )}

      {/* Modal de Ayuda / Teoría */}
      <Dialog open={teoriaOpen} onClose={() => setTeoriaOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ fontWeight: 800, color: 'primary.main' }}>
          Teoría: Índices Multinivel
        </DialogTitle>
        <DialogContent dividers>
          <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1, color: 'primary.main' }}>
            ¿Por qué un Índice Multinivel?
          </Typography>
          <Typography variant="body2" sx={{ mb: 2 }} color="text.secondary">
            Cuando un archivo de datos es sumamente grande, el propio índice de un nivel puede ocupar cientos o miles de bloques, lo que hace que buscar en el índice requiera múltiples lecturas de disco.
            Un índice multinivel resuelve esto tratando el índice base como un archivo ordenado e indexándolo sucesivamente hasta que el nivel superior (raíz) ocupe <strong>exactamente un solo bloque</strong>.
          </Typography>

          <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'secondary.dark', mt: 2 }}>
            Conceptos Clave:
          </Typography>
          <ul>
            <li>
              <strong>Fanout ($fo = bfri$):</strong> Es la capacidad de registros de índice por bloque. Determina la cantidad de ramas o punteros que salen de cada bloque.
            </li>
            <li>
              <strong>Nivel Raíz (Nivel $t$):</strong> El bloque superior que cabe en memoria o requiere 1 sola lectura a disco para iniciar la navegación.
            </li>
            <li>
              <strong>Accesos a Disco:</strong> Para cualquier clave buscada, se lee exactamente un bloque por cada nivel jerárquico ($t$) y finalmente un bloque del archivo de datos: <strong>Total = $t + 1$ accesos a disco</strong>.
            </li>
          </ul>

          <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'primary.main', mt: 2 }}>
            Fórmulas de Construcción:
          </Typography>
          <Box sx={{ bgcolor: 'action.hover', p: 2, borderRadius: 2, fontFamily: 'var(--font-mono)', fontSize: '13px' }}>
            <div>• bfr = ⌊B / R⌋, b = ⌈r / bfr⌉</div>
            <div>• fo = bfri = ⌊B / Ri⌋</div>
            <div>• ri_base = b (primario) o r (secundario)</div>
            <div>• Nivel 1: bi₁ = ⌈ri_base / fo⌉</div>
            <div>• Nivel 2: bi₂ = ⌈bi₁ / fo⌉ ... hasta que bi_t = 1</div>
            <div>• t = ⌈log_fo(ri_base)⌉ niveles</div>
            <div>• Accesos Multinivel = t + 1</div>
            <div>• Accesos sin índice = ⌈log₂(b)⌉</div>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setTeoriaOpen(false)} sx={{ fontWeight: 700 }}>
            Entendido
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar feedback */}
      <Snackbar
        open={snack.open}
        autoHideDuration={4000}
        onClose={(_, reason) => {
          if (reason !== 'clickaway') setSnack((prev) => ({ ...prev, open: false }))
        }}
      >
        <Alert
          onClose={() => setSnack((prev) => ({ ...prev, open: false }))}
          severity={snack.severidad}
          variant="filled"
          sx={{ width: '100%', color: '#ffffff' }}
        >
          {snack.mensaje}
        </Alert>
      </Snackbar>
    </Box>
  )
}
