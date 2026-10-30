import React, { useState } from 'react'
import {
  Box,
  Button,
  Container,
  Paper,
  Stack,
  Tab,
  Tabs,
  Typography,
} from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import LayersIcon from '@mui/icons-material/Layers'
import AccountTreeIcon from '@mui/icons-material/AccountTree'
import { TabUnNivel } from './TabUnNivel'
import { TabMultinivel } from './TabMultinivel'

interface IndexSearchMainViewProps {
  onVolver: () => void
}

export const IndexSearchMainView: React.FC<IndexSearchMainViewProps> = ({ onVolver }) => {
  const [tabActual, setTabActual] = useState<number>(0)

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

      {/* Header Principal */}
      <Box sx={{ mb: 4 }}>
        <Typography
          variant="h4"
          sx={{
            fontFamily: 'var(--font-title)',
            color: 'primary.main',
            fontWeight: 800,
            mb: 0.5,
          }}
        >
          Búsquedas por Índices
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Estructuras auxiliares de acceso a disco: cálculo de accesos I/O, factores de bloqueo y visualización de jerarquías de índices primarios, secundarios y multinivel.
        </Typography>
      </Box>

      {/* Barra de Pestañas (Tabs) */}
      <Paper
        elevation={0}
        sx={{
          borderRadius: 3,
          border: '1px solid',
          borderColor: 'divider',
          mb: 4,
          bgcolor: 'background.paper',
          overflow: 'hidden',
        }}
      >
        <Tabs
          value={tabActual}
          onChange={(_, nuevo) => setTabActual(nuevo)}
          textColor="secondary"
          indicatorColor="secondary"
          variant="fullWidth"
          sx={{
            '& .MuiTab-root': {
              py: 2,
              textTransform: 'none',
              fontSize: '15px',
              fontWeight: 700,
              minHeight: 56,
              transition: 'all 0.2s ease',
              '&.Mui-selected': {
                color: 'secondary.dark',
                bgcolor: 'rgba(0, 194, 168, 0.06)',
              },
            },
          }}
        >
          <Tab
            icon={<LayersIcon />}
            iconPosition="start"
            label="Índice de Un Nivel (Primario / Secundario)"
          />
          <Tab
            icon={<AccountTreeIcon />}
            iconPosition="start"
            label="Índice Multinivel (Árbol Jerárquico)"
          />
        </Tabs>
      </Paper>

      {/* Contenido de la pestaña activa */}
      {tabActual === 0 && <TabUnNivel />}
      {tabActual === 1 && <TabMultinivel />}
    </Container>
  )
}
