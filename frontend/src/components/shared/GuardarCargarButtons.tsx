/**
 * GuardarCargarButtons — par de botones Guardar/Cargar a archivo .json
 * para el módulo de búsqueda. Encapsula el input file oculto y la validación
 * de formato + compatibilidad entre búsquedas.
 *
 * - Guardar: descarga un .json con la lista de claves de la estructura actual.
 * - Cargar: abre el selector de archivos, valida el .json y, si es compatible
 *   con `tipo`, devuelve las claves (y config) reconstruibles por la vista.
 */
import React, { useRef } from 'react'
import { IconButton, Tooltip } from '@mui/material'
import SaveIcon from '@mui/icons-material/Save'
import FileUploadIcon from '@mui/icons-material/FileUpload'
import type { ConfigEstructura, TemaAlgoritmo } from '../../algorithms/types'
import {
  crearArchivoBusqueda,
  descargarArchivoBusqueda,
  leerArchivoBusqueda,
  type ArchivoBusqueda,
} from '../../algorithms/persistencia'

interface GuardarCargarButtonsProps {
  tipo: TemaAlgoritmo
  /** Claves actuales de la estructura a guardar. */
  claves: (number | string)[]
  /** Config actual (si la vista la maneja). */
  config?: ConfigEstructura
  /** Se invoca con el archivo validado y compatible tras una carga exitosa. */
  onCargar: (archivo: ArchivoBusqueda) => void
  /** Notificación al usuario (éxito / advertencia / error). */
  onMensaje: (mensaje: string, severidad: 'success' | 'warning' | 'error') => void
  /** Deshabilita el botón Guardar cuando no hay nada que persistir. */
  guardarDeshabilitado?: boolean
}

export const GuardarCargarButtons: React.FC<GuardarCargarButtonsProps> = ({
  tipo,
  claves,
  config,
  onCargar,
  onMensaje,
  guardarDeshabilitado = false,
}) => {
  const inputRef = useRef<HTMLInputElement>(null)

  const handleGuardar = () => {
    try {
      const archivo = crearArchivoBusqueda(tipo, claves, config)
      descargarArchivoBusqueda(archivo)
      onMensaje('Estructura guardada en archivo .json.', 'success')
    } catch (e) {
      onMensaje(e instanceof Error ? e.message : 'No se pudo guardar la estructura.', 'error')
    }
  }

  const handleAbrirSelector = () => {
    inputRef.current?.click()
  }

  const handleArchivoSeleccionado = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    // Permite volver a seleccionar el mismo archivo en el futuro.
    e.target.value = ''
    if (!file) return

    const resultado = await leerArchivoBusqueda(file, tipo)
    if (resultado.ok && resultado.archivo) {
      onCargar(resultado.archivo)
      onMensaje(resultado.mensaje, 'success')
    } else {
      onMensaje(resultado.mensaje, resultado.ok ? 'success' : 'error')
    }
  }

  return (
    <>
      <Tooltip title="Guardar estructura en archivo .json">
        <span>
          <IconButton size="small" onClick={handleGuardar} disabled={guardarDeshabilitado}>
            <SaveIcon sx={{ fontSize: 20 }} />
          </IconButton>
        </span>
      </Tooltip>
      <Tooltip title="Cargar estructura desde archivo .json">
        <IconButton size="small" onClick={handleAbrirSelector}>
          <FileUploadIcon sx={{ fontSize: 20 }} />
        </IconButton>
      </Tooltip>
      <input
        ref={inputRef}
        type="file"
        accept="application/json,.json"
        style={{ display: 'none' }}
        onChange={handleArchivoSeleccionado}
      />
    </>
  )
}
