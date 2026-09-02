/**
 * SearchModule — Router del Módulo de Búsqueda.
 * Gestiona la navegación jerárquica:
 *   1. SearchCategorySelector (página intermedia: Búsquedas Internas vs Búsquedas Externas)
 *   2. Si elige "Búsquedas Internas":
 *      - SearchThemeSelector (tarjetas de técnicas internas: Secuencial, Binaria, Hashing, Residuos)
 *      - ArraySearchView (Secuencial o Binaria)
 *      - HashingView
 *      - HuffmanView
 *   3. Si elige "Búsquedas Externas":
 *      - ExternalSearchView (métodos e indexación en memoria secundaria)
 */
import React, { useState } from 'react'
import { SearchCategorySelector, type CategoriaBusqueda } from './SearchCategorySelector'
import { SearchThemeSelector } from './SearchThemeSelector'
import { ArraySearchView } from './ArraySearchView'
import { HashingView } from './HashingView'
import { ResidueTreeView } from './ResidueTreeView'
import { HuffmanView } from './HuffmanView'
import { DigitalTreesView } from './DigitalTreesView'
import { ExternalSearchView } from './ExternalSearchView'
import { HelpDialog } from '../components/busqueda/HelpDialog'
import type { TemaAlgoritmo } from '../algorithms/types'

interface SearchModuleProps {
  onVolverAlInicio: () => void
}

export const SearchModule: React.FC<SearchModuleProps> = ({ onVolverAlInicio }) => {
  const [categoriaActiva, setCategoriaActiva] = useState<CategoriaBusqueda | null>(null)
  const [temaActivo, setTemaActivo] = useState<TemaAlgoritmo | null>(null)
  const [helpOpen, setHelpOpen] = useState(false)

  // 1. Pantalla Intermedia: Selección de Categoría (Internas vs Externas)
  if (categoriaActiva === null) {
    return (
      <SearchCategorySelector
        onSeleccionarCategoria={(cat) => setCategoriaActiva(cat)}
        onVolverAlDashboard={onVolverAlInicio}
      />
    )
  }

  // 2. Búsquedas Externas
  if (categoriaActiva === 'externas') {
    return <ExternalSearchView onVolver={() => setCategoriaActiva(null)} />
  }

  // 3. Búsquedas Internas: Selector de Técnicas
  if (temaActivo === null) {
    return (
      <>
        <SearchThemeSelector
          onSeleccionar={(tema) => setTemaActivo(tema)}
          onAyuda={() => setHelpOpen(true)}
          onVolver={() => setCategoriaActiva(null)}
        />
        <HelpDialog open={helpOpen} onClose={() => setHelpOpen(false)} tipoInicial="secuencial" />
      </>
    )
  }

  // 4. Búsquedas Internas: Vista interactiva del algoritmo seleccionado
  const handleVolverATemasInternos = () => {
    setTemaActivo(null)
  }

  if (temaActivo === 'secuencial' || temaActivo === 'binaria') {
    return <ArraySearchView tipo={temaActivo} onVolver={handleVolverATemasInternos} />
  }

  if (temaActivo === 'hashing') {
    return <HashingView onVolver={handleVolverATemasInternos} />
  }

  if (temaActivo === 'arbol_residuo') {
    return <ResidueTreeView onVolver={handleVolverATemasInternos} />
  }

  if (temaActivo === 'huffman') {
    return <HuffmanView onVolver={handleVolverATemasInternos} />
  }

  if (temaActivo === 'arbol_digital' || temaActivo === 'arbol_residuo') {
    return <DigitalTreesView tipo={temaActivo} onVolver={handleVolverATemasInternos} />
  }

  return (
    <div style={{ textAlign: 'center', padding: '50px' }}>
      <h2>Módulo en construcción: {temaActivo}</h2>
      <button onClick={handleVolverATemasInternos}>Volver</button>
    </div>
  )
}
