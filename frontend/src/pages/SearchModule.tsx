/**
 * SearchModule — Router interno del Módulo de Búsqueda.
 * Gestiona la navegación entre:
 *   1. SearchThemeSelector (tarjetas de selección)
 *   2. ArraySearchView (secuencial o binaria)
 *   3. HashingView
 *
 * El botón "Volver" de los sub-componentes llama a handleVolver(),
 * que regresa a SearchThemeSelector sin reiniciar el flujo completo de App.
 */
import React, { useState } from 'react'
import { SearchThemeSelector } from './SearchThemeSelector'
import { ArraySearchView } from './ArraySearchView'
import { HashingView } from './HashingView'
import { HelpDialog } from '../components/busqueda/HelpDialog'
import type { TemaAlgoritmo } from '../algorithms/types'

interface SearchModuleProps {
  onVolverAlInicio: () => void   // disponible para navegación futura desde sub-vistas
}

export const SearchModule: React.FC<SearchModuleProps> = ({
  onVolverAlInicio: _onVolverAlInicio,  // reservado para fases futuras del MVP
}) => {
  const [temaActivo, setTemaActivo] = useState<TemaAlgoritmo | null>(null)
  const [helpOpen, setHelpOpen] = useState(false)

  const handleSeleccionar = (tema: TemaAlgoritmo) => {
    setTemaActivo(tema)
  }

  const handleVolver = () => {
    setTemaActivo(null) // regresa al selector de tarjetas
  }

  if (temaActivo === null) {
    return (
      <>
        <SearchThemeSelector
          onSeleccionar={handleSeleccionar}
          onAyuda={() => setHelpOpen(true)}
        />
        <HelpDialog open={helpOpen} onClose={() => setHelpOpen(false)} tipoInicial="secuencial" />
      </>
    )
  }

  if (temaActivo === 'secuencial' || temaActivo === 'binaria') {
    return <ArraySearchView tipo={temaActivo} onVolver={handleVolver} />
  }

  return <HashingView onVolver={handleVolver} />
}
