/**
 * InteractiveDirectedGraphEditor — edición MANUAL sobre el lienzo de un grafo
 * dirigido/ponderado, ahora con Cytoscape.js (antes React Flow).
 *
 * Motivo del cambio: Cytoscape dibuja las aristas paralelas, los pares opuestos
 * (a→b y b→a), las flechas y las etiquetas de forma nativa y correcta; el render
 * manual anterior causaba solapamientos y flechas invertidas.
 *
 * Interacciones (estándar de la app):
 *   - Clic en zona vacía       -> crea un vértice (autonombrado) en esa posición.
 *   - Arrastrar de un nodo a otro -> crea una arista (pide peso si es ponderado).
 *   - Arrastrar un nodo         -> lo reposiciona (se persiste en `posiciones`).
 *   - Clic derecho sobre nodo/arista -> menú Renombrar / Editar peso / Eliminar.
 *
 * Las props y el modelo (`EditorGrafo`, `EditorArista`, `Posiciones`) se
 * mantienen IDÉNTICOS a la versión anterior para no tocar los consumidores.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import cytoscape, {
  type Core,
  type EdgeSingular,
  type EventObject,
  type NodeSingular,
} from 'cytoscape'
import { Box, Menu, MenuItem, Tooltip, Typography } from '@mui/material'
import EditIcon from '@mui/icons-material/Edit'
import PanToolAltIcon from '@mui/icons-material/PanToolAlt'
import { cytoStylesheet, CANVAS_BG } from './cytoStyle'

// ---------------------------------------------------------------------------
// Modelo neutro (idéntico al anterior)
// ---------------------------------------------------------------------------
export interface EditorArista {
  id: string
  inicio: string
  fin: string
  peso?: number
}

export interface EditorGrafo {
  vertices: string[]
  aristas: EditorArista[]
}

export type Posiciones = Record<string, { x: number; y: number }>

interface Props {
  grafo: EditorGrafo
  onChange: (g: EditorGrafo) => void
  onError: (texto: string) => void
  posiciones: Posiciones
  onPosiciones: (p: Posiciones) => void
  dirigido?: boolean
  ponderado?: boolean
  pesoMinimo?: number
  siguienteVertice: (vertices: string[]) => string
  siguienteArista: (aristas: EditorArista[]) => string
  height?: number
}

type MenuState =
  | { tipo: 'nodo'; id: string; x: number; y: number }
  | { tipo: 'arista'; id: string; x: number; y: number }
  | null

function claveUnd(a: string, b: string): string {
  return a < b ? `${a}::${b}` : `${b}::${a}`
}

export function InteractiveDirectedGraphEditor({
  grafo,
  onChange,
  onError,
  posiciones,
  onPosiciones,
  dirigido = false,
  ponderado = false,
  pesoMinimo = Number.MIN_VALUE,
  siguienteVertice,
  siguienteArista,
  height = 380,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const cyRef = useRef<Core | null>(null)
  const [modoEdicion, setModoEdicion] = useState(true)
  const [menu, setMenu] = useState<MenuState>(null)

  // Refs con el estado más reciente para los handlers de Cytoscape (que se
  // registran una sola vez y no deben capturar props "viejas"). Se sincronizan
  // dentro de un efecto (no en el cuerpo del render).
  const grafoRef = useRef(grafo)
  const posRef = useRef(posiciones)
  const modoRef = useRef(modoEdicion)
  const dirigidoRef = useRef(dirigido)
  const ponderadoRef = useRef(ponderado)
  const dragSourceRef = useRef<string | null>(null)
  const crearAristaRef = useRef<(u: string, v: string) => void>(() => {})

  useEffect(() => {
    grafoRef.current = grafo
    posRef.current = posiciones
    modoRef.current = modoEdicion
    dirigidoRef.current = dirigido
    ponderadoRef.current = ponderado
  })

  const pedirPeso = useCallback(
    (actual?: number): number | null => {
      const requisito = pesoMinimo === Number.MIN_VALUE ? 'positivo' : pesoMinimo === 0 ? 'no negativo' : 'finito'
      const txt = window.prompt('Peso de la arista (número ' + requisito + ')', actual != null ? String(actual) : '1')
      if (txt == null) return null
      const p = Number(txt)
      if (!txt.trim() || !Number.isFinite(p) || p < pesoMinimo) {
        onError('El peso debe ser un número ' + requisito + '.')
        return null
      }
      return p
    },
    [onError, pesoMinimo],
  )

  // --- Inicialización única de Cytoscape ---
  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const cy = cytoscape({
      container,
      style: cytoStylesheet(dirigidoRef.current),
      minZoom: 0.3,
      maxZoom: 2.5,
      wheelSensitivity: 0.2,
    })
    cyRef.current = cy

    // Clic en zona vacía -> crear vértice.
    cy.on('tap', (evt: EventObject) => {
      setMenu(null)
      if (evt.target !== cy) return // solo el fondo
      if (!modoRef.current) return
      const g = grafoRef.current
      try {
        const nombre = siguienteVertice(g.vertices)
        if (g.vertices.includes(nombre)) throw new Error('El vértice ya existe.')
        const pos = evt.position
        onPosiciones({ ...posRef.current, [nombre]: { x: pos.x, y: pos.y } })
        onChange({ vertices: [...g.vertices, nombre], aristas: g.aristas })
      } catch (e) {
        onError((e as Error).message)
      }
    })

    // Arrastre nodo->nodo para crear arista: registramos nodo origen en mousedown
    // y comprobamos el nodo bajo el cursor al soltar.
    cy.on('grab', 'node', (evt: EventObject) => {
      dragSourceRef.current = (evt.target as NodeSingular).id()
    })

    cy.on('free', 'node', (evt: EventObject) => {
      const node = evt.target as NodeSingular
      const origen = dragSourceRef.current
      dragSourceRef.current = null
      const pos = node.position()

      // ¿Se soltó sobre otro nodo? -> crear arista; si no, persistir posición.
      const destino = cy
        .nodes()
        .toArray()
        .filter((n: NodeSingular) => n.id() !== node.id())
        .find((n: NodeSingular) => {
          const p = n.position()
          return Math.hypot(p.x - pos.x, p.y - pos.y) < 46
        })

      if (origen && destino && modoRef.current) {
        crearAristaRef.current(origen, destino.id())
        // Devolver el nodo a su posición original (no lo movemos al soltar sobre otro).
        const prev = posRef.current[node.id()]
        if (prev) node.position(prev)
      } else {
        onPosiciones({ ...posRef.current, [node.id()]: { x: pos.x, y: pos.y } })
      }
    })

    // Menú contextual (clic derecho) sobre nodo o arista.
    cy.on('cxttap', 'node', (evt: EventObject) => {
      evt.preventDefault?.()
      const oe = evt.originalEvent as MouseEvent
      setMenu({ tipo: 'nodo', id: (evt.target as NodeSingular).id(), x: oe.clientX, y: oe.clientY })
    })
    cy.on('cxttap', 'edge', (evt: EventObject) => {
      evt.preventDefault?.()
      const oe = evt.originalEvent as MouseEvent
      setMenu({ tipo: 'arista', id: (evt.target as EdgeSingular).data('edgeId'), x: oe.clientX, y: oe.clientY })
    })

    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => cy.resize())
    resize?.observe(container)

    return () => {
      resize?.disconnect()
      cy.destroy()
      cyRef.current = null
    }
    // Solo se monta una vez; los handlers leen refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // --- Crear arista (usa refs para leer el estado actual) ---
  const crearArista = useCallback(
    (u: string, v: string) => {
      const g = grafoRef.current
      try {
        if (u === v) throw new Error('No se permiten lazos.')
        const existe = g.aristas.some((a) =>
          dirigidoRef.current ? a.inicio === u && a.fin === v : claveUnd(a.inicio, a.fin) === claveUnd(u, v),
        )
        if (existe) throw new Error('La arista ya existe.')
        let peso: number | undefined
        if (ponderadoRef.current) {
          const p = pedirPeso()
          if (p === null) return
          peso = p
        }
        const id = siguienteArista(g.aristas)
        onChange({ vertices: g.vertices, aristas: [...g.aristas, { id, inicio: u, fin: v, peso }] })
      } catch (e) {
        onError((e as Error).message)
      }
    },
    [onChange, onError, pedirPeso, siguienteArista],
  )

  // El handler de Cytoscape (registrado una sola vez) invoca esta ref, de modo
  // que siempre usa la última versión de `crearArista`.
  useEffect(() => {
    crearAristaRef.current = crearArista
  }, [crearArista])

  // --- Sincronizar estilo cuando cambia `dirigido` ---
  useEffect(() => {
    const cy = cyRef.current
    if (!cy) return
    cy.style(cytoStylesheet(dirigido))
  }, [dirigido])

  // --- Reconciliar el modelo -> elementos de Cytoscape ---
  useEffect(() => {
    const cy = cyRef.current
    if (!cy) return

    const vivos = new Set(grafo.vertices)
    const aristasVisibles = grafo.aristas.filter((a) => vivos.has(a.inicio) && vivos.has(a.fin))

    cy.batch(() => {
      cy.edges().remove()
      // Nodos: añadir nuevos, quitar los que ya no están, actualizar posición.
      const idsModelo = new Set(grafo.vertices)
      cy.nodes().forEach((n: NodeSingular) => {
        if (!idsModelo.has(n.id())) cy.remove(n)
      })
      grafo.vertices.forEach((v, i) => {
        const n = cy.getElementById(v)
        const pos = posiciones[v] ?? { x: 90 + (i % 5) * 120, y: 70 + Math.floor(i / 5) * 110 }
        if (n.empty()) {
          cy.add({ group: 'nodes', data: { id: v, label: v }, position: { ...pos } })
        } else if (!n.grabbed()) {
          n.position({ ...pos })
        }
      })

      // Aristas: se reconstruyen por completo en cada reconciliación. Es simple y
      // evita el problema de que source/target de una arista son inmutables en
      // Cytoscape (un renombrado de vértice cambia los extremos).
      aristasVisibles.forEach((a, i) => {
        let id = `arista-${i}`
        while (vivos.has(id)) id = `_${id}`
        const label = ponderado && a.peso !== undefined ? `${a.id} (${a.peso})` : a.id
        cy.add({
          group: 'edges',
          data: { id, edgeId: a.id, source: a.inicio, target: a.fin, label, loop: a.inicio === a.fin },
        })
      })
    })
  }, [grafo, posiciones, ponderado])

  const cerrarMenu = () => setMenu(null)

  const eliminarSeleccion = () => {
    if (!menu) return
    try {
      if (menu.tipo === 'nodo') {
        const copia = { ...posiciones }
        delete copia[menu.id]
        onPosiciones(copia)
        onChange({
          vertices: grafo.vertices.filter((v) => v !== menu.id),
          aristas: grafo.aristas.filter((a) => a.inicio !== menu.id && a.fin !== menu.id),
        })
      } else {
        onChange({ vertices: grafo.vertices, aristas: grafo.aristas.filter((a) => a.id !== menu.id) })
      }
    } catch (e) {
      onError((e as Error).message)
    } finally {
      cerrarMenu()
    }
  }

  const renombrarSeleccion = () => {
    if (!menu) return
    const actual = menu.id
    const nuevo = window.prompt(menu.tipo === 'nodo' ? 'Nuevo nombre del vértice:' : 'Nueva etiqueta de la arista:', actual)
    if (nuevo == null) return cerrarMenu()
    const limpio = nuevo.trim()
    if (!limpio || limpio === actual) return cerrarMenu()
    try {
      if (menu.tipo === 'nodo') {
        if (grafo.vertices.includes(limpio)) throw new Error('Ya existe un vértice con ese nombre.')
        const copia = { ...posiciones }
        if (copia[actual]) {
          copia[limpio] = copia[actual]
          delete copia[actual]
        }
        onPosiciones(copia)
        onChange({
          vertices: grafo.vertices.map((v) => (v === actual ? limpio : v)),
          aristas: grafo.aristas.map((a) => ({
            ...a,
            inicio: a.inicio === actual ? limpio : a.inicio,
            fin: a.fin === actual ? limpio : a.fin,
          })),
        })
      } else {
        if (grafo.aristas.some((a) => a.id === limpio)) throw new Error('Ya existe una arista con esa etiqueta.')
        onChange({
          vertices: grafo.vertices,
          aristas: grafo.aristas.map((a) => (a.id === actual ? { ...a, id: limpio } : a)),
        })
      }
    } catch (e) {
      onError((e as Error).message)
    } finally {
      cerrarMenu()
    }
  }

  const editarPeso = () => {
    if (!menu || menu.tipo !== 'arista') return
    const arista = grafo.aristas.find((a) => a.id === menu.id)
    if (!arista) return cerrarMenu()
    const p = pedirPeso(arista.peso)
    if (p === null) return cerrarMenu()
    onChange({
      vertices: grafo.vertices,
      aristas: grafo.aristas.map((a) => (a.id === menu.id ? { ...a, peso: p } : a)),
    })
    cerrarMenu()
  }

  return (
    <Box
      onContextMenuCapture={(event) => event.preventDefault()}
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
      {grafo.vertices.length === 0 && modoEdicion && (
        <Typography
          variant="caption"
          color="#CADCFC"
          sx={{ position: 'absolute', top: 10, left: 0, right: 0, textAlign: 'center', zIndex: 5, pointerEvents: 'none' }}
        >
          Haz clic en el lienzo para crear un vértice · arrastra de un nodo a otro para unir · clic derecho para editar
        </Typography>
      )}

      {/* Lienzo de Cytoscape */}
      <Box ref={containerRef} sx={{ width: '100%', height: '100%' }} />

      {/* Botón de modo edición/vista */}
      <Tooltip
        title={modoEdicion ? 'Modo edición (clic para crear, arrastrar para unir)' : 'Modo vista (solo mover)'}
        placement="right"
      >
        <Box
          component="button"
          onClick={() => setModoEdicion((m) => !m)}
          aria-label="Cambiar modo edición/vista"
          sx={{
            position: 'absolute',
            bottom: 10,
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
            cursor: 'pointer',
          }}
        >
          {modoEdicion ? <EditIcon sx={{ fontSize: 16 }} /> : <PanToolAltIcon sx={{ fontSize: 16 }} />}
        </Box>
      </Tooltip>

      <Menu
        open={menu != null}
        onClose={cerrarMenu}
        anchorReference="anchorPosition"
        anchorPosition={menu ? { top: menu.y, left: menu.x } : undefined}
      >
        <MenuItem disabled sx={{ fontWeight: 700, opacity: 1 }}>
          {menu?.tipo === 'nodo' ? `Vértice ${menu.id}` : `Arista ${menu?.id}`}
        </MenuItem>
        <MenuItem onClick={renombrarSeleccion}>Renombrar</MenuItem>
        {menu?.tipo === 'arista' && ponderado && <MenuItem onClick={editarPeso}>Editar peso</MenuItem>}
        <MenuItem onClick={eliminarSeleccion} sx={{ color: 'error.main' }}>
          Eliminar
        </MenuItem>
      </Menu>
    </Box>
  )
}

export default InteractiveDirectedGraphEditor
