import React from 'react'
import {
  Box,
  Typography,
  Stack,
  Chip,
  Divider,
  Paper,
} from '@mui/material'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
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
  currentStepIndex: number  // -1 = none visible, 0..N-1
}

export const HuffmanMergeSteps: React.FC<HuffmanMergeStepsProps> = ({
  mergeSteps,
  allNodes,
  currentStepIndex,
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
    <Box>
      <Typography variant="subtitle1" sx={{ color: 'primary.main', fontWeight: 700, mb: 2 }}>
        Proceso de Fusión de Nodos
      </Typography>

      <Stack sx={{ gap: 2 }}>
        {visibleSteps.map((ms, i) => {
          const isActive = i === currentStepIndex
          const n1 = allNodes.find((n) => n.id === ms.merged![0])
          const n2 = allNodes.find((n) => n.id === ms.merged![1])
          const newNode = allNodes.find((n) => n.id === ms.newNodeId)

          const n1Label = nodeLabel(n1, allNodes)
          const n2Label = nodeLabel(n2, allNodes)

          return (
            <Paper
              key={ms.stepIndex}
              variant="outlined"
              sx={{
                p: 2,
                borderRadius: 2,
                borderColor: isActive ? 'warning.main' : 'divider',
                borderWidth: isActive ? 2 : 1,
                bgcolor: isActive ? 'rgba(245,166,35,0.06)' : 'background.default',
                transition: 'all 0.3s ease',
              }}
            >
              {/* Step header */}
              <Stack sx={{ flexDirection: 'row', gap: 1, alignItems: 'center', mb: 1 }}>
                <Chip
                  label={`Paso ${i + 1}`}
                  size="small"
                  color={isActive ? 'warning' : 'default'}
                  sx={{ fontWeight: 700 }}
                />
                {isActive && (
                  <Typography variant="caption" sx={{ color: 'warning.main', fontWeight: 600 }}>
                    ← Paso actual
                  </Typography>
                )}
              </Stack>

              {/* Merge operation */}
              <Stack
                sx={{
                  flexDirection: { xs: 'column', sm: 'row' },
                  gap: 1,
                  alignItems: { xs: 'flex-start', sm: 'center' },
                  mb: 1.5,
                }}
              >
                {/* Node 1 */}
                <Box
                  sx={{
                    px: 1.5,
                    py: 0.75,
                    borderRadius: 1.5,
                    bgcolor: 'secondary.main',
                    color: '#fff',
                    fontFamily: 'monospace',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                  }}
                >
                  {n1Label}
                  <Typography component="span" variant="caption" sx={{ ml: 0.5, opacity: 0.85 }}>
                    ({n1?.prob.toFixed(4)})
                  </Typography>
                </Box>

                <Typography sx={{ color: 'text.secondary', fontWeight: 700 }}>+</Typography>

                {/* Node 2 */}
                <Box
                  sx={{
                    px: 1.5,
                    py: 0.75,
                    borderRadius: 1.5,
                    bgcolor: 'secondary.main',
                    color: '#fff',
                    fontFamily: 'monospace',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                  }}
                >
                  {n2Label}
                  <Typography component="span" variant="caption" sx={{ ml: 0.5, opacity: 0.85 }}>
                    ({n2?.prob.toFixed(4)})
                  </Typography>
                </Box>

                <ArrowForwardIcon sx={{ color: 'primary.main' }} />

                {/* Result */}
                <Box
                  sx={{
                    px: 1.5,
                    py: 0.75,
                    borderRadius: 1.5,
                    bgcolor: 'primary.main',
                    color: '#fff',
                    fontFamily: 'monospace',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                  }}
                >
                  {newNode?.prob.toFixed(4)}
                </Box>
              </Stack>

              <Divider sx={{ mb: 1.5 }} />

              {/* After-sort list */}
              <Typography variant="caption" sx={{ color: 'text.secondary', mb: 0.5, display: 'block' }}>
                Lista reordenada (DESC):
              </Typography>
              <Stack sx={{ flexDirection: 'row', gap: 0.75, flexWrap: 'wrap' }}>
                {ms.resultList.map((n) => {
                  const label = nodeLabel(n, allNodes)
                  const isNew = n.id === ms.newNodeId
                  return (
                    <Chip
                      key={n.id}
                      label={`${label}: ${n.prob.toFixed(4)}`}
                      size="small"
                      sx={{
                        fontFamily: 'monospace',
                        fontWeight: isNew ? 700 : 400,
                        bgcolor: isNew ? 'warning.main' : 'background.paper',
                        color: isNew ? '#fff' : 'text.primary',
                        border: '1px solid',
                        borderColor: isNew ? 'warning.main' : 'divider',
                        mb: 0.5,
                      }}
                    />
                  )
                })}
              </Stack>

              {/* Summation check */}
              <Typography variant="caption" sx={{ color: 'text.secondary', mt: 1, display: 'block' }}>
                Verificación: Σ ={' '}
                <strong style={{ color: '#00C2A8' }}>
                  {ms.resultList.reduce((s, n) => s + n.prob, 0).toFixed(4)}
                </strong>
              </Typography>
            </Paper>
          )
        })}
      </Stack>
    </Box>
  )
}
