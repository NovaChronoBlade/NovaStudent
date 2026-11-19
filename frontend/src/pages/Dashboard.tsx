import React from 'react'
import {
  Box,
  Card,
  CardContent,
  Container,
  Grid,
  Typography,
  CardActionArea,
  Stack,
  Button,
} from '@mui/material'
import SearchIcon from '@mui/icons-material/Search'
import AccountTreeIcon from '@mui/icons-material/AccountTree'
import LayersIcon from '@mui/icons-material/Layers'

type ModuloActivo = 'dashboard' | 'busqueda' | 'grafos' | 'huffman'

interface DashboardProps {
  onSelectModulo: (modulo: ModuloActivo) => void
}

export const Dashboard: React.FC<DashboardProps> = ({ onSelectModulo }) => {
  return (
    <Container maxWidth="lg" sx={{ py: 6 }}>
      {/* Encabezado del Dashboard */}
      <Box sx={{ textAlign: 'center', mb: 8 }}>
        <Typography
          variant="h2"
          sx={{
            fontFamily: 'var(--font-title)',
            color: 'primary.main',
            fontSize: '42px',
            fontWeight: 800,
            mb: 2,
          }}
        >
           Ciencias II
        </Typography>
        <Typography
          variant="body1"
          sx={{
            color: 'text.secondary',
            maxWidth: 600,
            mx: 'auto',
            fontSize: '18px',
          }}
        >
          Plataforma educativa para la visualización interactiva de estructuras de datos y algoritmos en tiempo real.
        </Typography>
      </Box>

      {/* Grid de Módulos */}
      <Grid container spacing={4} sx={{ justifyContent: 'center' }}>
        {/* Módulo Búsqueda y Hashing */}
        <Grid size={{ xs: 12, md: 4 }}>
          <Card
            sx={{
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              p: 2,
              '&:hover': {
                transform: 'translateY(-4px)',
                boxShadow: 'var(--shadow-lg)',
              },
            }}
          >
            <CardActionArea onClick={() => onSelectModulo('busqueda')} sx={{ p: 2 }}>
              <CardContent sx={{ p: 0 }}>
                <Stack direction="row" spacing={2} sx={{ alignItems: 'center', mb: 3 }}>
                  <Box
                    sx={{
                      width: 56,
                      height: 56,
                      borderRadius: '50%',
                      bgcolor: 'secondary.main',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'secondary.contrastText',
                    }}
                  >
                    <SearchIcon sx={{ fontSize: 32 }} />
                  </Box>
                  <Typography variant="h5" color="primary.main" sx={{ fontWeight: 700 }}>
                    Búsquedas 
                  </Typography>
                </Stack>

              </CardContent>
            </CardActionArea>
            <Box sx={{ p: 2, pt: 0 }}>
              <Button
                variant="contained"
                color="secondary"
                fullWidth
                onClick={() => onSelectModulo('busqueda')}
                sx={{ textTransform: 'none', fontWeight: 600 }}
              >
                Ingresar
              </Button>
            </Box>
          </Card>
        </Grid>

        {/* Módulo Grafos (Kruskal) */}
        <Grid size={{ xs: 12, md: 4 }}>
          <Card
            sx={{
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              p: 2,
              '&:hover': {
                transform: 'translateY(-4px)',
                boxShadow: 'var(--shadow-lg)',
              },
            }}
          >
            <CardActionArea onClick={() => onSelectModulo('grafos')} sx={{ p: 2 }}>
              <CardContent sx={{ p: 0 }}>
                <Stack direction="row" spacing={2} sx={{ alignItems: 'center', mb: 3 }}>
                  <Box
                    sx={{
                      width: 56,
                      height: 56,
                      borderRadius: '50%',
                      bgcolor: 'primary.main',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'primary.contrastText',
                    }}
                  >
                    <AccountTreeIcon sx={{ fontSize: 32 }} />
                  </Box>
                  <Typography variant="h5" color="primary.main" sx={{ fontWeight: 700 }}>
                    Grafos
                  </Typography>
                </Stack>
              </CardContent>
            </CardActionArea>
            <Box sx={{ p: 2, pt: 0 }}>
              <Button
                variant="contained"
                color="primary"
                fullWidth
                onClick={() => onSelectModulo('grafos')}
                sx={{ textTransform: 'none', fontWeight: 600 }}
              >
                Ingresar
              </Button>
            </Box>
          </Card>
        </Grid>

      </Grid>

      {/* Características del Sistema */}
      <Box sx={{ mt: 10, textAlign: 'center' }}>
        <Typography variant="h6" color="primary.main" sx={{ mb: 3, fontWeight: 700 }}>
          Características del Entorno
        </Typography>
        <Grid container spacing={3} sx={{ justifyContent: 'center' }}>
          <Grid size={{ xs: 12, sm: 4 }}>
            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', justifyContent: 'center' }}>
              <LayersIcon color="secondary" />
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                Modo Offline
              </Typography>
            </Stack>
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', justifyContent: 'center' }}>
              <LayersIcon color="secondary" />
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                Persistencia Local Dual
              </Typography>
            </Stack>
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', justifyContent: 'center' }}>
              <LayersIcon color="secondary" />
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                Diseño Adaptativo Premium
              </Typography>
            </Stack>
          </Grid>
        </Grid>
      </Box>
    </Container>
  )
}
export default Dashboard
