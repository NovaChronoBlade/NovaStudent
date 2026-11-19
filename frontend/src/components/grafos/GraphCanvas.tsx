/**
 * GraphCanvas — visualización reutilizable de un `Grafo` de solo lectura usando Cytoscape.js.
 *
 * Mantiene la misma interfaz de props para compatibilidad con OperacionesView y MatricesView.
 * Cytoscape maneja nativamente las aristas paralelas, los bucles y las flechas dirigidas.
 */
import { useEffect, useMemo, useRef } from 'react'
import cytoscape, { type Core } from 'cytoscape'
import { Box, Typography } from '@mui/material'
import { CANVAS_BG, cytoStylesheet, layoutAuto } from './cytoStyle'
import type { Grafo } from '../../algorithms/grafosOperaciones'
import type { Posiciones } from './InteractiveDirectedGraphEditor'

// Colores para las conexiones generadas por la operación "suma".
const PALETA_SUMA = [
  '#8E24AA', '#1F4E79', '#0B8043', '#C62828', '#EF6C00',
  '#1565C0', '#6A1B9A', '#2E7D32', '#AD1457', '#283593',
]

export interface GraphCanvasProps {
  grafo: Grafo
  posiciones?: Posiciones
  /** Colorea las conexiones añadidas por la operación "suma". */
  colorearSuma?: boolean
  /** Dibuja flechas (grafo dirigido). */
  dirigido?: boolean
  /** Mensaje cuando el grafo está vacío. */
  vacioLabel?: string
  height?: number
  coloresVertices?: ReadonlyMap<string, string>
  coloresAristas?: ReadonlyMap<string, string>
  etiquetasAristas?: ReadonlyMap<string, string>
}

interface GraphCanvasViewerProps {
  grafo: Grafo
  posiciones?: Posiciones
  colorearSuma: boolean
  dirigido: boolean
  height: number
  coloresVertices?: ReadonlyMap<string, string>
  coloresAristas?: ReadonlyMap<string, string>
  etiquetasAristas?: ReadonlyMap<string, string>
}

function GraphCanvasViewer({
  grafo,
  posiciones,
  colorearSuma,
  dirigido,
  height,
  coloresVertices,
  coloresAristas,
  etiquetasAristas,
}: GraphCanvasViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const cyRef = useRef<Core | null>(null)

  // Firma estable que cambia solo cuando cambia la topología del grafo.
  const firma = useMemo(
    () =>
      JSON.stringify({
        v: grafo.vertices,
        a: grafo.aristas.map((e) => [e.nombre, e.inicio, e.fin, e.esConexionSuma, e.grupoSuma]),
      }),
    [grafo],
  )

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const cy = cytoscape({
      container,
      style: cytoStylesheet(dirigido),
      minZoom: 0.2,
      maxZoom: 3,
      wheelSensitivity: 0.2,
      boxSelectionEnabled: false,
      autounselectify: true,
    })
    cyRef.current = cy

    // Paleta local indexada por grupoSuma
    const coloresSuma = new Map<string, string>()
    const getColorSuma = (grupo: string) => {
      if (!coloresSuma.has(grupo)) {
        coloresSuma.set(grupo, PALETA_SUMA[coloresSuma.size % PALETA_SUMA.length])
      }
      return coloresSuma.get(grupo)!
    }

    // Filtrar vértices únicos para evitar duplicados en Cytoscape
    const verticesUnicos: string[] = []
    const verticesSet = new Set<string>()
    for (const v of grafo.vertices) {
      if (!verticesSet.has(v)) {
        verticesSet.add(v)
        verticesUnicos.push(v)
      }
    }

    // Filtrar aristas cuyos inicio y fin existan en los vértices
    const aristasVisibles = grafo.aristas.filter(
      (a) => verticesSet.has(a.inicio) && verticesSet.has(a.fin),
    )

    const ubicados = new Map(verticesUnicos.flatMap((v) => {
      const punto = posiciones && Object.hasOwn(posiciones, v) ? posiciones[v] : undefined
      return punto && Number.isFinite(punto.x) && Number.isFinite(punto.y) ? [[v, punto] as const] : []
    }))
    const puntos = [...ubicados.values()]
    const derecha = puntos.reduce((max, p) => Math.max(max, p.x), -Infinity)
    const arriba = puntos.reduce((min, p) => Math.min(min, p.y), Infinity)
    let sinPosicion = 0

    cy.batch(() => {
      verticesUnicos.forEach((v) => {
        let position = ubicados.get(v)
        if (!position && ubicados.size) {
          position = { x: derecha + 120 * (1 + sinPosicion % 5), y: arriba + 110 * Math.floor(sinPosicion / 5) }
          sinPosicion += 1
        }
        cy.add({
          group: 'nodes',
          data: { id: v, label: v },
          position: position && { ...position },
        })
        const color = coloresVertices?.get(v)
        if (color) cy.getElementById(v).style('background-color', color)
      })

      aristasVisibles.forEach((a, i) => {
        let edgeId = `arista-${i}`
        while (verticesSet.has(edgeId)) edgeId = `_${edgeId}`
        const esSuma = Boolean(colorearSuma && a.esConexionSuma)

        cy.add({
          group: 'edges',
          data: {
            id: edgeId,
            source: a.inicio,
            target: a.fin,
            label: etiquetasAristas?.get(a.nombre) ?? a.nombre,
            loop: a.inicio === a.fin,
          },
          classes: esSuma ? 'suma' : undefined,
        })

        if (esSuma && a.grupoSuma) {
          const color = getColorSuma(a.grupoSuma)
          cy.getElementById(edgeId).style({
            'line-color': color,
            'target-arrow-color': color,
          })
        }
        const color = coloresAristas?.get(a.nombre)
        if (color) cy.getElementById(edgeId).style('line-color', color)
      })
    })

    if (!ubicados.size) cy.layout({ ...layoutAuto, directed: dirigido }).run()
    cy.fit(undefined, 30)

    const rafId = window.requestAnimationFrame(() => {
      if (!cy.destroyed()) {
        cy.resize()
        cy.fit(undefined, 30)
      }
    })

    let ro: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => {
        if (!cy.destroyed()) {
          cy.resize()
          cy.fit(undefined, 30)
        }
      })
      ro.observe(container)
    }

    return () => {
      window.cancelAnimationFrame(rafId)
      ro?.disconnect()
      cy.destroy()
      cyRef.current = null
    }
    // `firma` serializa vertices y aristas para detectar cambios reales de topología
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firma, posiciones, dirigido, colorearSuma, coloresVertices, coloresAristas, etiquetasAristas])

  return (
    <Box
      sx={{
        height,
        bgcolor: CANVAS_BG,
        borderRadius: 2,
        overflow: 'hidden',
        border: '1px solid',
        borderColor: 'divider',
        position: 'relative',
      }}
    >
      <Box ref={containerRef} sx={{ width: '100%', height: '100%' }} />
    </Box>
  )
}

export function GraphCanvas({
  grafo,
  posiciones,
  colorearSuma = false,
  dirigido = false,
  vacioLabel = 'Sin vértices para visualizar',
  height = 320,
  coloresVertices,
  coloresAristas,
  etiquetasAristas,
}: GraphCanvasProps) {
  if (!grafo.vertices.length) {
    return (
      <Box
        sx={{
          height,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: 'background.default',
          borderRadius: 2,
          border: '1px dashed',
          borderColor: 'divider',
        }}
      >
        <Typography variant="body2" color="text.secondary">
          {vacioLabel}
        </Typography>
      </Box>
    )
  }

  return (
    <GraphCanvasViewer
      grafo={grafo}
      posiciones={posiciones}
      colorearSuma={colorearSuma}
      dirigido={dirigido}
      height={height}
      coloresVertices={coloresVertices}
      coloresAristas={coloresAristas}
      etiquetasAristas={etiquetasAristas}
    />
  )
}

export default GraphCanvas
