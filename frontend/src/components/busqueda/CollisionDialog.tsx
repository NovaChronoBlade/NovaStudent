/**
 * CollisionDialog — Modal animado de resolución de colisiones.
 * Se abre cuando ocurre una colisión en inserción hash.
 * Reutiliza el mismo patrón algoritmo→pasos→reproductor.
 */
import React from 'react'
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  Typography,
} from '@mui/material'
import CloseIcon from '@mui/icons-material/Close'
import WarningAmberIcon from '@mui/icons-material/WarningAmber'
import { SimulationControls } from '../shared/SimulationControls'
import { CodePanel } from '../shared/CodePanel'
import { useSimulation } from '../shared/useSimulation'
import {
  PSEUDO_ENCADENAMIENTO,
  PSEUDO_LINEAL,
  PSEUDO_CUADRATICA,
  PSEUDO_DOBLE,
  type PasoColision,
  type ResolutorColision,
} from '../../algorithms/types'

interface CollisionDialogProps {
  open: boolean
  onClose: () => void
  pasosColision: PasoColision[]
  valorInsertado: number
  indice: number
  resolutor?: ResolutorColision
}

export const CollisionDialog: React.FC<CollisionDialogProps> = ({
  open,
  onClose,
  pasosColision,
  valorInsertado,
  indice,
  resolutor = 'anidados',
}) => {
  const {
    indice: stepIdx,
    reproduciendo,
    velocidad,
    setIndice,
    setReproduciendo,
    setVelocidad,
  } = useSimulation(pasosColision.length, 1200)

  const pasoActual = pasosColision[stepIdx]

  const baseResolutor = (['enlazada', 'overflow'].includes(resolutor) ? 'anidados' : resolutor) as 'anidados' | 'lineal' | 'cuadratica' | 'doble'
  const infoResolutor = {
    anidados: {
      nombre: 'Arreglos Anidados (Encadenamiento)',
      pseudo: PSEUDO_ENCADENAMIENTO,
      desc: 'La clave se inserta al final del arreglo o lista anidada en la celda original.',
    },
    lineal: {
      nombre: 'Prueba Lineal (Linear Probing)',
      pseudo: PSEUDO_LINEAL,
      desc: 'Se busca secuencialmente la siguiente celda libre disponible: (h + i) mod N.',
    },
    cuadratica: {
      nombre: 'Prueba Cuadrática (Quadratic Probing)',
      pseudo: PSEUDO_CUADRATICA,
      desc: 'Se examinan direcciones alternas mediante saltos cuadráticos: (h + i²) mod N.',
    },
    doble: {
      nombre: 'Doble Función Hash (Double Hashing)',
      pseudo: PSEUDO_DOBLE,
      desc: 'Se realiza la exploración usando un tamaño de salto h2: (h1 + i * h2) mod N.',
    },
  }[baseResolutor] || {
    nombre: 'Arreglos Anidados',
    pseudo: PSEUDO_ENCADENAMIENTO,
    desc: 'Encadenando clave.',
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      slotProps={{ paper: { sx: { borderRadius: 3, overflow: 'hidden' } } }}
    >
      {/* Cabecera */}
      <DialogTitle
        sx={{
          bgcolor: '#F5A623',
          color: '#fff',
          py: 1.5,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Stack sx={{ flexDirection: 'row', alignItems: 'center', gap: 1 }}>
          <WarningAmberIcon sx={{ fontSize: 22 }} />
          <Typography variant="h6" sx={{ fontFamily: 'var(--font-title)', fontWeight: 700, color: '#fff' }}>
            ¡Colisión Detectada!
          </Typography>
        </Stack>
        <IconButton onClick={onClose} size="small" sx={{ color: '#fff' }}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ pt: 3, pb: 2 }}>
        {/* Descripción */}
        <Box
          sx={{
            bgcolor: 'rgba(245,166,35,0.08)',
            border: '1px solid #F5A623',
            borderRadius: 2,
            p: 2,
            mb: 3,
          }}
        >
          <Typography variant="body2">
            El clave <strong>{valorInsertado}</strong> colisiona en la posición base{' '}
            <strong>{indice}</strong> (ocupada). Resolviendo mediante{' '}
            <strong>{infoResolutor.nombre}</strong>: {infoResolutor.desc}
          </Typography>
        </Box>

        {/* Visualización de la posición o cadena evaluada */}
        {pasoActual && (
          <Box sx={{ mb: 2 }}>
            <Typography variant="subtitle2" color="primary.main" sx={{ mb: 1 }}>
              Evaluando celda {pasoActual.indice}:
            </Typography>
            <Stack sx={{ flexDirection: 'row', gap: 0.75, flexWrap: 'wrap', alignItems: 'center' }}>
              {pasoActual.cadenaActual.map((v, i) => (
                <Chip
                  key={i}
                  label={v}
                  size="small"
                  sx={{
                    fontFamily: 'var(--font-mono)',
                    fontWeight: 700,
                    bgcolor: v === valorInsertado
                      ? 'secondary.main'
                      : 'rgba(30,39,97,0.1)',
                    color: v === valorInsertado
                      ? '#fff'
                      : 'primary.main',
                  }}
                />
              ))}
              {pasoActual.cadenaActual.length === 0 && (
                <Typography variant="caption" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                  (libre)
                </Typography>
              )}
            </Stack>
          </Box>
        )}

        {/* Mensaje del paso */}
        <Box
          sx={{
            borderLeft: '4px solid',
            borderColor: 'secondary.main',
            bgcolor: 'rgba(0,194,168,0.05)',
            px: 2,
            py: 1.5,
            borderRadius: '0 8px 8px 0',
            mb: 2,
          }}
        >
          <Typography variant="body2" sx={{ fontWeight: 500 }}>
            {pasoActual?.mensaje || 'Iniciando resolución de colisión...'}
          </Typography>
        </Box>

        {/* Pseudocódigo */}
        <Box sx={{ mb: 2 }}>
          <CodePanel
            titulo={infoResolutor.nombre}
            lineas={infoResolutor.pseudo}
            lineaActiva={pasoActual?.lineaPseudocodigo}
          />
        </Box>

        {/* Controles de reproducción */}
        <SimulationControls
          indice={stepIdx}
          maxPasos={pasosColision.length}
          reproduciendo={reproduciendo}
          velocidad={velocidad}
          onSetIndice={setIndice}
          onSetReproduciendo={setReproduciendo}
          onSetVelocidad={setVelocidad}
          initialMinimized={true}
        />

        {/* Botón cerrar */}
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 2 }}>
          <Button variant="contained" color="primary" onClick={onClose} sx={{ textTransform: 'none' }}>
            Continuar
          </Button>
        </Box>
      </DialogContent>
    </Dialog>
  )
}
