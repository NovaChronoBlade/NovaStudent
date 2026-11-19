/**
 * InteractiveGraphEditor — edición MANUAL de un grafo no dirigido y sin peso
 * sobre el lienzo con Cytoscape.js (antes React Flow).
 *
 * Interacciones:
 *   - Clic en zona vacía          -> crea un vértice (autonombrado A, B, C...) en esa posición.
 *   - Arrastrar de un nodo a otro -> crea una arista no dirigida (autonombrada e1, e2...).
 *   - Arrastrar un nodo            -> lo reposiciona (se persiste en `posiciones`).
 *   - Clic derecho sobre elemento  -> menú Renombrar / Eliminar.
 */
import { useEffect, useRef, useState } from 'react'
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
import {
  agregarArista,
  agregarVertice,
  claveArista,
  clonarGrafo,
  eliminarArista,
  eliminarVertice,
  type Grafo,
} from '../../algorithms/grafosOperaciones'

interface Props {
  grafo: Grafo
  onChange: (g: Grafo) => void
  onError: (texto: string) => void
  posiciones: Record<string, { x: number; y: number }>
  onPosiciones: (p: Record<string, { x: number; y: number }>) => void
  height?: number
}

type MenuState =
  | { tipo: 'nodo'; id: string; x: number; y: number }
  | { tipo: 'arista'; id: string; x: number; y: number }
  | null

export function InteractiveGraphEditor({
  grafo,
  onChange,
  onError,
  posiciones,
  onPosiciones,
  height = 380,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const cyRef = useRef<Core | null>(null)
  const [modoEdicion, setModoEdicion] = useState(true)
  const [menu, setMenu] = useState<MenuState>(null)

  // Refs con el estado más reciente para los handlers de Cytoscape
  const grafoRef = useRef(grafo)
  const posRef = useRef(posiciones)
  const modoRef = useRef(modoEdicion)
  const dragSourceRef = useRef<string | null>(null)
  const callbacksRef = useRef({ onChange, onError, onPosiciones })

  useEffect(() => {
    grafoRef.current = grafo
    posRef.current = posiciones
    modoRef.current = modoEdicion
    callbacksRef.current = { onChange, onError, onPosiciones }
  }, [grafo, posiciones, modoEdicion, onChange, onError, onPosiciones])

  // --- Inicialización única de Cytoscape ---
  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const cy = cytoscape({
      container,
      style: cytoStylesheet(false),
      minZoom: 0.3,
      maxZoom: 2.5,
      wheelSensitivity: 0.2,
    })
    cyRef.current = cy

    function crearArista(u: string, v: string) {
      try {
        if (u === v) throw new Error('No se permiten bucles en esta simulación.')
        const g = clonarGrafo(grafoRef.current)
        const existe = g.aristas.some((a) => claveArista(a.inicio, a.fin) === claveArista(u, v))
        if (existe) throw new Error('La arista ya existe.')
        agregarArista(g, undefined, u, v)
        callbacksRef.current.onChange(g)
      } catch (e) {
        callbacksRef.current.onError((e as Error).message)
      }
    }

    // Clic en zona vacía -> crear vértice.
    cy.on('tap', (evt: EventObject) => {
      setMenu(null)
      if (evt.target !== cy) return
      if (!modoRef.current) return
      try {
        const g = clonarGrafo(grafoRef.current)
        const nombre = agregarVertice(g)
        const pos = evt.position
        callbacksRef.current.onPosiciones({ ...posRef.current, [nombre]: { x: pos.x, y: pos.y } })
        callbacksRef.current.onChange(g)
      } catch (e) {
        callbacksRef.current.onError((e as Error).message)
      }
    })

    // Arrastre nodo->nodo para crear arista: registramos nodo origen en 'grab'
    // y comprobamos el nodo bajo el cursor al soltar ('free').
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
        crearArista(origen, destino.id())
        // Devolver el nodo a su posición original (no lo movemos al soltar sobre otro).
        const prev = posRef.current[node.id()]
        if (prev) node.position(prev)
      } else {
        callbacksRef.current.onPosiciones({ ...posRef.current, [node.id()]: { x: pos.x, y: pos.y } })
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
  }, [])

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

      // Aristas: se reconstruyen por completo en cada reconciliación.
      aristasVisibles.forEach((a, i) => {
        let id = `arista-${i}`
        while (vivos.has(id)) id = `_${id}`
        cy.add({
          group: 'edges',
          data: {
            id,
            edgeId: a.nombre,
            source: a.inicio,
            target: a.fin,
            label: a.nombre,
            loop: a.inicio === a.fin,
          },
          classes: a.esConexionSuma ? 'suma' : '',
        })
      })
    })
  }, [grafo, posiciones])

  const cerrarMenu = () => setMenu(null)

  const eliminarSeleccion = () => {
    if (!menu) return
    try {
      const g = clonarGrafo(grafo)
      if (menu.tipo === 'nodo') {
        eliminarVertice(g, menu.id)
        const copia = { ...posiciones }
        delete copia[menu.id]
        onPosiciones(copia)
      } else {
        eliminarArista(g, menu.id)
      }
      onChange(g)
    } catch (e) {
      onError((e as Error).message)
    } finally {
      cerrarMenu()
    }
  }

  const renombrarSeleccion = () => {
    if (!menu) return
    const actual = menu.id
    const nuevo = window.prompt(
      menu.tipo === 'nodo' ? 'Nuevo nombre del vértice:' : 'Nuevo nombre de la arista:',
      actual,
    )
    if (nuevo == null) return cerrarMenu()
    const limpio = nuevo.trim()
    if (!limpio || limpio === actual) return cerrarMenu()

    try {
      const g = clonarGrafo(grafo)
      if (menu.tipo === 'nodo') {
        if (g.vertices.includes(limpio)) throw new Error('Ya existe un vértice con ese nombre.')
        g.vertices = g.vertices.map((v) => (v === actual ? limpio : v))
        g.aristas = g.aristas.map((a) => ({
          ...a,
          inicio: a.inicio === actual ? limpio : a.inicio,
          fin: a.fin === actual ? limpio : a.fin,
        }))
        const copia = { ...posiciones }
        if (copia[actual]) {
          copia[limpio] = copia[actual]
          delete copia[actual]
        }
        onPosiciones(copia)
      } else {
        if (g.aristas.some((a) => a.nombre === limpio)) throw new Error('Ya existe una arista con ese nombre.')
        g.aristas = g.aristas.map((a) => (a.nombre === actual ? { ...a, nombre: limpio } : a))
      }
      onChange(g)
    } catch (e) {
      onError((e as Error).message)
    } finally {
      cerrarMenu()
    }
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
      <Box
        ref={containerRef}
        sx={{
          width: '100%',
          height: '100%',
          cursor: modoEdicion ? 'crosshair' : 'default',
        }}
      />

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
        <MenuItem onClick={eliminarSeleccion} sx={{ color: 'error.main' }}>
          Eliminar
        </MenuItem>
      </Menu>
    </Box>
  )
}
