import { useState, useEffect } from 'react'
import {
  ThemeProvider,
  CssBaseline,
  Box,
  Typography,
  AppBar,
  Toolbar,
  IconButton,
  Button,
  Container,
  Stack,
  Tooltip,
} from '@mui/material'
import Brightness4Icon from '@mui/icons-material/Brightness4'
import Brightness7Icon from '@mui/icons-material/Brightness7'
import HomeIcon from '@mui/icons-material/Home'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import { lightTheme, darkTheme } from './theme/theme'
import { Dashboard } from './pages/Dashboard'
import { SearchModule } from './pages/SearchModule'
import { GraphDemo } from './GraphDemo'
// import { HuffmanPage } from './huffman/HuffmanPage'

type ModuloActivo = 'dashboard' | 'busqueda' | 'grafos' | 'huffman'

function App() {
  const [moduloActivo, setModuloActivo] = useState<ModuloActivo>('dashboard')
  const [themeMode, setThemeMode] = useState<'light' | 'dark'>('light')

  // Efecto para sincronizar el modo oscuro con el atributo data-theme en el documento HTML
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', themeMode)
  }, [themeMode])

  const toggleThemeMode = () => {
    setThemeMode((prev) => (prev === 'light' ? 'dark' : 'light'))
  }

  const currentTheme = themeMode === 'light' ? lightTheme : darkTheme

  return (
    <ThemeProvider theme={currentTheme}>
      <CssBaseline />

      {/* Contenedor principal */}
      <Box
        sx={{
          minHeight: '100vh',
          bgcolor: 'background.default',
          color: 'text.primary',
          display: 'flex',
          flexDirection: 'column',
          transition: 'background-color 0.3s ease, color 0.3s ease',
        }}
      >
        {/* Navbar Superior */}
        <AppBar
          position="static"
          elevation={0}
          sx={{
            bgcolor: 'background.paper',
            borderBottom: '1px solid',
            borderColor: 'divider',
            transition: 'background-color 0.3s ease',
          }}
        >
          <Container maxWidth="lg">
            <Toolbar disableGutters sx={{ justifyContent: 'space-between' }}>
              
              {/* Logotipo y Título */}
              <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                {moduloActivo !== 'dashboard' && (
                  <Tooltip title="Volver al inicio">
                    <IconButton
                      onClick={() => setModuloActivo('dashboard')}
                      color="primary"
                      size="small"
                      sx={{
                        mr: 1,
                        bgcolor: 'action.hover',
                        '&:hover': {
                          bgcolor: 'action.selected',
                        },
                      }}
                    >
                      <ArrowBackIcon />
                    </IconButton>
                  </Tooltip>
                )}
                <Typography
                  variant="h5"
                  onClick={() => setModuloActivo('dashboard')}
                  sx={{
                    fontFamily: 'var(--font-title)',
                    fontWeight: 800,
                    cursor: 'pointer',
                    color: 'primary.main',
                    userSelect: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1,
                  }}
                >
                  NovaStudent <Box component="span" sx={{ fontSize: '14px', px: 1, py: 0.25, borderRadius: '4px', bgcolor: 'secondary.main', color: '#fff', fontWeight: 700 }}>PRO</Box>
                </Typography>
              </Stack>

              {/* Botones de navegación e interactividad */}
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                {moduloActivo !== 'dashboard' && (
                  <Button
                    variant="text"
                    color="primary"
                    startIcon={<HomeIcon />}
                    onClick={() => setModuloActivo('dashboard')}
                    sx={{ textTransform: 'none', fontWeight: 600, display: { xs: 'none', sm: 'inline-flex' } }}
                  >
                    Inicio
                  </Button>
                )}

                <Tooltip title={themeMode === 'light' ? 'Cambiar a Modo Oscuro' : 'Cambiar a Modo Claro'}>
                  <IconButton
                    onClick={toggleThemeMode}
                    color="primary"
                    sx={{
                      transition: 'transform 0.4s ease',
                      '&:hover': {
                        transform: 'rotate(45deg)',
                      },
                    }}
                  >
                    {themeMode === 'light' ? <Brightness4Icon /> : <Brightness7Icon />}
                  </IconButton>
                </Tooltip>
              </Stack>

            </Toolbar>
          </Container>
        </AppBar>

        {/* Contenido Principal de la Pantalla */}
        <Box sx={{ flexGrow: 1 }}>
          {moduloActivo === 'dashboard' && (
            <Dashboard onSelectModulo={setModuloActivo} />
          )}

          {moduloActivo === 'busqueda' && (
            <SearchModule onVolverAlInicio={() => setModuloActivo('dashboard')} />
          )}

          {moduloActivo === 'grafos' && (
            <Container maxWidth="lg">
              <Box sx={{ mb: 4 }}>
                <Typography variant="h4" sx={{ fontFamily: 'var(--font-title)', color: 'primary.main', mb: 1 }}>
                  Módulo de Grafos
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Simulación interactiva utilizando React Flow y dagre para la visualización del algoritmo de Kruskal.
                </Typography>
              </Box>
              <GraphDemo />
            </Container>
          )}

          {/* {moduloActivo === 'huffman' && (
            <HuffmanPage onVolver={() => setModuloActivo('dashboard')} />
          )} */}
        </Box>

        {/* Footer */}
        <Box
          component="footer"
          sx={{
            py: 3,
            px: 2,
            mt: 'auto',
            bgcolor: 'background.paper',
            borderTop: '1px solid',
            borderColor: 'divider',
            textAlign: 'center',
            transition: 'background-color 0.3s ease',
          }}
        >
          <Typography variant="caption" color="text.secondary">
            NovaStudent Pro © 2026 — Algoritmos y Estructuras de Datos. Desarrollado con Electron, React & TypeScript.
          </Typography>
        </Box>

      </Box>
    </ThemeProvider>
  )
}

export default App