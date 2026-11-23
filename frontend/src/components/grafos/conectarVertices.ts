import type { Core, EventObject, NodeSingular } from 'cytoscape'
import { HIGHLIGHT } from './cytoStyle'

export function conectarVertices(
  cy: Core,
  container: HTMLElement,
  editando: () => boolean,
  crearArista: (origen: string, destino: string) => void,
) {
  let origen: NodeSingular | null = null
  const linea = document.createElement('div')
  Object.assign(linea.style, {
    position: 'absolute',
    height: '2px',
    backgroundColor: HIGHLIGHT,
    pointerEvents: 'none',
    transformOrigin: 'left center',
    zIndex: '1',
  })
  linea.hidden = true
  container.append(linea)

  function cancelar() {
    origen = null
    linea.hidden = true
  }

  cy.on('tapstart', (evt: EventObject) => {
    cancelar()
    if (editando() && evt.target !== cy && evt.target.isNode()) origen = evt.target
  })

  cy.on('tapdrag', (evt: EventObject) => {
    if (!origen || !editando() || !evt.renderedPosition) return
    const inicio = origen.renderedPosition()
    const dx = evt.renderedPosition.x - inicio.x
    const dy = evt.renderedPosition.y - inicio.y
    linea.style.left = `${inicio.x}px`
    linea.style.top = `${inicio.y - 1}px`
    linea.style.width = `${Math.hypot(dx, dy)}px`
    linea.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`
    linea.hidden = false
  })

  cy.on('tapend', (evt: EventObject) => {
    const inicio = origen
    const arrastrando = !linea.hidden
    cancelar()
    if (!inicio || !arrastrando || !editando() || !evt.position) return
    const destino = cy.nodes().toArray().find((nodo) => {
      if (nodo.id() === inicio.id()) return false
      const centro = nodo.position()
      return Math.hypot(evt.position.x - centro.x, evt.position.y - centro.y) <= nodo.outerWidth() / 2
    })
    if (destino) crearArista(inicio.id(), destino.id())
  })

  function cancelarMultitoque(event: TouchEvent) {
    if (event.touches.length > 1) cancelar()
  }

  window.addEventListener('blur', cancelar)
  container.addEventListener('touchstart', cancelarMultitoque)
  container.addEventListener('touchcancel', cancelar)
  return () => {
    window.removeEventListener('blur', cancelar)
    container.removeEventListener('touchstart', cancelarMultitoque)
    container.removeEventListener('touchcancel', cancelar)
    linea.remove()
  }
}
