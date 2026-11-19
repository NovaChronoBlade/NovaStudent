/**
 * IndexFlowDiagram — diagrama de bloques de índice/datos con Cytoscape.js
 * (antes React Flow). Cada bloque es un nodo rectangular con etiqueta
 * multilínea (título + registros) y posición fija (layout `preset`), de modo
 * que se conserva la disposición izquierda→derecha índice → datos.
 */
import React, { useEffect, useMemo, useRef } from 'react'
import { useTheme, type Theme } from '@mui/material/styles'
import cytoscape, { type Core, type ElementDefinition } from 'cytoscape'
import { Box } from '@mui/material'
import type { UnNivelCalculo, MultinivelCalculo, RutaBusquedaRegistro } from './types'

// Paleta
const TEAL = '#00C2A8'
const SLATE = '#475569'
const GRAY = '#94A3B8'

const BLOCK_W = 190
const BLOCK_H = 96

interface IndexFlowDiagramProps {
  calculo: UnNivelCalculo | MultinivelCalculo
  tipoVista: 'un-nivel' | 'multinivel'
  ruta?: RutaBusquedaRegistro | null
}

type BloqueTipo = 'indice' | 'dato'

interface BloqueData {
  id: string
  tipo: BloqueTipo
  titulo: string
  numero: number
  esRaiz: boolean
  esRuta: boolean
  registros: string[]
  x: number
  y: number
}

interface ConexionData {
  id: string
  source: string
  target: string
  esRuta: boolean
}

// Hoja de estilos del diagrama
function flowStylesheet({ palette }: Theme): cytoscape.StylesheetJson {
  return [
    {
      selector: 'node',
      style: {
        shape: 'round-rectangle',
        width: BLOCK_W,
        height: BLOCK_H,
        'background-color': palette.background.paper,
        'border-width': 2,
        'border-color': GRAY,
        label: 'data(label)',
        'text-wrap': 'wrap',
        'text-max-width': `${BLOCK_W - 16}px`,
        'text-valign': 'center',
        'text-halign': 'center',
        'font-size': 10,
        'font-family': 'monospace',
        color: palette.text.primary,
        'text-margin-y': 2,
      },
    },
    {
      // Bloque índice raíz
      selector: 'node.indice-raiz',
      style: { 'border-color': palette.primary.main, 'border-width': 2.5 },
    },
    {
      // Bloque índice intermedio
      selector: 'node.indice',
      style: { 'border-color': SLATE },
    },
    {
      // Bloque de datos
      selector: 'node.dato',
      style: { 'border-color': TEAL },
    },
    {
      // Bloque en la ruta de búsqueda
      selector: 'node.ruta',
      style: {
        'border-color': TEAL,
        'border-width': 3.5,
        'background-color': palette.mode === 'dark' ? '#193C50' : '#ECFEFB',
      },
    },
    {
      selector: 'edge',
      style: {
        width: 1.6,
        'curve-style': 'bezier',
        'line-color': GRAY,
        'target-arrow-color': GRAY,
        'target-arrow-shape': 'triangle',
        'arrow-scale': 1,
      },
    },
    {
      selector: 'edge.ruta',
      style: {
        width: 3,
        'line-color': TEAL,
        'target-arrow-color': TEAL,
      },
    },
  ]
}

function etiquetaBloque(b: BloqueData): string {
  const header = b.tipo === 'dato' ? `Bloque Datos · B${b.numero}` : `${b.titulo} · B${b.numero}`
  return `${header}\n${'─'.repeat(18)}\n${b.registros.join('\n')}`
}

export const IndexFlowDiagram: React.FC<IndexFlowDiagramProps> = ({
  calculo,
  tipoVista,
  ruta,
}) => {
  const esUnNivel = tipoVista === 'un-nivel'
  const unNivel = calculo as UnNivelCalculo
  const multi = calculo as MultinivelCalculo

  const { bloques, conexiones } = useMemo(() => {
    const bloques: BloqueData[] = []
    const conexiones: ConexionData[] = []

    const xGap = 300
    const yGap = 150

    if (esUnNivel) {
      const numBloquesIndice = Math.min(3, unNivel.bi)
      for (let i = 1; i <= numBloquesIndice; i++) {
        const esRuta = Boolean(ruta && ruta.pasos[0]?.bloque === i)
        const inicio = (i - 1) * unNivel.bfri + 1
        const fin = Math.min(i * unNivel.bfri, unNivel.ri)
        bloques.push({
          id: `idx-${i}`,
          tipo: 'indice',
          titulo: 'Índice 1 Nivel',
          numero: i,
          esRaiz: true,
          esRuta,
          registros: [`Entrada ${inicio} → Ptr`, '...', `Entrada ${fin} → Ptr`],
          x: 0,
          y: (i - 1) * yGap,
        })
      }

      const numBloquesDatos = Math.min(3, unNivel.b)
      for (let i = 1; i <= numBloquesDatos; i++) {
        const esRuta = Boolean(ruta && ruta.bloqueDato === i)
        const inicio = (i - 1) * unNivel.bfr + 1
        const fin = Math.min(i * unNivel.bfr, unNivel.r)
        bloques.push({
          id: `dat-${i}`,
          tipo: 'dato',
          titulo: 'Bloque Datos',
          numero: i,
          esRaiz: false,
          esRuta,
          registros: [`Reg. ${inicio}`, '...', `Reg. ${fin}`],
          x: xGap,
          y: (i - 1) * yGap,
        })
      }

      for (let i = 1; i <= Math.min(numBloquesIndice, numBloquesDatos); i++) {
        const esRutaEdge = Boolean(ruta && ruta.pasos[0]?.bloque === i && ruta.bloqueDato === i)
        conexiones.push({ id: `e-idx-${i}-dat-${i}`, source: `idx-${i}`, target: `dat-${i}`, esRuta: esRutaEdge })
      }
    } else {
      const nivelesVisuales = [...multi.niveles].reverse()

      nivelesVisuales.forEach((niv, colIdx) => {
        const numNivel = multi.t - colIdx
        const esRaiz = numNivel === multi.t
        const bloquesVisibles = Math.min(esRaiz ? 1 : 2, niv.bloques)

        for (let b = 1; b <= bloquesVisibles; b++) {
          const pasoRuta = ruta?.pasos.find((p) => p.nivel.includes(`Nivel ${numNivel}`))
          const esRuta = pasoRuta ? pasoRuta.bloque === b : false
          bloques.push({
            id: `lvl-${numNivel}-${b}`,
            tipo: 'indice',
            titulo: esRaiz ? `Nivel ${numNivel} (Raíz)` : `Nivel ${numNivel}`,
            numero: b,
            esRaiz,
            esRuta,
            registros: ['Ptr 1 → B1', 'Ptr 2 → B2'],
            x: colIdx * xGap,
            y: (b - 1) * yGap,
          })
        }
      })

      const datosColIdx = nivelesVisuales.length
      const bloquesDatosVisibles = Math.min(2, multi.b)
      for (let b = 1; b <= bloquesDatosVisibles; b++) {
        const esRuta = Boolean(ruta && ruta.bloqueDato === b)
        bloques.push({
          id: `dat-${b}`,
          tipo: 'dato',
          titulo: 'Bloque Datos',
          numero: b,
          esRaiz: false,
          esRuta,
          registros: [`Reg. ${(b - 1) * multi.bfr + 1}`, '...'],
          x: datosColIdx * xGap,
          y: (b - 1) * yGap,
        })
      }

      for (let c = 0; c < nivelesVisuales.length - 1; c++) {
        const numOrigen = multi.t - c
        const numDestino = numOrigen - 1
        conexiones.push({
          id: `e-lvl-${numOrigen}-lvl-${numDestino}`,
          source: `lvl-${numOrigen}-1`,
          target: `lvl-${numDestino}-1`,
          esRuta: true,
        })
      }

      conexiones.push({ id: 'e-lvl-1-dat-1', source: 'lvl-1-1', target: 'dat-1', esRuta: true })
    }

    return { bloques, conexiones }
  }, [esUnNivel, unNivel, multi, ruta])

  const elements = useMemo<ElementDefinition[]>(() => {
    const els: ElementDefinition[] = []
    bloques.forEach((b) => {
      const classes: string[] = []
      if (b.tipo === 'dato') classes.push('dato')
      else if (b.esRaiz) classes.push('indice-raiz')
      else classes.push('indice')
      if (b.esRuta) classes.push('ruta')
      els.push({
        group: 'nodes',
        data: { id: b.id, label: etiquetaBloque(b) },
        position: { x: b.x, y: b.y },
        classes: classes.join(' '),
      })
    })
    conexiones.forEach((c) => {
      els.push({
        group: 'edges',
        data: { id: c.id, source: c.source, target: c.target },
        classes: c.esRuta ? 'ruta' : undefined,
      })
    })
    return els
  }, [bloques, conexiones])

  const theme = useTheme()
  const containerRef = useRef<HTMLDivElement>(null)
  const cyRef = useRef<Core | null>(null)

  const firma = useMemo(
    () => JSON.stringify(elements.map((e) => [e.data.id, e.classes, e.position])),
    [elements],
  )

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const cy = cytoscape({
      container,
      minZoom: 0.2,
      maxZoom: 2,
      wheelSensitivity: 0.2,
      boxSelectionEnabled: false,
      autounselectify: true,
    })
    cyRef.current = cy
    return () => {
      cy.destroy()
      cyRef.current = null
    }
  }, [])

  useEffect(() => {
    cyRef.current?.style(flowStylesheet(theme)).update()
  }, [theme])

  useEffect(() => {
    const cy = cyRef.current
    if (!cy || cy.destroyed()) return
    cy.batch(() => {
      cy.elements().remove()
      cy.add(elements)
    })
    cy.layout({ name: 'preset', padding: 30, animate: false }).run()
    cy.resize()
    cy.fit(undefined, 30)
  }, [firma, elements])

  useEffect(() => {
    const container = containerRef.current
    if (!container || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => {
      const cy = cyRef.current
      if (cy && !cy.destroyed()) {
        cy.resize()
        cy.fit(undefined, 30)
      }
    })
    ro.observe(container)
    return () => ro.disconnect()
  }, [])

  return (
    <Box
      sx={{
        width: '100%',
        height: 440,
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 3,
        overflow: 'hidden',
        bgcolor: 'background.paper',
        mb: 3,
      }}
    >
      <Box ref={containerRef} sx={{ width: '100%', height: '100%' }} />
    </Box>
  )
}
