/**
 * Estilos y helpers compartidos para los lienzos de grafos basados en Cytoscape.js.
 *
 * Cytoscape maneja NATIVAMENTE las aristas paralelas (curve-style bezier con
 * separación automática), las flechas dirigidas y las etiquetas sobre la arista,
 * que era justo lo que el render manual con React Flow hacía mal. Aquí viven la
 * paleta y la hoja de estilos para que todos los lienzos se vean igual.
 */
import type { StylesheetJson } from 'cytoscape'

export const NAVY = '#1E2761'
export const ICE = '#8497B0'
export const MUTED = '#9AA3B2'
export const CANVAS_BG = '#20263B'
export const HIGHLIGHT = '#00C2A8'
export const SUMA = '#8E24AA'

/**
 * Hoja de estilos base. `directed` controla las flechas; el resto de variaciones
 * (color por clase) se aplican con clases en cada elemento.
 */
export function cytoStylesheet(directed: boolean): StylesheetJson {
  return [
    {
      selector: 'node',
      style: {
        width: 46,
        height: 46,
        'background-color': NAVY,
        'border-color': '#ffffff',
        'border-width': 2,
        label: 'data(label)',
        color: '#ffffff',
        'font-size': 13,
        'font-weight': 700,
        'text-valign': 'center',
        'text-halign': 'center',
        'text-wrap': 'wrap',
        'text-max-width': '42px',
      },
    },
    {
      // Vértices resaltados (p. ej. el centro en la matriz de distancias).
      selector: 'node.resaltado',
      style: {
        'background-color': HIGHLIGHT,
        'border-color': '#ffffff',
        color: CANVAS_BG,
      },
    },
    {
      selector: 'edge',
      style: {
        width: 2.4,
        'line-color': ICE,
        label: 'data(label)',
        color: '#ffffff',
        'font-size': 11,
        'font-weight': 700,
        'text-background-color': CANVAS_BG,
        'text-background-opacity': 0.9,
        'text-background-padding': '2px',
        'text-background-shape': 'roundrectangle',
        // curve-style que reparte automáticamente las paralelas y los pares
        // opuestos (a→b y b→a) en abanico, sin solaparse.
        'curve-style': 'bezier',
        'control-point-step-size': 32,
      },
    },
    {
      // Flechas solo cuando el grafo es dirigido.
      selector: 'edge',
      style: directed
        ? {
            'target-arrow-color': ICE,
            'target-arrow-shape': 'triangle',
            'arrow-scale': 1.2,
          }
        : {
            'target-arrow-shape': 'none',
          },
    },
    {
      // Bucles (a→a): Cytoscape los dibuja como lazo automáticamente.
      selector: 'edge[?loop]',
      style: {
        'curve-style': 'bezier',
        'loop-direction': '-45deg',
        'loop-sweep': '-90deg',
      },
    },
    {
      selector: 'edge.resaltada',
      style: {
        'line-color': HIGHLIGHT,
        'target-arrow-color': HIGHLIGHT,
        width: 3.4,
      },
    },
    {
      selector: 'edge.suma',
      style: {
        'line-color': SUMA,
        'target-arrow-color': SUMA,
      },
    },
  ]
}

/** Opciones de layout cuando NO hay posiciones fijas (visor read-only). */
export const layoutAuto = {
  name: 'breadthfirst' as const,
  directed: true,
  spacingFactor: 1.1,
  padding: 30,
  animate: false,
}

/** Layout que respeta posiciones ya presentes (preset). */
export const layoutPreset = {
  name: 'preset' as const,
  padding: 30,
  animate: false,
}
