import { Box, Tooltip } from '@mui/material'
import type { ModoNombre } from './siguienteNombre'

export function NombreVertices({ modo, onChange }: {
  modo: ModoNombre
  onChange: (modo: ModoNombre) => void
}) {
  const letras = modo === 'letras'
  const titulo = letras ? 'Letras · Cambiar a números' : 'Números · Cambiar a letras'

  return (
    <Tooltip title={titulo} placement="right">
      <Box
        component="button"
        type="button"
        aria-label={titulo}
        onClick={() => onChange(letras ? 'numeros' : 'letras')}
        sx={{
          position: 'absolute',
          bottom: 48,
          left: 10,
          zIndex: 6,
          width: 32,
          height: 32,
          borderRadius: 1,
          border: '1px solid',
          borderColor: 'divider',
          bgcolor: 'background.paper',
          color: 'text.primary',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 16,
          fontWeight: 700,
          cursor: 'pointer',
        }}
      >
        {letras ? 'a' : '1'}
      </Box>
    </Tooltip>
  )
}
