import { createTheme } from '@mui/material/styles'

// Paleta definida en docs/05-diseño-ui.md
export const theme = createTheme({
  palette: {
    primary: { main: '#1E2761' }, // Navy
    secondary: { main: '#00C2A8' }, // Teal (acento)
    background: { default: '#F4F7FC', paper: '#FFFFFF' }, // Ice Background
    text: { primary: '#20263B', secondary: '#6B7280' },
    success: { main: '#2ECC71' },
    warning: { main: '#F5A623' },
    error: { main: '#E74C3C' },
  },
  typography: {
    fontFamily: 'Calibri, Segoe UI, system-ui, sans-serif',
    h1: { fontFamily: 'Cambria, Georgia, serif', fontWeight: 700 },
    h2: { fontFamily: 'Cambria, Georgia, serif', fontWeight: 700 },
    h6: { fontFamily: 'Cambria, Georgia, serif', fontWeight: 700 },
  },
  shape: { borderRadius: 10 },
  components: {
    MuiCard: {
      styleOverrides: {
        root: { boxShadow: '0 3px 8px rgba(26,26,46,0.18)' },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: { textTransform: 'none', fontWeight: 600 },
      },
    },
  },
})