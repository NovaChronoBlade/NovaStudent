/**
 * ExternalSearchView — Vista para Búsquedas Externas.
 * Presenta las técnicas, conceptos y arquitecturas de búsqueda en memoria secundaria.
 */
import React from 'react'
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  Grid,
  Paper,
  Stack,
  Typography,
} from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import StorageIcon from '@mui/icons-material/Storage'
import InsertDriveFileOutlinedIcon from '@mui/icons-material/InsertDriveFileOutlined'
import FilterListIcon from '@mui/icons-material/FilterList'
import DnsOutlinedIcon from '@mui/icons-material/DnsOutlined'
import AccountTreeOutlinedIcon from '@mui/icons-material/AccountTreeOutlined'
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined'
import SpeedIcon from '@mui/icons-material/Speed'

interface ExternalSearchViewProps {
  onVolver: () => void
}

const METODOS_EXTERNOS = [
  {
    id: 'secuencial-externa',
    titulo: 'Búsqueda Secuencial Externa',
    subtitulo: 'Sequential File Search',
    descripcion:
      'Lectura de bloques de registros consecutivos desde almacenamiento secundario hasta ubicar el registro objetivo.',
    complejidad: 'O(N / B) lecturas I/O',
    icon: <InsertDriveFileOutlinedIcon sx={{ fontSize: 32 }} />,
    color: '#1E2761',
    detalles: [
      'Acceso por bloques contiguos',
      'Eficiente cuando la mayoría de los registros se procesan',
      'No requiere ordenamiento previo',
    ],
  },
  {
    id: 'binaria-indexada',
    titulo: 'Búsqueda Binaria / Indexada',
    subtitulo: 'Indexed Binary Search',
    descripcion:
      'Utiliza un archivo de índice ordenado residente en memoria o disco para localizar el bloque de datos correspondiente.',
    complejidad: 'O(log₂ B_idx) I/O',
    icon: <FilterListIcon sx={{ fontSize: 32 }} />,
    color: '#00C2A8',
    detalles: [
      'Índices densos (un registro por clave)',
      'Índices dispersos (un puntero por bloque de datos)',
      'Reducción drástica de transferencias de disco',
    ],
  },
  {
    id: 'hashing-externo',
    titulo: 'Hashing Dinámico / Extensible',
    subtitulo: 'Extendible & Linear Hashing',
    descripcion:
      'Distribución de registros en cubetas (buckets) en disco con directorios que crecen dinámicamente sin reorganizar todo el archivo.',
    complejidad: 'O(1) a O(2) I/O prom.',
    icon: <DnsOutlinedIcon sx={{ fontSize: 32 }} />,
    color: '#141A47',
    detalles: [
      'Directorio en memoria y cubetas en disco',
      'División de cubetas ante desbordamiento',
      'Capacidad escalable sin tiempo de inactividad',
    ],
  },
  {
    id: 'arboles-b',
    titulo: 'Árboles B y B+',
    subtitulo: 'B-Trees & B+ Trees',
    descripcion:
      'Árboles de búsqueda balanceados multicamino de alto factor de ramificación, donde cada nodo coincide con el tamaño de un bloque de disco.',
    complejidad: 'O(log_B N) I/O',
    icon: <AccountTreeOutlinedIcon sx={{ fontSize: 32 }} />,
    color: '#6c5ce7',
    detalles: [
      'Nodos dimensionados al tamaño de bloque (ej. 4KB/8KB)',
      'En B+: todos los datos en hojas enlazadas secuencialmente',
      'El estándar de la industria en Sistemas de Gestión de Bases de Datos',
    ],
  },
]

export const ExternalSearchView: React.FC<ExternalSearchViewProps> = ({ onVolver }) => {
  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      {/* Barra superior con Volver */}
      <Stack direction="row" spacing={2} sx={{ alignItems: 'center', mb: 3 }}>
        <Button
          variant="outlined"
          size="small"
          startIcon={<ArrowBackIcon />}
          onClick={onVolver}
          sx={{ textTransform: 'none', fontWeight: 600 }}
        >
          Volver a Categorías
        </Button>
      </Stack>

      {/* Encabezado */}
      <Stack sx={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', mb: 4 }}>
        <Box>
          <Typography
            variant="h4"
            sx={{ fontFamily: 'var(--font-title)', color: 'primary.main', mb: 0.5 }}
          >
            Búsquedas Externas
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Métodos de búsqueda e indexación para datos en almacenamiento secundario (Discos y Archivos).
          </Typography>
        </Box>
        <Chip
          icon={<StorageIcon fontSize="small" />}
          label="Memoria Secundaria"
          color="primary"
          variant="outlined"
          sx={{ fontWeight: 600 }}
        />
      </Stack>

      {/* Banner comparativo Interna vs Externa */}
      <Paper
        sx={{
          p: 3,
          mb: 4,
          bgcolor: 'background.paper',
          borderLeft: '4px solid',
          borderColor: 'secondary.main',
        }}
      >
        <Stack direction="row" spacing={2} sx={{ alignItems: 'flex-start' }}>
          <InfoOutlinedIcon sx={{ color: 'secondary.main', mt: 0.3 }} />
          <Box>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, color: 'primary.main', mb: 0.5 }}>
              ¿En qué se diferencian las Búsquedas Externas de las Internas?
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.6 }}>
              A diferencia de las <strong>búsquedas internas</strong> (donde el cuello de botella son las comparaciones en memoria RAM medidas en nanosegundos), en las <strong>búsquedas externas</strong> la métrica fundamental es el <strong>número de operaciones de Entrada/Salida (I/O) de bloques en disco</strong>, las cuales son miles de veces más lentas. Por ello, las estructuras externas se diseñan con altos factores de ramificación para ajustarse al tamaño de página del sistema operativo.
            </Typography>
          </Box>
        </Stack>
      </Paper>

      {/* Lista de Algoritmos Externos */}
      <Typography variant="h6" sx={{ mb: 2.5, color: 'text.secondary', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: 1 }}>
        <SpeedIcon fontSize="small" /> Métodos de Indexación y Búsqueda en Archivos
      </Typography>

      <Grid container spacing={3} sx={{ mb: 4 }}>
        {METODOS_EXTERNOS.map((metodo) => (
          <Grid size={{ xs: 12, md: 6 }} key={metodo.id}>
            <Card
              sx={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                transition: 'all 0.25s ease',
                '&:hover': {
                  transform: 'translateY(-4px)',
                  boxShadow: 'var(--shadow-lg)',
                },
              }}
            >
              {/* Banner de cabecera */}
              <Box
                sx={{
                  bgcolor: metodo.color,
                  p: 2.5,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  color: '#ffffff',
                }}
              >
                <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                  {metodo.icon}
                  <Box>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#ffffff', lineHeight: 1.2 }}>
                      {metodo.titulo}
                    </Typography>
                    <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.8)', fontStyle: 'italic' }}>
                      {metodo.subtitulo}
                    </Typography>
                  </Box>
                </Stack>
                <Chip
                  label={metodo.complejidad}
                  size="small"
                  sx={{
                    bgcolor: 'rgba(255,255,255,0.2)',
                    color: '#ffffff',
                    fontFamily: 'var(--font-mono)',
                    fontWeight: 700,
                    fontSize: 11,
                  }}
                />
              </Box>

              <CardContent sx={{ p: 3, flexGrow: 1 }}>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2, lineHeight: 1.6 }}>
                  {metodo.descripcion}
                </Typography>

                <Stack spacing={0.75} sx={{ pt: 1.5, borderTop: '1px dashed', borderColor: 'divider' }}>
                  {metodo.detalles.map((det, idx) => (
                    <Typography
                      key={idx}
                      variant="caption"
                      color="text.secondary"
                      sx={{ display: 'flex', alignItems: 'center', gap: 0.5, fontWeight: 500 }}
                    >
                      • {det}
                    </Typography>
                  ))}
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Container>
  )
}
