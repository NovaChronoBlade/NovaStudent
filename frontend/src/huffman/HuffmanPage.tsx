import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react'
import {
  Box,
  Card,
  CardContent,
  Container,
  Grid,
  IconButton,
  Stack,
  Tab,
  Tabs,
  Typography,
  Chip,
  Divider,
  Paper,
  Alert,
} from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined'
import { computeHuffman, buildSimSteps, HUFFMAN_PSEUDO } from '../algorithms/huffman'
import type { HuffmanResult, SimStep } from './huffmanTypes'
import { HuffmanInputForm } from './HuffmanInputForm'
import { HuffmanFrequencyTable } from './HuffmanFrequencyTable'
import { HuffmanMergeSteps } from './HuffmanMergeSteps'
import { HuffmanTreeView } from './HuffmanTreeView'
import { HuffmanResultTable } from './HuffmanResultTable'
import { HuffmanStepper } from './HuffmanStepper'

// ─── Tab Definitions ──────────────────────────────────────────────────────────

const TABS = [
  { label: '1. Frecuencias',   emoji: '' },
  { label: '2. Combinaciones', emoji: '' },
  { label: '3. Resultados',    emoji: '' },
  { label: '4. Árbol',         emoji: '' },
]

// ─── Pseudocode Panel ─────────────────────────────────────────────────────────

interface PseudoPanelProps {
  currentStep: SimStep | null
}

const PseudoPanel: React.FC<PseudoPanelProps> = ({ currentStep }) => {
  const highlighted = useMemo(() => {
    if (!currentStep) return new Set<number>()
    if (currentStep.type === 'init') return new Set([1, 2, 3])
    if (currentStep.type === 'merge') return new Set([4, 5, 6, 7, 8, 9])
    if (currentStep.type === 'done') return new Set([10, 11])
    return new Set<number>()
  }, [currentStep])

  return (
    <Box>
      <Typography variant="subtitle2" sx={{ color: 'primary.main', fontWeight: 700, mb: 1.5 }}>
        Pseudocódigo
      </Typography>
      <Box
        sx={{
          fontFamily: 'monospace',
          fontSize: '0.78rem',
          lineHeight: 2,
          bgcolor: '#1E2761',
          borderRadius: 2,
          p: 2,
          color: '#CADCFC',
        }}
      >
        {HUFFMAN_PSEUDO.map((line) => (
          <Box
            key={line.numero}
            sx={{
              pl: line.sangria * 2,
              bgcolor: highlighted.has(line.numero) ? 'rgba(245,166,35,0.25)' : 'transparent',
              borderLeft: highlighted.has(line.numero) ? '3px solid #F5A623' : '3px solid transparent',
              borderRadius: 0.5,
              px: 1,
              transition: 'background-color 0.3s ease',
            }}
          >
            <span style={{ opacity: 0.5, marginRight: 8, fontSize: '0.7rem' }}>
              {String(line.numero).padStart(2, '0')}
            </span>
            <span style={{ color: highlighted.has(line.numero) ? '#F5A623' : '#CADCFC' }}>
              {line.texto}
            </span>
          </Box>
        ))}
      </Box>
    </Box>
  )
}

// ─── Info Panel ───────────────────────────────────────────────────────────────

interface InfoPanelProps {
  currentStep: SimStep | null
  result: HuffmanResult | null
}

const InfoPanel: React.FC<InfoPanelProps> = ({ currentStep, result }) => {
  if (!currentStep || !result) return null

  return (
    <Paper
      variant="outlined"
      sx={{ p: 2, borderRadius: 2, bgcolor: 'rgba(0,194,168,0.05)', borderColor: 'secondary.main', mb: 2 }}
    >
      <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start' }}>
        <InfoOutlinedIcon sx={{ color: 'secondary.main', mt: 0.25, flexShrink: 0 }} fontSize="small" />
        <Box>
          <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 0.25 }}>
            {currentStep.type === 'init' && 'Estado inicial'}
            {currentStep.type === 'merge' && `Fusión ${currentStep.mergeStepIndex + 1} de ${result.mergeSteps.length}`}
            {currentStep.type === 'done' && 'Árbol completado'}
          </Typography>
          <Typography variant="body2" sx={{ fontWeight: 500 }}>
            {currentStep.description}
          </Typography>
        </Box>
      </Stack>
    </Paper>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

interface HuffmanPageProps {
  onVolver: () => void
}

export const HuffmanPage: React.FC<HuffmanPageProps> = ({ onVolver }) => {
  const [submittedText, setSubmittedText] = useState<string | null>(null)
  const [result, setResult] = useState<HuffmanResult | null>(null)
  const [simSteps, setSimSteps] = useState<SimStep[]>([])
  const [currentStep, setCurrentStep] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [speed, setSpeed] = useState(1200)
  const [activeTab, setActiveTab] = useState(0)
  const playTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const handleSubmit = useCallback((text: string) => {
    const normalized = text.toUpperCase()
    setSubmittedText(normalized)
    const r = computeHuffman(normalized)
    const steps = buildSimSteps(r)
    setResult(r)
    setSimSteps(steps)
    setCurrentStep(0)
    setIsPlaying(false)
    setActiveTab(0)
  }, [])

  const step = useMemo(
    () => (simSteps.length > 0 ? simSteps[currentStep] : null),
    [simSteps, currentStep],
  )

  // La pestaña sigue automáticamente al paso de la simulación, pero un clic
  // manual del usuario manda hasta que cambia el paso. Se usa el patrón oficial
  // de React de "ajustar estado durante el render" comparando con el paso
  // previo almacenado en estado (sin efecto ni ref).
  const [prevStep, setPrevStep] = useState<number>(-1)
  if (step && currentStep !== prevStep) {
    setPrevStep(currentStep)
    const autoTab = step.type === 'init' ? 0 : step.type === 'merge' ? 1 : 2
    if (autoTab !== activeTab) setActiveTab(autoTab)
  }

  useEffect(() => {
    if (isPlaying) {
      playTimerRef.current = setInterval(() => {
        setCurrentStep((s) => {
          if (s >= simSteps.length - 1) {
            setIsPlaying(false)
            return s
          }
          return s + 1
        })
      }, speed)
    } else {
      if (playTimerRef.current) {
        clearInterval(playTimerRef.current)
        playTimerRef.current = null
      }
    }
    return () => {
      if (playTimerRef.current) clearInterval(playTimerRef.current)
    }
  }, [isPlaying, speed, simSteps.length])

  const handlePrev = useCallback(() => {
    setIsPlaying(false)
    setCurrentStep((s) => Math.max(0, s - 1))
  }, [])

  const handleNext = useCallback(() => {
    setIsPlaying(false)
    setCurrentStep((s) => Math.min(simSteps.length - 1, s + 1))
  }, [simSteps.length])

  const handleReset = useCallback(() => {
    setIsPlaying(false)
    setCurrentStep(0)
    setActiveTab(0)
  }, [])

  const handlePlay = useCallback(() => setIsPlaying(true), [])
  const handlePause = useCallback(() => setIsPlaying(false), [])

  const mergeStepIdx = useMemo(() => {
    if (!step) return -1
    if (step.type === 'init') return -1
    return step.mergeStepIndex
  }, [step])

  const tabContent = useMemo(() => {
    if (!result || !step) return null

    switch (activeTab) {
      case 0:
        return <HuffmanFrequencyTable symbols={result.symbols} totalLen={result.totalLen} />
      case 1:
        return (
          <HuffmanMergeSteps
            mergeSteps={result.mergeSteps}
            allNodes={result.allNodes}
            currentStepIndex={mergeStepIdx}
            totalLen={result.totalLen}
          />
        )
      case 2:
        return step.type === 'done' ? (
          <HuffmanResultTable
            codes={result.codes}
            totalLen={result.totalLen}
            avgLength={result.avgLength}
            originalBits={result.originalBits}
            compressedBits={result.compressedBits}
            compressionPct={result.compressionPct}
          />
        ) : (
          <Alert severity="info">
            Completa todos los pasos de fusión para ver los resultados finales.
          </Alert>
        )
      case 3:
        return (
          <HuffmanTreeView
            allNodes={result.allNodes}
            visibleNodeIds={step.visibleNodeIds}
            highlightedIds={step.highlightedIds}
            rootId={result.rootId}
            totalLen={result.totalLen}
            fitKey={currentStep}
          />
        )
      default:
        return null
    }
  }, [activeTab, result, step, mergeStepIdx, currentStep])

  return (
    <>
      {/* Breadcrumb */}
      <Box sx={{ borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', px: 2, py: 1 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <IconButton onClick={onVolver} size="small" color="primary">
            <ArrowBackIcon />
          </IconButton>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            Dashboard / Árboles de Huffman
          </Typography>
          {submittedText && (
            <>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>/</Typography>
              <Chip
                label={submittedText}
                size="small"
                color="secondary"
                sx={{ fontFamily: 'monospace', fontWeight: 700 }}
              />
            </>
          )}
        </Stack>
      </Box>

      <Container maxWidth="xl" sx={{ py: 3, pb: 6 }}>
        {/* Input form */}
        <Box sx={{ mb: 3 }}>
          <HuffmanInputForm onSubmit={handleSubmit} submittedText={submittedText ?? undefined} />
        </Box>

        {result && step && (
          <Grid container spacing={3}>
            {/* Left – main visualizer */}
            <Grid size={{ xs: 12, lg: 8 }}>
              <Card>
                <CardContent>
                  <Tabs
                    value={activeTab}
                    onChange={(_, v) => {
                      setIsPlaying(false)
                      setActiveTab(v)
                    }}
                    textColor="primary"
                    indicatorColor="secondary"
                    variant="scrollable"
                    scrollButtons="auto"
                    sx={{ mb: 2, borderBottom: '1px solid', borderColor: 'divider' }}
                  >
                    {TABS.map((t, i) => (
                      <Tab
                        key={i}
                        label={`${t.emoji} ${t.label}`}
                        disabled={i === 2 && step.type !== 'done'}
                        sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.8rem', minWidth: 'auto' }}
                      />
                    ))}
                  </Tabs>

                  {tabContent}
                </CardContent>
              </Card>

              <HuffmanStepper
                currentStep={currentStep}
                totalSteps={simSteps.length}
                stepLabel={step.description}
                onPrev={handlePrev}
                onNext={handleNext}
                onReset={handleReset}
                onPlay={handlePlay}
                onPause={handlePause}
                isPlaying={isPlaying}
                speed={speed}
                onSpeedChange={setSpeed}
              />
            </Grid>

            {/* Right – info + pseudocode */}
            <Grid size={{ xs: 12, lg: 4 }}>
              <Box sx={{ position: { lg: 'sticky' }, top: 16 }}>
                <InfoPanel currentStep={step} result={result} />

                <Card sx={{ mb: 2 }}>
                  <CardContent sx={{ p: 2 }}>
                    <Typography variant="subtitle2" sx={{ color: 'primary.main', fontWeight: 700, mb: 1 }}>
                      Resumen
                    </Typography>
                    <Stack spacing={0.75}>
                      <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>Texto (mayúsculas)</Typography>
                        <Chip
                          label={submittedText}
                          size="small"
                          sx={{ fontFamily: 'monospace', fontWeight: 700, fontSize: '0.7rem' }}
                        />
                      </Stack>
                      <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>Símbolos únicos</Typography>
                        <Typography variant="caption" sx={{ fontWeight: 700 }}>{result.symbols.length}</Typography>
                      </Stack>
                      <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>Total caracteres</Typography>
                        <Typography variant="caption" sx={{ fontWeight: 700 }}>{result.totalLen}</Typography>
                      </Stack>
                      <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>Pasos de fusión</Typography>
                        <Typography variant="caption" sx={{ fontWeight: 700 }}>{result.mergeSteps.length}</Typography>
                      </Stack>
                      {step.type === 'done' && (
                        <>
                          <Divider sx={{ my: 0.5 }} />
                          <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                            <Typography variant="caption" sx={{ color: 'text.secondary' }}>L (longitud media)</Typography>
                            <Chip
                              label={`${result.avgLength.toFixed(4)} bits`}
                              size="small"
                              color="secondary"
                              sx={{ fontWeight: 700, fontSize: '0.7rem' }}
                            />
                          </Stack>
                          <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                            <Typography variant="caption" sx={{ color: 'text.secondary' }}>Compresión</Typography>
                            <Chip
                              label={`${result.compressionPct.toFixed(1)}%`}
                              size="small"
                              color="success"
                              sx={{ fontWeight: 700, fontSize: '0.7rem' }}
                            />
                          </Stack>
                        </>
                      )}
                    </Stack>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent sx={{ p: 2 }}>
                    <PseudoPanel currentStep={step} />
                  </CardContent>
                </Card>
              </Box>
            </Grid>
          </Grid>
        )}
      </Container>
    </>
  )
}
