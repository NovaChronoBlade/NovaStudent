/**
 * GraphModule — router del Módulo de Grafos.
 *
 * Flujo:
 *   1. GraphThemeSelector: tarjetas de temas (Operaciones, Algoritmos, Coloreado…).
 *   2. Al elegir "Operaciones" -> OperacionesView (con botón volver al selector).
 *
 * Mismo patrón de navegación que SearchModule.
 */
import React, { useState } from 'react'
import { GraphThemeSelector, type TemaGrafo } from './GraphThemeSelector'
import { OperacionesView } from './OperacionesView'

interface GraphModuleProps {
  onVolverAlInicio: () => void
}

export const GraphModule: React.FC<GraphModuleProps> = ({ onVolverAlInicio }) => {
  const [tema, setTema] = useState<TemaGrafo | null>(null)

  if (tema === null) {
    return <GraphThemeSelector onSeleccionar={setTema} onVolver={onVolverAlInicio} />
  }

  if (tema === 'operaciones') {
    return <OperacionesView onVolver={() => setTema(null)} />
  }

  // Temas aún no implementados (el selector los marca como "Próximamente").
  return <GraphThemeSelector onSeleccionar={setTema} onVolver={onVolverAlInicio} />
}

export default GraphModule
