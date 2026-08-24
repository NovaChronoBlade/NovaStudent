/**
 * SearchThemeSelector — Pantalla de selección de tema de búsqueda.
 * Muestra 3 tarjetas: Secuencial, Binaria, Hashing.
 */
import React from 'react'
import {
  Box,
  Button,
  Card,
  CardActionArea,
  CardContent,
  Chip,
  Container,
  Stack,
  Typography,
} from '@mui/material'
import LinearScaleIcon from '@mui/icons-material/LinearScale'
import SplitscreenIcon from '@mui/icons-material/Splitscreen'
import TagIcon from '@mui/icons-material/Tag'
import AccountTreeOutlinedIcon from '@mui/icons-material/AccountTreeOutlined'
import HubIcon from '@mui/icons-material/Hub'
import SchemaIcon from '@mui/icons-material/Schema'
import HelpOutlinedIcon from '@mui/icons-material/HelpOutlined'
import type { TemaAlgoritmo } from '../algorithms/types'

interface SearchThemeSelectorProps {
  onSeleccionar: (tema: TemaAlgoritmo) => void
  onAyuda: () => void
}

const TEMAS_PRINCIPALES: {
  id: TemaAlgoritmo
  titulo: string
  subtitulo: string
  descripcion: string
  detalles?: string[]
  complejidad: string
  icon: React.ReactNode
  color: string
}[] = [
  {
    id: 'secuencial',
    titulo: 'Búsqueda Lineal',
    subtitulo: 'Linear / Sequential Search',
    descripcion:
      'Recorre el arreglo elemento por elemento desde el inicio hasta encontrar la clave o agotar la lista.',
    detalles: ['No requiere arreglo ordenado', 'Acceso secuencial paso a paso'],
    complejidad: 'O(n)',
    icon: <LinearScaleIcon sx={{ fontSize: 36 }} />,
    color: '#1E2761',
  },
  {
    id: 'binaria',
    titulo: 'Búsqueda Binaria',
    subtitulo: 'Binary Search',
    descripcion:
      'Divide el espacio de búsqueda a la mitad en cada paso mediante punteros low, high y mid.',
    detalles: ['Requiere arreglo previamente ordenado', 'Reducción logarítmica de la zona'],
    complejidad: 'O(log n)',
    icon: <SplitscreenIcon sx={{ fontSize: 36 }} />,
    color: '#00C2A8',
  },
  {
    id: 'hashing',
    titulo: 'Transformación de Claves',
    subtitulo: 'Hashing & Resolución de Colisiones',
    descripcion:
      'Transforma directamente la clave en una posición de la tabla usando funciones matemáticas.',
    detalles: [
      'Funciones: Hash Mod, Cuadrado, Plegamiento, Truncamiento',
      'Colisiones: Prueba Lineal, Cuadrática, Doble Hash, Arreglos Anidados',
    ],
    complejidad: 'O(1) prom.',
    icon: <TagIcon sx={{ fontSize: 36 }} />,
    color: '#141A47',
  },
]

const TEMAS_RESIDUOS: {
  id: TemaAlgoritmo
  titulo: string
  subtitulo: string
  descripcion: string
  detalles?: string[]
  complejidad: string
  icon: React.ReactNode
  color: string
}[] = [
  {
    id: 'arbol_digital',
    titulo: 'B. Árbol Digital',
    subtitulo: 'Digital Tree Search',
    descripcion:
      'Búsqueda basada en la representación binaria de las claves, ramificando según los bits.',
    detalles: ['Ramificación por bits', 'Ideal para claves binarias'],
    complejidad: 'O(b)',
    icon: <AccountTreeOutlinedIcon sx={{ fontSize: 36 }} />,
    color: '#6c5ce7',
  },
  {
    id: 'arbol_residuo',
    titulo: 'B. Árbol Residuo Múltiple',
    subtitulo: 'Radix Tree Search',
    descripcion:
      'Estructura que agrupa múltiples bits por nodo para reducir la altura del árbol.',
    detalles: ['Agrupación de bits', 'Reducción de niveles'],
    complejidad: 'O(k)',
    icon: <HubIcon sx={{ fontSize: 36 }} />,
    color: '#0984e3',
  },
  {
    id: 'huffman',
    titulo: 'B. Árboles Huffman',
    subtitulo: 'Huffman Trees Search',
    descripcion:
      'Construcción de árboles basada en frecuencias de acceso. Permite claves repetidas.',
    detalles: ['Aquí se pueden repetir claves', 'Optimizado por frecuencia'],
    complejidad: 'Variable',
    icon: <SchemaIcon sx={{ fontSize: 36 }} />,
    color: '#d63031',
  },
]

export const SearchThemeSelector: React.FC<SearchThemeSelectorProps> = ({
  onSeleccionar,
  onAyuda,
}) => {
  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      {/* Header */}
      <Stack sx={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', mb: 5 }}>
        <Box>
          <Typography
            variant="h4"
            sx={{ fontFamily: 'var(--font-title)', color: 'primary.main', mb: 0.5 }}
          >
            Búsquedas Internas
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Selecciona la técnica de búsqueda que deseas explorar y visualizar paso a paso.
          </Typography>
        </Box>
        <Button
          variant="outlined"
          size="small"
          startIcon={<HelpOutlinedIcon />}
          onClick={onAyuda}
          sx={{ textTransform: 'none', mt: 0.5 }}
        >
          Teoría Completa
        </Button>
      </Stack>

      {/* Búsquedas Básicas */}
      <Typography variant="h6" sx={{ mb: 2, color: 'text.secondary', fontWeight: 'bold' }}>
        Búsquedas Básicas y Hashing
      </Typography>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' },
          gap: 3,
          mb: 5,
        }}
      >
        {TEMAS_PRINCIPALES.map(tema => (
          <Card
            key={tema.id}
            sx={{
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              transition: 'all 0.25s cubic-bezier(0.4,0,0.2,1)',
              '&:hover': {
                transform: 'translateY(-6px)',
                boxShadow: 'var(--shadow-lg)',
              },
            }}
          >
            <CardActionArea
              onClick={() => onSeleccionar(tema.id)}
              sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', alignItems: 'stretch', p: 0 }}
            >
              {/* Banner de color */}
              <Box
                sx={{
                  bgcolor: tema.color,
                  p: 3,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderRadius: '10px 10px 0 0',
                }}
              >
                <Box sx={{ color: '#fff' }}>{tema.icon}</Box>
                <Chip
                  label={tema.complejidad}
                  size="small"
                  sx={{
                    bgcolor: 'rgba(255,255,255,0.2)',
                    color: '#fff',
                    fontFamily: 'var(--font-mono)',
                    fontWeight: 700,
                    fontSize: 13,
                  }}
                />
              </Box>

              <CardContent sx={{ flexGrow: 1, p: 3 }}>
                <Typography variant="h6" sx={{ fontFamily: 'var(--font-title)', color: 'primary.main', mb: 0.25 }}>
                  {tema.titulo}
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5, fontStyle: 'italic' }}>
                  {tema.subtitulo}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  {tema.descripcion}
                </Typography>

                {tema.detalles && (
                  <Stack spacing={0.5} sx={{ pt: 1, borderTop: '1px dashed', borderColor: 'divider' }}>
                    {tema.detalles.map((det, idx) => (
                      <Typography key={idx} variant="caption" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        • {det}
                      </Typography>
                    ))}
                  </Stack>
                )}
              </CardContent>
            </CardActionArea>

            {/* Botón entrar */}
            <Box sx={{ px: 3, pb: 3 }}>
              <Button
                fullWidth
                variant="contained"
                onClick={() => onSeleccionar(tema.id)}
                sx={{
                  bgcolor: tema.color,
                  '&:hover': { bgcolor: tema.color, opacity: 0.9 },
                  color: '#fff',
                  textTransform: 'none',
                  fontWeight: 700,
                }}
              >
                Explorar →
              </Button>
            </Box>
          </Card>
        ))}
      </Box>

      {/* Búsquedas por Residuos */}
      <Typography variant="h6" sx={{ mb: 2, color: 'text.secondary', fontWeight: 'bold' }}>
        Búsquedas por Residuos
      </Typography>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' },
          gap: 3,
        }}
      >
        {TEMAS_RESIDUOS.map(tema => (
          <Card
            key={tema.id}
            sx={{
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              transition: 'all 0.25s cubic-bezier(0.4,0,0.2,1)',
              '&:hover': {
                transform: 'translateY(-6px)',
                boxShadow: 'var(--shadow-lg)',
              },
            }}
          >
            <CardActionArea
              onClick={() => onSeleccionar(tema.id)}
              sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', alignItems: 'stretch', p: 0 }}
            >
              <Box
                sx={{
                  bgcolor: tema.color,
                  p: 3,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderRadius: '10px 10px 0 0',
                }}
              >
                <Box sx={{ color: '#fff' }}>{tema.icon}</Box>
                <Chip
                  label={tema.complejidad}
                  size="small"
                  sx={{
                    bgcolor: 'rgba(255,255,255,0.2)',
                    color: '#fff',
                    fontFamily: 'var(--font-mono)',
                    fontWeight: 700,
                    fontSize: 13,
                  }}
                />
              </Box>

              <CardContent sx={{ flexGrow: 1, p: 3 }}>
                <Typography variant="h6" sx={{ fontFamily: 'var(--font-title)', color: 'primary.main', mb: 0.25 }}>
                  {tema.titulo}
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5, fontStyle: 'italic' }}>
                  {tema.subtitulo}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  {tema.descripcion}
                </Typography>

                {tema.detalles && (
                  <Stack spacing={0.5} sx={{ pt: 1, borderTop: '1px dashed', borderColor: 'divider' }}>
                    {tema.detalles.map((det, idx) => (
                      <Typography key={idx} variant="caption" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        • {det}
                      </Typography>
                    ))}
                  </Stack>
                )}
              </CardContent>
            </CardActionArea>

            <Box sx={{ px: 3, pb: 3 }}>
              <Button
                fullWidth
                variant="contained"
                onClick={() => onSeleccionar(tema.id)}
                sx={{
                  bgcolor: tema.color,
                  '&:hover': { bgcolor: tema.color, opacity: 0.9 },
                  color: '#fff',
                  textTransform: 'none',
                  fontWeight: 700,
                }}
              >
                Explorar →
              </Button>
            </Box>
          </Card>
        ))}
      </Box>
    </Container>
  )
}
