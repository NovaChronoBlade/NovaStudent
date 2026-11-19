import React from 'react'
import {
  Box,
  Button,
  Card,
  CardActionArea,
  CardContent,
  Container,
  Stack,
  Typography,
} from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import HelpOutlinedIcon from '@mui/icons-material/HelpOutlined'

interface ExternalSearchViewProps {
  onVolver: () => void
  onSeleccionarMetodo: (id: string) => void
}

const METODOS_EXTERNOS = [
  {
    id: 'secuencial-externa',
    titulo: 'Búsqueda Secuencial Externa',
    color: '#1E2761',
  },
  {
    id: 'binaria-indexada',
    titulo: 'Búsqueda Binaria / Indexada',
    color: '#00C2A8',
  },
  {
    id: 'hashing-externo',
    titulo: 'Hashing Dinámico / Extensible',
    color: '#141A47',
  },
  {
    id: 'arboles-b',
    titulo: 'Árboles B y B+',
    color: '#6c5ce7',
  },
  {
    id: 'estructuras-dinamicas',
    titulo: 'Estructuras Dinámicas',
    color: '#d63031',
  },
]

export const ExternalSearchView: React.FC<ExternalSearchViewProps> = ({ onVolver, onSeleccionarMetodo }) => {
  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      {/* Botón superior de regreso a categorías */}
      <Stack direction="row" spacing={2} sx={{ alignItems: 'center', mb: 2.5 }}>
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

      {/* Header */}
      <Stack sx={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', mb: 5 }}>
        <Box>
          <Typography
            variant="h4"
            sx={{ fontFamily: 'var(--font-title)', color: 'primary.main', mb: 0.5 }}
          >
            Búsquedas Externas
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Selecciona la técnica de búsqueda que deseas explorar y visualizar paso a paso.
          </Typography>
        </Box>
        <Button
          variant="outlined"
          size="small"
          startIcon={<HelpOutlinedIcon />}
          onClick={() => {}} // Se puede conectar a un diálogo de teoría si lo hubiera
          sx={{ textTransform: 'none', mt: 0.5 }}
        >
          Teoría Completa
        </Button>
      </Stack>

      <Typography variant="h6" sx={{ mb: 2, color: 'text.secondary', fontWeight: 'bold' }}>
        Métodos de Búsqueda Externa
      </Typography>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)', lg: 'repeat(5, 1fr)' },
          gap: 3,
          mb: 5,
        }}
      >
        {METODOS_EXTERNOS.map((metodo) => (
          <Card
            key={metodo.id}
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
              onClick={() => onSeleccionarMetodo(metodo.id)}
              sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', alignItems: 'stretch', p: 0 }}
            >
              <CardContent sx={{ flexGrow: 1, p: 3 }}>
                <Typography variant="h6" sx={{ fontFamily: 'var(--font-title)', color: 'primary.main', mb: 0.25 }}>
                  {metodo.titulo}
                </Typography>
              </CardContent>
            </CardActionArea>

            <Box sx={{ px: 3, pb: 3 }}>
              <Button
                fullWidth
                variant="contained"
                onClick={() => onSeleccionarMetodo(metodo.id)}
                sx={{
                  bgcolor: metodo.color,
                  '&:hover': { bgcolor: metodo.color, opacity: 0.9 },
                  color: (theme) => theme.palette.getContrastText(metodo.color),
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
