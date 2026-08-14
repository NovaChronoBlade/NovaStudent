import { createTheme, type ThemeOptions } from '@mui/material/styles'

// Paleta definida en docs/05-diseño-ui.md y index.css
const baseThemeOptions = (mode: 'light' | 'dark'): ThemeOptions => {
  const isDark = mode === 'dark'
  
  return {
    palette: {
      mode,
      primary: {
        main: '#1E2761', // Navy
        dark: '#141A47', // Navy Dark
      },
      secondary: {
        main: '#00C2A8', // Teal (acento)
      },
      background: {
        default: isDark ? '#141A47' : '#F4F7FC', // Navy Oscuro en oscuro, Ice Background en claro
        paper: isDark ? '#1E2761' : '#FFFFFF',   // Navy en oscuro, Blanco en claro
      },
      text: {
        primary: isDark ? '#FFFFFF' : '#20263B',
        secondary: isDark ? '#CADCFC' : '#6B7280', // Ice Blue en oscuro, Muted en claro
      },
      success: {
        main: '#2ECC71',
      },
      warning: {
        main: '#F5A623', // Ámbar
      },
      error: {
        main: '#E74C3C', // Rojo
      },
    },
    typography: {
      fontFamily: 'Calibri, Segoe UI, system-ui, sans-serif',
      h1: {
        fontFamily: 'Cambria, Georgia, serif',
        fontWeight: 700,
        color: isDark ? '#FFFFFF' : '#1E2761',
      },
      h2: {
        fontFamily: 'Cambria, Georgia, serif',
        fontWeight: 700,
        color: isDark ? '#FFFFFF' : '#1E2761',
      },
      h3: {
        fontFamily: 'Cambria, Georgia, serif',
        fontWeight: 700,
        color: isDark ? '#FFFFFF' : '#1E2761',
      },
      h4: {
        fontFamily: 'Cambria, Georgia, serif',
        fontWeight: 700,
        color: isDark ? '#FFFFFF' : '#1E2761',
      },
      h5: {
        fontFamily: 'Cambria, Georgia, serif',
        fontWeight: 700,
        color: isDark ? '#FFFFFF' : '#1E2761',
      },
      h6: {
        fontFamily: 'Cambria, Georgia, serif',
        fontWeight: 700,
        color: isDark ? '#FFFFFF' : '#1E2761',
      },
      body1: {
        fontFamily: 'Calibri, Segoe UI, system-ui, sans-serif',
      },
      body2: {
        fontFamily: 'Calibri, Segoe UI, system-ui, sans-serif',
      },
      button: {
        fontFamily: 'Calibri, Segoe UI, system-ui, sans-serif',
        textTransform: 'none',
        fontWeight: 600,
      },
    },
    shape: {
      borderRadius: 10,
    },
    components: {
      MuiCard: {
        styleOverrides: {
          root: {
            backgroundImage: 'none', // Desactiva overlays de MUI en modo oscuro
            boxShadow: isDark 
              ? '0 4px 16px rgba(0,0,0,0.4)' 
              : '0 3px 8px rgba(26,26,46,0.08)',
            border: `1px solid ${isDark ? 'rgba(202, 220, 252, 0.15)' : '#CADCFC'}`,
            borderRadius: 10,
            transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
          },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: {
            borderRadius: 8,
            boxShadow: 'none',
            '&:hover': {
              boxShadow: '0 2px 4px rgba(20, 26, 71, 0.1)',
            },
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: 'none',
          },
        },
      },
    },
  }
}

export const lightTheme = createTheme(baseThemeOptions('light'))
export const darkTheme = createTheme(baseThemeOptions('dark'))
