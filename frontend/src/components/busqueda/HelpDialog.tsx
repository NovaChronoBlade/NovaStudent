/**
 * HelpDialog — Panel de ayuda contextual con teoría offline.
 * Renderiza markdown con react-markdown. Funciona 100% sin internet.
 */
import React from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import {
  Box,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  Tab,
  Tabs,
  Typography,
} from '@mui/material'
import CloseIcon from '@mui/icons-material/Close'
import HelpOutlinedIcon from '@mui/icons-material/HelpOutlined'
import type { TemaAlgoritmo } from '../../algorithms/types'

import secuencialHelp from '../../content/help/secuencial.md?raw'
import binariaHelp from '../../content/help/binaria.md?raw'
import hashingHelp from '../../content/help/hashing.md?raw'

const TEORIA: Partial<Record<TemaAlgoritmo, string>> = {
  secuencial: secuencialHelp,
  binaria: binariaHelp,
  hashing: hashingHelp,
  huffman: '# Árbol de Huffman\n\nCodificación de longitud variable para compresión de datos.',
  arbol_digital: '# Árbol Digital\n\nEstructura de búsqueda basada en bits.',
  arbol_residuo: '# Árbol por Residuos\n\nÁrbol de búsqueda basado en residuos de hashing.',
}

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------
interface HelpDialogProps {
  open: boolean
  onClose: () => void
  tipoInicial?: TemaAlgoritmo
}

// ---------------------------------------------------------------------------
// Componente
// ---------------------------------------------------------------------------
export const HelpDialog: React.FC<HelpDialogProps> = ({
  open,
  onClose,
  tipoInicial = 'secuencial',
}) => {
  const [tab, setTab] = React.useState<TemaAlgoritmo>(tipoInicial)

  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (open) setTab(tipoInicial)
  }, [open, tipoInicial])

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth scroll="paper">
      <DialogTitle
        sx={{
          bgcolor: 'primary.main',
          color: '#fff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          py: 1.5,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <HelpOutlinedIcon />
          <Typography variant="h6" sx={{ fontFamily: 'var(--font-title)', color: '#fff', fontWeight: 700 }}>
            Teoría — Búsquedas Internas
          </Typography>
        </Box>
        <IconButton onClick={onClose} size="small" sx={{ color: '#fff' }}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      {/* Tabs */}
      <Tabs
        value={tab}
        onChange={(_, v) => setTab(v)}
        sx={{ bgcolor: 'background.paper', borderBottom: '1px solid', borderColor: 'divider' }}
        textColor="primary"
        indicatorColor="secondary"
      >
        <Tab value="secuencial" label="Búsqueda Lineal" />
        <Tab value="binaria"    label="Búsqueda Binaria" />
        <Tab value="hashing"    label="Transformación de Claves" />
      </Tabs>

      <DialogContent dividers sx={{ p: 0 }}>
        <Box
          sx={{
            p: 3,
            '& h1': {
              fontFamily: 'var(--font-title)',
              color: 'primary.main',
              fontSize: 26,
              fontWeight: 800,
              mb: 2,
            },
            '& h2': {
              fontFamily: 'var(--font-title)',
              color: 'primary.main',
              fontSize: 22,
              fontWeight: 700,
              mb: 1,
              mt: 3,
            },
            '& h3': {
              fontFamily: 'var(--font-title)',
              color: 'text.primary',
              fontSize: 16,
              fontWeight: 700,
              mt: 2.5,
              mb: 1,
            },
            '& p': { mb: 1.5, color: 'text.primary', lineHeight: 1.7 },
            '& ul, & ol': {
              pl: 3,
              mb: 2,
              color: 'text.primary',
            },
            '& li': { mb: 0.75 },
            '& code': {
              fontFamily: 'var(--font-mono)',
              bgcolor: 'rgba(30,39,97,0.07)',
              px: 0.75,
              py: 0.25,
              borderRadius: 1,
              fontSize: 13,
            },
            '& pre': {
              bgcolor: 'rgba(30,39,97,0.05)',
              border: '1px solid',
              borderColor: 'divider',
              borderRadius: 2,
              p: 2,
              fontFamily: 'var(--font-mono)',
              fontSize: 13,
              overflow: 'auto',
              mb: 2,
            },
            '& pre code': { bgcolor: 'transparent', p: 0 },
            '& table': {
              width: '100%',
              borderCollapse: 'collapse',
              mb: 2,
              fontSize: 14,
            },
            '& th': {
              bgcolor: 'rgba(30,39,97,0.08)',
              color: 'primary.main',
              fontWeight: 700,
              px: 2,
              py: 1,
              textAlign: 'left',
              borderBottom: '2px solid',
              borderColor: 'divider',
            },
            '& td': {
              px: 2,
              py: 0.75,
              borderBottom: '1px solid',
              borderColor: 'divider',
            },
            '& blockquote': {
              borderLeft: '4px solid',
              borderColor: 'secondary.main',
              pl: 2,
              ml: 0,
              color: 'text.secondary',
              fontStyle: 'italic',
              my: 2,
            },
            '& strong': { color: 'primary.main' },
          }}
        >
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{TEORIA[tab]}</ReactMarkdown>
        </Box>
      </DialogContent>
    </Dialog>
  )
}
