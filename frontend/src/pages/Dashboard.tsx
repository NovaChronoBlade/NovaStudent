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
import ForestIcon from '@mui/icons-material/Forest'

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
          NovaStudent Pro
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
                      color: '#ffffff',
                    }}
                  >
                    <SearchIcon sx={{ fontSize: 32 }} />
                  </Box>
                  <Typography variant="h5" color="primary.main" sx={{ fontWeight: 700 }}>
                    Búsquedas Internas
                  </Typography>
                </Stack>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  Visualización interactiva de Búsqueda Lineal, Búsqueda Binaria y Transformación de Claves (Funciones Hash: Mod, Cuadrado, Plegamiento, Truncamiento; y Colisiones: Prueba Lineal, Cuadrática, Doble Hash y Arreglos Anidados).
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
                  ✓ Búsqueda Lineal y Binaria
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
                  ✓ Hashing / Transformación de Claves
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                  ✓ Solución de colisiones y pseudocódigo
                </Typography>
              </CardContent>
            </CardActionArea>
            <Box sx={{ p: 2, pt: 0 }}>
              <Button
                variant="contained"
                color="secondary"
                fullWidth
                onClick={() => onSelectModulo('busqueda')}
                sx={{ color: '#fff', textTransform: 'none', fontWeight: 600 }}
              >
                Ingresar al Módulo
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
                      color: '#ffffff',
                    }}
                  >
                    <AccountTreeIcon sx={{ fontSize: 32 }} />
                  </Box>
                  <Typography variant="h5" color="primary.main" sx={{ fontWeight: 700 }}>
                    Módulo de Grafos
                  </Typography>
                </Stack>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  Visualiza algoritmos en grafos interactivos. Experimenta con el Árbol de Expansión Mínima (Kruskal) y arrastra los nodos libremente.
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
                  ✓ Layout automático con Dagre
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
                  ✓ Grafo interactivo arrastrable
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                  ✓ Simulación paso a paso con reproductor
                </Typography>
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
                Ingresar al Módulo
              </Button>
            </Box>
          </Card>
        </Grid>

        {/* Módulo Huffman */}
        <Grid size={{ xs: 12, md: 4 }}>
          <Card
            sx={{
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              p: 2,
              border: '2px solid',
              borderColor: 'secondary.main',
              '&:hover': {
                transform: 'translateY(-4px)',
                boxShadow: 'var(--shadow-lg)',
              },
            }}
          >
            <CardActionArea onClick={() => onSelectModulo('huffman')} sx={{ p: 2 }}>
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
                      color: '#ffffff',
                    }}
                  >
                    <ForestIcon sx={{ fontSize: 32 }} />
                  </Box>
                  <Typography variant="h5" color="primary.main" sx={{ fontWeight: 700 }}>
                    Árboles de Huffman
                  </Typography>
                </Stack>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  Visualiza paso a paso el proceso de codificación de Huffman: tabla de frecuencias, combinación de nodos, árbol binario y métricas de compresión.
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
                  ✓ Tabla de frecuencias y probabilidades
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
                  ✓ Proceso de fusión paso a paso
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                  ✓ Árbol visual interactivo + códigos binarios
                </Typography>
              </CardContent>
            </CardActionArea>
            <Box sx={{ p: 2, pt: 0 }}>
              <Button
                variant="contained"
                color="secondary"
                fullWidth
                onClick={() => onSelectModulo('huffman')}
                sx={{ color: '#fff', textTransform: 'none', fontWeight: 600 }}
              >
                Ingresar al Módulo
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
