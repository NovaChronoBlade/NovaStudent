import React from 'react'
import {
  Box,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material'
import type { MergeStep, HuffmanNode } from './huffmanTypes'

// ─── Helpers ─────────────────────────────────────────────────────────────────

function nodeLabel(node: HuffmanNode | undefined, allNodes: HuffmanNode[]): string {
  if (!node) return '?'
  if (node.char) return node.char
  const getLeaves = (id: string): string[] => {
    const n = allNodes.find((x) => x.id === id)
    if (!n) return []
    if (n.char) return [n.char]
    return [...getLeaves(n.left!), ...getLeaves(n.right!)]
  }
  const leaves = getLeaves(node.id)
  return `(${leaves.join('+')})`
}

// ─── Component ────────────────────────────────────────────────────────────────

interface HuffmanMergeStepsProps {
  mergeSteps: MergeStep[]
  allNodes: HuffmanNode[]
  /** Current step index: -1 = none visible, 0..N-1 */
  currentStepIndex: number
  /** Total character count, used to display fractional frequencies */
  totalLen: number
}

const HEADER_BG    = '#6B7280'
const HEADER_COLOR = '#fff'

export const HuffmanMergeSteps: React.FC<HuffmanMergeStepsProps> = ({
  mergeSteps,
  allNodes,
  currentStepIndex,
  totalLen,
}) => {
  const visibleSteps = mergeSteps.slice(0, currentStepIndex + 1)

  if (visibleSteps.length === 0) {
    return (
      <Box sx={{ textAlign: 'center', py: 4 }}>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          Avanza al siguiente paso para ver las fusiones de nodos.
        </Typography>
      </Box>
    )
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      {visibleSteps.map((ms, i) => {
        const isActive = i === currentStepIndex

        return (
          <Box key={ms.stepIndex}>
            {/* Step title */}
            <Typography
              variant="body2"
              sx={{
                fontWeight: 600,
                mb: 0.75,
                color: isActive ? 'warning.dark' : 'text.secondary',
              }}
            >
              Paso {i + 1}: unir los dos últimos de la lista (menor probabilidad) — el último va primero
            </Typography>

            <TableContainer
              sx={{
                border: isActive ? '2px solid' : '1px solid',
                borderColor: isActive ? 'warning.main' : 'divider',
                borderRadius: 1,
                overflow: 'hidden',
              }}
            >
              <Table size="small" sx={{ tableLayout: 'fixed' }}>
                <TableHead>
                  <TableRow>
                    <TableCell
                      sx={{
                        bgcolor: HEADER_BG,
                        color: HEADER_COLOR,
                        fontWeight: 700,
                        fontSize: '0.8rem',
                        py: 1,
                        width: '65%',
                      }}
                    >
                      Elemento
                    </TableCell>
                    <TableCell
                      sx={{
                        bgcolor: HEADER_BG,
                        color: HEADER_COLOR,
                        fontWeight: 700,
                        fontSize: '0.8rem',
                        py: 1,
                        width: '35%',
                      }}
                    >
                      Frecuencia
                    </TableCell>
                  </TableRow>
                </TableHead>

                <TableBody>
                  {ms.resultList.map((n, rowIdx) => {
                    const label     = nodeLabel(n, allNodes)
                    const numerator = Math.round(n.prob * totalLen)
                    const isNew     = n.id === ms.newNodeId

                    return (
                      <TableRow
                        key={n.id}
                        sx={{
                          bgcolor: rowIdx % 2 === 0 ? '#fff' : '#F9FAFB',
                          '&:hover': { bgcolor: '#F3F4F6' },
                        }}
                      >
                        <TableCell
                          sx={{
                            fontFamily: 'monospace',
                            fontWeight: isNew ? 700 : 400,
                            color: isNew ? 'warning.dark' : 'text.primary',
                            fontSize: '0.82rem',
                            py: 0.75,
                          }}
                        >
                          {label}
                        </TableCell>
                        <TableCell
                          sx={{
                            fontFamily: 'monospace',
                            fontWeight: isNew ? 700 : 400,
                            color: isNew ? 'warning.dark' : 'text.primary',
                            fontSize: '0.82rem',
                            py: 0.75,
                          }}
                        >
                          {numerator}/{totalLen}
                        </TableCell>
                      </TableRow>
                    )
                  })}

                  {/* Σ Total row */}
                  <TableRow sx={{ bgcolor: '#F3F4F6' }}>
                    <TableCell
                      sx={{
                        fontWeight: 700,
                        fontSize: '0.82rem',
                        py: 0.75,
                        color: 'text.primary',
                        borderTop: '1px solid #E5E7EB',
                      }}
                    >
                      Σ Total
                    </TableCell>
                    <TableCell
                      sx={{
                        fontFamily: 'monospace',
                        fontWeight: 700,
                        fontSize: '0.82rem',
                        py: 0.75,
                        color: 'text.primary',
                        borderTop: '1px solid #E5E7EB',
                      }}
                    >
                      {totalLen}/{totalLen} = 1
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
        )
      })}
    </Box>
  )
}
