import { createTheme, type ThemeOptions } from '@mui/material/styles'

// Paleta definida en docs/05-diseño-ui.md y index.css
const baseThemeOptions = (mode: 'light' | 'dark'): ThemeOptions => {
  const isDark = mode === 'dark'
  
  return {
    palette: {
      mode,
      primary: {
        main: isDark ? '#CADCFC' : '#1E2761', // Ice Blue en oscuro (alto contraste), Navy en claro
        dark: isDark ? '#FFFFFF' : '#141A47',
        light: isDark ? '#E8ECF8' : '#3B479D',
        contrastText: isDark ? '#141A47' : '#FFFFFF',
      },
      secondary: {
        main: '#00C2A8', // Teal (acento)
        contrastText: '#141A47',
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
      action: {
        hover: isDark ? 'rgba(202, 220, 252, 0.12)' : 'rgba(30, 39, 97, 0.05)',
        selected: isDark ? 'rgba(202, 220, 252, 0.2)' : 'rgba(30, 39, 97, 0.1)',
      },
      divider: isDark ? 'rgba(202, 220, 252, 0.2)' : '#CADCFC',
    },
    typography: {
      fontFamily: 'Calibri, Segoe UI, system-ui, sans-serif',
      h1: { fontFamily: 'Cambria, Georgia, serif', fontWeight: 700, color: isDark ? '#FFFFFF' : '#1E2761' },
      h2: { fontFamily: 'Cambria, Georgia, serif', fontWeight: 700, color: isDark ? '#FFFFFF' : '#1E2761' },
      h3: { fontFamily: 'Cambria, Georgia, serif', fontWeight: 700, color: isDark ? '#FFFFFF' : '#1E2761' },
      h4: { fontFamily: 'Cambria, Georgia, serif', fontWeight: 700, color: isDark ? '#FFFFFF' : '#1E2761' },
      h5: { fontFamily: 'Cambria, Georgia, serif', fontWeight: 700, color: isDark ? '#FFFFFF' : '#1E2761' },
      h6: { fontFamily: 'Cambria, Georgia, serif', fontWeight: 700, color: isDark ? '#FFFFFF' : '#1E2761' },
      body1: { fontFamily: 'Calibri, Segoe UI, system-ui, sans-serif' },
      body2: { fontFamily: 'Calibri, Segoe UI, system-ui, sans-serif' },
      button: { fontFamily: 'Calibri, Segoe UI, system-ui, sans-serif', textTransform: 'none', fontWeight: 600 },
    },
    shape: {
      borderRadius: 10,
    },
    components: {
      MuiCard: {
        styleOverrides: {
          root: {
            backgroundImage: 'none',
            boxShadow: isDark ? '0 4px 16px rgba(0,0,0,0.4)' : '0 3px 8px rgba(26,26,46,0.08)',
            border: `1px solid ${isDark ? 'rgba(202, 220, 252, 0.2)' : '#CADCFC'}`,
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
              boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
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
      MuiAlert: {
        styleOverrides: {
          root: {
            borderRadius: 10,
          },
          colorInfo: {
            backgroundColor: isDark ? 'rgba(202, 220, 252, 0.15)' : 'rgba(30, 39, 97, 0.08)',
            color: isDark ? '#FFFFFF' : '#1E2761',
            border: `1px solid ${isDark ? 'rgba(202, 220, 252, 0.3)' : 'rgba(30, 39, 97, 0.2)'}`,
            '& .MuiAlert-icon': {
              color: isDark ? '#CADCFC' : '#1E2761',
            },
          },
          colorWarning: {
            backgroundColor: isDark ? 'rgba(245, 166, 35, 0.2)' : 'rgba(245, 166, 35, 0.1)',
            color: isDark ? '#F5A623' : '#B7791F',
            border: `1px solid ${isDark ? 'rgba(245, 166, 35, 0.4)' : 'rgba(245, 166, 35, 0.3)'}`,
          },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            '& .MuiOutlinedInput-notchedOutline': {
              borderColor: isDark ? 'rgba(202, 220, 252, 0.3)' : 'rgba(30, 39, 97, 0.2)',
            },
            '&:hover .MuiOutlinedInput-notchedOutline': {
              borderColor: isDark ? '#CADCFC' : '#1E2761',
            },
            '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
              borderColor: isDark ? '#00C2A8' : '#1E2761',
            },
          },
        },
      },
      MuiInputLabel: {
        styleOverrides: {
          root: {
            color: isDark ? '#CADCFC' : '#6B7280',
            '&.Mui-focused': {
              color: isDark ? '#00C2A8' : '#1E2761',
            },
          },
        },
      },
      MuiIconButton: {
        styleOverrides: {
          root: {
            color: isDark ? '#CADCFC' : '#1E2761',
          },
        },
      },
    },
  }
}

export const lightTheme = createTheme(baseThemeOptions('light'))
export const darkTheme = createTheme(baseThemeOptions('dark'))
