import React from 'react'
import { Box, Typography } from '@mui/material'

interface LineaCodigo {
  numero: number
  texto: string
  sangria: number // cantidad de espacios o tabs
}

interface CodePanelProps {
  titulo: string
  lineas: LineaCodigo[]
  lineaActiva?: number
}

export const CodePanel: React.FC<CodePanelProps> = ({ titulo, lineas, lineaActiva }) => {
  return (
    <Box
      sx={{
        bgcolor: 'background.paper',
        borderRadius: 2,
        border: '1px solid',
        borderColor: 'divider',
        overflow: 'hidden',
        boxShadow: 'var(--shadow-sm)',
        transition: 'var(--transition-smooth)',
        '&:hover': {
          boxShadow: 'var(--shadow-md)',
        },
      }}
    >
      {/* Cabecera del panel */}
      <Box
        sx={{
          bgcolor: 'primary.main',
          px: 2,
          py: 1,
          borderBottom: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Typography
          variant="subtitle2"
          sx={{
            fontFamily: 'var(--font-title)',
            color: '#ffffff',
            fontWeight: 600,
          }}
        >
          {titulo}
        </Typography>
      </Box>

      {/* Contenido del Código */}
      <Box
        sx={{
          p: 2,
          bgcolor: (theme) => (theme.palette.mode === 'dark' ? 'rgba(20, 26, 71, 0.2)' : 'rgba(244, 247, 252, 0.5)'),
          overflowX: 'auto',
        }}
      >
        <Box
          component="pre"
          sx={{
            m: 0,
            p: 0,
            backgroundColor: 'transparent',
            borderRadius: 0,
            fontFamily: 'var(--font-mono)',
            fontSize: '13px',
            lineHeight: 1.6,
          }}
        >
          {lineas.map((linea) => {
            const esActiva = linea.numero === lineaActiva
            return (
              <Box
                key={linea.numero}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  px: 1,
                  py: 0.25,
                  borderRadius: '4px',
                  backgroundColor: esActiva ? 'secondary.main' : 'transparent',
                  color: esActiva ? '#ffffff' : 'text.primary',
                  fontWeight: esActiva ? 600 : 'normal',
                  transition: 'background-color 0.2s ease, color 0.2s ease',
                  '&:hover': {
                    bgcolor: esActiva ? 'secondary.main' : 'action.hover',
                  },
                }}
              >
                {/* Número de línea */}
                <Typography
                  variant="caption"
                  sx={{
                    fontFamily: 'var(--font-mono)',
                    width: 24,
                    color: esActiva ? 'rgba(255,255,255,0.8)' : 'text.secondary',
                    textAlign: 'right',
                    mr: 2,
                    userSelect: 'none',
                  }}
                >
                  {linea.numero}
                </Typography>
                {/* Texto del pseudocódigo */}
                <Box
                  component="span"
                  sx={{
                    pl: linea.sangria * 2,
                    whiteSpace: 'pre',
                  }}
                >
                  {linea.texto}
                </Box>
              </Box>
            )
          })}
        </Box>
      </Box>
    </Box>
  )
}
