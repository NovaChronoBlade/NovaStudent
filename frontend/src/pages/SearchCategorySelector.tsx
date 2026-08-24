/**
 * SearchCategorySelector — Pantalla intermedia del Módulo de Búsquedas.
 * Permite al usuario elegir entre:
 *   1. Búsquedas Internas (en memoria principal / RAM)
 *   2. Búsquedas Externas (en memoria secundaria / Disco y Archivos)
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
  Grid,
  Stack,
  Typography,
} from '@mui/material'
import MemoryIcon from '@mui/icons-material/Memory'
import StorageIcon from '@mui/icons-material/Storage'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import SpeedIcon from '@mui/icons-material/Speed'
import LayersIcon from '@mui/icons-material/Layers'

export type CategoriaBusqueda = 'internas' | 'externas'

interface SearchCategorySelectorProps {
  onSeleccionarCategoria: (cat: CategoriaBusqueda) => void
  onVolverAlDashboard: () => void
}

export const SearchCategorySelector: React.FC<SearchCategorySelectorProps> = ({
  onSeleccionarCategoria,
  onVolverAlDashboard,
}) => {
  return (
    <Container maxWidth="lg" sx={{ py: 5 }}>
      {/* Botón superior de regreso y título */}
      <Stack direction="row" spacing={2} sx={{ alignItems: 'center', mb: 3 }}>
        <Button
          variant="outlined"
          size="small"
          startIcon={<ArrowBackIcon />}
          onClick={onVolverAlDashboard}
          sx={{ textTransform: 'none', fontWeight: 600 }}
        >
          Volver al Inicio
        </Button>
      </Stack>

      {/* Encabezado de la página */}
      <Box sx={{ textAlign: 'center', mb: 6 }}>
        <Typography
          variant="h3"
          sx={{
            fontFamily: 'var(--font-title)',
            color: 'primary.main',
            fontWeight: 800,
            mb: 1.5,
          }}
        >
          Módulo de Búsquedas
        </Typography>
        <Typography
          variant="body1"
          color="text.secondary"
          sx={{ maxWidth: 680, mx: 'auto', fontSize: '17px' }}
        >
          Selecciona el entorno de almacenamiento para explorar y visualizar paso a paso los algoritmos de búsqueda.
        </Typography>
      </Box>

      {/* Tarjetas de Selección: Búsquedas Internas vs Búsquedas Externas */}
      <Grid container spacing={4} sx={{ justifyContent: 'center', alignItems: 'stretch' }}>
        
        {/* Tarjeta 1: Búsquedas Internas */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card
            sx={{
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
              borderWidth: 2,
              '&:hover': {
                transform: 'translateY(-6px)',
                boxShadow: 'var(--shadow-lg)',
                borderColor: 'secondary.main',
              },
            }}
          >
            <CardActionArea
              onClick={() => onSeleccionarCategoria('internas')}
              sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', alignItems: 'stretch', p: 0 }}
            >
              {/* Header con gradiente/color */}
              <Box
                sx={{
                  bgcolor: 'primary.main',
                  color: '#ffffff',
                  p: 3.5,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                  <Box
                    sx={{
                      width: 52,
                      height: 52,
                      borderRadius: '50%',
                      bgcolor: 'rgba(255, 255, 255, 0.15)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <MemoryIcon sx={{ fontSize: 32, color: '#00C2A8' }} />
                  </Box>
                  <Box>
                    <Typography variant="h5" sx={{ fontFamily: 'var(--font-title)', fontWeight: 700, color: '#ffffff' }}>
                      Búsquedas Internas
                    </Typography>

                  </Box>
                </Stack>

              </Box>


            </CardActionArea>

            <Box sx={{ p: 3, pt: 3}}>
              <Button
                variant="contained"
                color="secondary"
                fullWidth
                size="large"
                onClick={() => onSeleccionarCategoria('internas')}
                sx={{
                  color: '#ffffff',
                  fontWeight: 700,
                  py: 1.2,
                  textTransform: 'none',
                  fontSize: '16px',
                }}
              >
                Ingresar
              </Button>
            </Box>
          </Card>
        </Grid>

        {/* Tarjeta 2: Búsquedas Externas */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card
            sx={{
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
              borderWidth: 2,
              '&:hover': {
                transform: 'translateY(-6px)',
                boxShadow: 'var(--shadow-lg)',
                borderColor: 'primary.main',
              },
            }}
          >
            <CardActionArea
              onClick={() => onSeleccionarCategoria('externas')}
              sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', alignItems: 'stretch', p: 0 }}
            >
              {/* Header con gradiente/color */}
              <Box
                sx={{
                  bgcolor: '#141A47',
                  color: '#ffffff',
                  p: 3.5,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                  <Box
                    sx={{
                      width: 52,
                      height: 52,
                      borderRadius: '50%',
                      bgcolor: 'rgba(255, 255, 255, 0.15)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <StorageIcon sx={{ fontSize: 32, color: '#CADCFC' }} />
                  </Box>
                  <Box>
                    <Typography variant="h5" sx={{ fontFamily: 'var(--font-title)', fontWeight: 700, color: '#ffffff' }}>
                      Búsquedas Externas
                    </Typography>

                  </Box>
                </Stack>
              </Box>
            </CardActionArea>

            <Box sx={{ p: 3, pt: 3 }}>
              <Button
                variant="contained"
                color="primary"
                fullWidth
                size="large"
                onClick={() => onSeleccionarCategoria('externas')}
                sx={{
                  fontWeight: 700,
                  py: 1.2,
                  textTransform: 'none',
                  fontSize: '16px',
                }}
              >
                Ingresar
              </Button>
            </Box>
          </Card>
        </Grid>

      </Grid>
    </Container>
  )
}
