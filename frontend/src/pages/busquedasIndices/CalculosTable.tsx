import React from 'react'
import {
  Box,
  Card,
  CardContent,
  Chip,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material'
import SpeedIcon from '@mui/icons-material/Speed'
import StorageIcon from '@mui/icons-material/Storage'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import type { UnNivelCalculo, MultinivelCalculo } from './types'

interface CalculosTableProps {
  calculo: UnNivelCalculo | MultinivelCalculo
  tipoVista: 'un-nivel' | 'multinivel'
}

export const CalculosTable: React.FC<CalculosTableProps> = ({ calculo, tipoVista }) => {
  const esUnNivel = tipoVista === 'un-nivel'
  const unNivel = calculo as UnNivelCalculo
  const multi = calculo as MultinivelCalculo

  const accesosCon = esUnNivel ? unNivel.accesosConIndice : multi.accesos
  const accesosSin = calculo.accesosSinIndice
  const porcentaje = calculo.mejoraPorcentual

  return (
    <Card
      elevation={0}
      sx={{
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 3,
        overflow: 'hidden',
        mb: 3,
      }}
    >
      {/* Resumen de Accesos a Disco */}
      <Box
        sx={{
          p: 2.5,
          bgcolor: 'action.hover',
          borderBottom: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={2}
          sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' } }}
        >
          <Box>
            <Typography variant="subtitle1" sx={{ fontWeight: 800, color: 'primary.main', display: 'flex', alignItems: 'center', gap: 1 }}>
              <SpeedIcon sx={{ color: 'secondary.main' }} />
              Comparativa de Accesos a Disco (I/O)
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Contraste entre búsqueda binaria directa en archivo de datos vs búsqueda indexada.
            </Typography>
          </Box>

          <Stack direction="row" spacing={1.5} sx={{ flexWrap: 'wrap' }}>
            <Chip
              icon={<StorageIcon />}
              label={`Sin índice: ${accesosSin} accesos`}
              sx={{
                fontWeight: 700,
                bgcolor: 'action.selected',
                color: 'text.secondary',
                border: '1px solid',
                borderColor: 'divider',
              }}
            />
            <Chip
              icon={<CheckCircleIcon />}
              label={`Con índice: ${accesosCon} accesos (-${porcentaje}%)`}
              color="secondary"
              sx={{
                fontWeight: 800,
                color: '#ffffff',
                boxShadow: '0 2px 8px rgba(0, 194, 168, 0.25)',
              }}
            />
          </Stack>
        </Stack>
      </Box>

      {/* Tabla detallada de fórmulas y sustituciones */}
      <CardContent sx={{ p: 0 }}>
        <TableContainer component={Paper} elevation={0} sx={{ borderRadius: 0 }}>
          <Table size="small">
            <TableHead sx={{ bgcolor: 'background.default' }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700, color: 'primary.main', py: 1.5 }}>Parámetro</TableCell>
                <TableCell sx={{ fontWeight: 700, color: 'primary.main' }}>Fórmula</TableCell>
                <TableCell sx={{ fontWeight: 700, color: 'primary.main' }}>Sustitución</TableCell>
                <TableCell align="right" sx={{ fontWeight: 700, color: 'primary.main' }}>Resultado</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {/* Factor de bloqueo de datos */}
              <TableRow hover>
                <TableCell sx={{ fontWeight: 600 }}>
                  <code>bfr</code> (registros dato / bloque)
                </TableCell>
                <TableCell>⌊B / R⌋</TableCell>
                <TableCell>⌊{calculo.B} / {calculo.R}⌋</TableCell>
                <TableCell align="right">
                  <strong>{calculo.bfr}</strong>
                </TableCell>
              </TableRow>

              {/* Bloques de datos */}
              <TableRow hover>
                <TableCell sx={{ fontWeight: 600 }}>
                  <code>b</code> (bloques de datos)
                </TableCell>
                <TableCell>⌈r / bfr⌉</TableCell>
                <TableCell>⌈{calculo.r} / {calculo.bfr}⌉</TableCell>
                <TableCell align="right">
                  <strong>{calculo.b}</strong>
                </TableCell>
              </TableRow>

              {/* Factor de bloqueo de índice */}
              <TableRow hover>
                <TableCell sx={{ fontWeight: 600 }}>
                  <code>bfri</code> {esUnNivel ? '(registros índice / bloque)' : '= fo (fanout del árbol)'}
                </TableCell>
                <TableCell>⌊B / Ri⌋</TableCell>
                <TableCell>⌊{calculo.B} / {calculo.Ri}⌋</TableCell>
                <TableCell align="right">
                  <strong>{calculo.bfri}</strong>
                </TableCell>
              </TableRow>

              {/* Entradas del índice */}
              <TableRow hover>
                <TableCell sx={{ fontWeight: 600 }}>
                  <code>{esUnNivel ? 'ri' : 'ri base'}</code> ({calculo.tipo === 'primario' ? 'no denso' : 'denso'})
                </TableCell>
                <TableCell>{calculo.tipo === 'primario' ? 'ri = b' : 'ri = r'}</TableCell>
                <TableCell>
                  {calculo.tipo === 'primario' ? `b = ${calculo.b}` : `r = ${calculo.r}`}
                </TableCell>
                <TableCell align="right">
                  <strong>{esUnNivel ? unNivel.ri : multi.riBase}</strong>
                </TableCell>
              </TableRow>

              {/* Si es Un Nivel: bloques de índice */}
              {esUnNivel && (
                <TableRow hover>
                  <TableCell sx={{ fontWeight: 600 }}>
                    <code>bi</code> (bloques de índice)
                  </TableCell>
                  <TableCell>⌈ri / bfri⌉</TableCell>
                  <TableCell>⌈{unNivel.ri} / {unNivel.bfri}⌉</TableCell>
                  <TableCell align="right">
                    <strong>{unNivel.bi}</strong>
                  </TableCell>
                </TableRow>
              )}

              {/* Si es Multinivel: iteración de niveles */}
              {!esUnNivel &&
                multi.niveles.map((niv) => (
                  <TableRow key={niv.nivel} hover>
                    <TableCell sx={{ fontWeight: 600 }}>
                      <code>bi Nivel {niv.nivel}</code> ({niv.nivel === multi.t ? 'Raíz' : 'Intermedio'})
                    </TableCell>
                    <TableCell>⌈ri / fo⌉</TableCell>
                    <TableCell>⌈{niv.riEntradas} / {multi.fo}⌉</TableCell>
                    <TableCell align="right">
                      <strong>{niv.bloques} bloque{niv.bloques !== 1 ? 's' : ''}</strong>
                    </TableCell>
                  </TableRow>
                ))}

              {/* Si es Multinivel: total de niveles */}
              {!esUnNivel && (
                <TableRow hover sx={{ bgcolor: 'rgba(0, 194, 168, 0.04)' }}>
                  <TableCell sx={{ fontWeight: 700, color: 'primary.main' }}>
                    <code>t</code> (niveles jerárquicos)
                  </TableCell>
                  <TableCell>⌈log<sub>fo</sub>(ri base)⌉</TableCell>
                  <TableCell>
                    ⌈log<sub>{multi.fo}</sub>({multi.riBase})⌉ = ⌈{multi.tLog.toFixed(4)}⌉
                  </TableCell>
                  <TableCell align="right">
                    <strong>{multi.t} nivel{multi.t !== 1 ? 'es' : ''}</strong>
                  </TableCell>
                </TableRow>
              )}

              {/* Accesos sin índice */}
              <TableRow sx={{ bgcolor: 'rgba(231, 76, 60, 0.05)' }}>
                <TableCell sx={{ fontWeight: 700, color: '#C0392B' }}>
                  Accesos <em>sin</em> índice
                </TableCell>
                <TableCell>⌈log₂(b)⌉</TableCell>
                <TableCell>⌈log₂({calculo.b})⌉ = ⌈{Math.log2(calculo.b).toFixed(4)}⌉</TableCell>
                <TableCell align="right" sx={{ fontWeight: 800, color: '#C0392B' }}>
                  {accesosSin} accesos
                </TableCell>
              </TableRow>

              {/* Accesos con índice */}
              <TableRow sx={{ bgcolor: 'rgba(0, 194, 168, 0.12)' }}>
                <TableCell sx={{ fontWeight: 800, color: 'secondary.dark' }}>
                  Accesos <em>con</em> índice {calculo.tipo} {esUnNivel ? 'de 1 Nivel' : 'Multinivel'}
                </TableCell>
                <TableCell>{esUnNivel ? '⌈log₂(bi)⌉ + 1' : 't + 1'}</TableCell>
                <TableCell>
                  {esUnNivel
                    ? `⌈log₂(${unNivel.bi})⌉ + 1 = ⌈${Math.log2(unNivel.bi).toFixed(4)}⌉ + 1`
                    : `${multi.t} + 1`}
                </TableCell>
                <TableCell align="right" sx={{ fontWeight: 800, color: 'secondary.dark', fontSize: '15px' }}>
                  {accesosCon} accesos a disco
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </TableContainer>
      </CardContent>
    </Card>
  )
}
