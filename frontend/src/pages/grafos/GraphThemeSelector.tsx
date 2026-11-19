/**
 * GraphThemeSelector — selector de temas del Módulo de Grafos.
 * Mismo patrón visual que SearchThemeSelector (Búsquedas Internas).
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
import CallMergeIcon from '@mui/icons-material/CallMerge'
import RouteIcon from '@mui/icons-material/Route'
import PaletteIcon from '@mui/icons-material/Palette'
import GridOnIcon from '@mui/icons-material/GridOn'
import JoinInnerIcon from '@mui/icons-material/JoinInner'
import ParkIcon from '@mui/icons-material/Park'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'

export type TemaGrafo =
  | 'operaciones'
  | 'algoritmos'
  | 'coloreado'
  | 'matrices'
  | 'conjuntos'
  | 'arboles'

interface Props {
  onSeleccionar: (tema: TemaGrafo) => void
  onVolver: () => void
}

const TEMAS: {
  id: TemaGrafo
  titulo: string
  subtitulo: string
  icon: React.ReactNode
  color: string
  disponible: boolean
}[] = [
  { id: 'operaciones', titulo: 'Operaciones', subtitulo: 'Un grafo y dos grafos', icon: <CallMergeIcon sx={{ fontSize: 34 }} />, color: '#1E2761', disponible: true },
  { id: 'algoritmos', titulo: 'Algoritmos', subtitulo: 'Ordinal, Bellman, Dijkstra, Floyd', icon: <RouteIcon sx={{ fontSize: 34 }} />, color: '#00C2A8', disponible: true },
  { id: 'coloreado', titulo: 'Coloreado', subtitulo: 'Vértices y aristas', icon: <PaletteIcon sx={{ fontSize: 34 }} />, color: '#141A47', disponible: true },
  { id: 'matrices', titulo: 'Matrices', subtitulo: 'Incidencia, distancias y circuitos', icon: <GridOnIcon sx={{ fontSize: 34 }} />, color: '#6c5ce7', disponible: true },
  { id: 'conjuntos', titulo: 'Conjuntos', subtitulo: 'Dominancia, independencia y pareamiento', icon: <JoinInnerIcon sx={{ fontSize: 34 }} />, color: '#0984e3', disponible: true },
  { id: 'arboles', titulo: 'Árboles como grafos', subtitulo: 'Centro, expansión mínima y distancia', icon: <ParkIcon sx={{ fontSize: 34 }} />, color: '#d63031', disponible: true },
]

export const GraphThemeSelector: React.FC<Props> = ({ onSeleccionar, onVolver }) => {
  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Stack direction="row" spacing={2} sx={{ alignItems: 'center', mb: 2.5 }}>
        <Button
          variant="outlined"
          size="small"
          startIcon={<ArrowBackIcon />}
          onClick={onVolver}
          sx={{ textTransform: 'none', fontWeight: 600 }}
        >
          Volver al Inicio
        </Button>
      </Stack>

      <Box sx={{ mb: 5 }}>
        <Typography variant="h4" sx={{ fontFamily: 'var(--font-title)', color: 'primary.main', mb: 0.5 }}>
          Módulo de Grafos
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Selecciona el tema que deseas explorar y visualizar de forma interactiva.
        </Typography>
      </Box>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' },
          gap: 3,
        }}
      >
        {TEMAS.map((tema) => (
          <Card
            key={tema.id}
            sx={{
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              opacity: tema.disponible ? 1 : 0.6,
              transition: 'all 0.25s cubic-bezier(0.4,0,0.2,1)',
              '&:hover': tema.disponible
                ? { transform: 'translateY(-6px)', boxShadow: 'var(--shadow-lg)' }
                : {},
            }}
          >
            <CardActionArea
              onClick={() => tema.disponible && onSeleccionar(tema.id)}
              disabled={!tema.disponible}
              sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', alignItems: 'stretch', p: 0 }}
            >
              <CardContent sx={{ flexGrow: 1, p: 3 }}>
                <Stack direction="row" spacing={2} sx={{ alignItems: 'center', mb: 1 }}>
                  <Box
                    sx={{
                      width: 52,
                      height: 52,
                      borderRadius: '50%',
                      bgcolor: tema.color,
                      color: (theme) => theme.palette.getContrastText(tema.color),
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {tema.icon}
                  </Box>
                  <Box>
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                      <Typography variant="h6" sx={{ fontFamily: 'var(--font-title)', color: 'primary.main' }}>
                        {tema.titulo}
                      </Typography>
                      {!tema.disponible && <Chip label="Próximamente" size="small" />}
                    </Stack>
                    <Typography variant="caption" color="text.secondary">
                      {tema.subtitulo}
                    </Typography>
                  </Box>
                </Stack>
              </CardContent>
            </CardActionArea>

            <Box sx={{ px: 3, pb: 3 }}>
              <Button
                fullWidth
                variant="contained"
                disabled={!tema.disponible}
                onClick={() => tema.disponible && onSeleccionar(tema.id)}
                sx={{
                  bgcolor: tema.color,
                  '&:hover': { bgcolor: tema.color, opacity: 0.9 },
                  color: (theme) => theme.palette.getContrastText(tema.color),
                  textTransform: 'none',
                  fontWeight: 700,
                }}
              >
                {tema.disponible ? 'Explorar →' : 'No disponible'}
              </Button>
            </Box>
          </Card>
        ))}
      </Box>
    </Container>
  )
}

export default GraphThemeSelector
