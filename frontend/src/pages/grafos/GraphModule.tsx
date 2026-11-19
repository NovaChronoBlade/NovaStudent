/**
 * GraphModule — router del Módulo de Grafos.
 *
 * Flujo:
 *   1. GraphThemeSelector: tarjetas de temas (Operaciones, Algoritmos, Coloreado…).
 *   2. Abre la vista del tema elegido, con botón para volver al selector.
 *
 * Mismo patrón de navegación que SearchModule.
 */
import React, { useState } from 'react'
import { GraphThemeSelector, type TemaGrafo } from './GraphThemeSelector'
import { OperacionesView } from './OperacionesView'
import { AlgoritmosView } from './AlgoritmosView'
import { MatricesView } from './MatricesView'
import AnalisisGrafoView from './AnalisisGrafoView'
import ConjuntosView from './ConjuntosView'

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

  if (tema === 'algoritmos') {
    return <AlgoritmosView onVolver={() => setTema(null)} />
  }

  if (tema === 'matrices') {
    return <MatricesView onVolver={() => setTema(null)} />
  }

  if (tema === 'coloreado' || tema === 'arboles') {
    return <AnalisisGrafoView tema={tema} onVolver={() => setTema(null)} />
  }

  return <ConjuntosView onVolver={() => setTema(null)} />
}

export default GraphModule
