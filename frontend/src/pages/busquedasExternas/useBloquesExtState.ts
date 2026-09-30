/**
 * useBloquesExtState — Hook compartido para Secuencial y Binaria Externa.
 * Ambos tabs operan sobre el mismo estado de datos (como en camilo).
 */
import { useRef, useState, useCallback } from 'react'
import {
  crearEstadoBloquesExt,
  insertarClaveSB,
  eliminarClaveSB,
  validarClaveSB,
  obtenerArregloSB,
  resolverSecuencialPorBloques,
  resolverBinariaExterna,
  type EstadoBloquesExt,
  type Mensaje,
  type ResultadoSBExterna,
  type ResultadoBinariaExterna,
} from '../../algorithms/externalSearchLogic'

import type { AnimFrame } from '../../components/busquedaExterna/OperationsExt'
export type TipoResaltado = 'comparando' | 'buscando' | 'encontrado' | 'eliminando' | 'insertado'

export interface UseBloquesExtReturn {
  estado: EstadoBloquesExt | null
  arreglo: (string | null)[]
  mensaje: Mensaje | null
  resaltados: Record<number, TipoResaltado>
  framesBusqueda: AnimFrame[]
  framesEliminacion: AnimFrame[]
  setMensaje: (m: Mensaje | null) => void
  setResaltados: (r: Record<number, TipoResaltado>) => void
  setArregloVisual: (arr: (string | null)[] | null) => void
  setFramesBusqueda: (f: AnimFrame[]) => void
  setFramesEliminacion: (f: AnimFrame[]) => void
  crearEstructura: (cantidad: number, digitos: number) => void
  insertar: (clave: string) => void
  buscar: (clave: string, tipo: 'Secuencial' | 'Binaria') => void
  eliminar: (clave: string, tipo: 'Secuencial' | 'Binaria') => void
  limpiar: () => void
  guardar: (tipo: 'Secuencial' | 'Binaria') => void
  recuperar: (tipo: 'Secuencial' | 'Binaria') => void
}

export function useBloquesExtState(): UseBloquesExtReturn {
  const [estado, setEstado] = useState<EstadoBloquesExt | null>(null)
  const [arregloVisual, setArregloVisual] = useState<(string | null)[] | null>(null)
  const [mensaje, setMensaje] = useState<Mensaje | null>(null)
  const [resaltados, setResaltados] = useState<Record<number, TipoResaltado>>({})
  const [framesBusqueda, setFramesBusqueda] = useState<AnimFrame[]>([])
  const [framesEliminacion, setFramesEliminacion] = useState<AnimFrame[]>([])
  const animRef = useRef<ReturnType<typeof setTimeout>[]>([])

  const limpiarAnimacion = useCallback(() => {
    animRef.current.forEach(clearTimeout)
    animRef.current = []
  }, [])

  const crearEstructura = useCallback((cantidad: number, digitos: number) => {
    limpiarAnimacion()
    if (cantidad < 4 || cantidad > 10000) {
      setMensaje({ texto: 'La cantidad debe estar entre 4 y 10000', tipo: 'warning' })
      return
    }
    if (digitos < 1 || digitos > 20) {
      setMensaje({ texto: 'Los dígitos deben estar entre 1 y 20', tipo: 'warning' })
      return
    }
    const nuevo = crearEstadoBloquesExt(cantidad, digitos)
    setEstado(nuevo)
    setArregloVisual(null)
    setResaltados({})
    setFramesBusqueda([])
    setFramesEliminacion([])
    setMensaje({
      texto: `Estructura creada: ${nuevo.config.cantidadBloques} bloques × ${nuevo.config.tamanoBloque}`,
      tipo: 'success',
    })
  }, [limpiarAnimacion])

  const insertar = useCallback((clave: string) => {
    if (!estado) { setMensaje({ texto: 'Primero cree la estructura', tipo: 'warning' }); return }
    const { nuevoEstado, mensaje: m, indice } = insertarClaveSB(estado, clave.trim())
    setMensaje(m)
    if (indice < 0) return
    setEstado(nuevoEstado)
    setArregloVisual(null)
    limpiarAnimacion()
    setResaltados({ [indice]: 'insertado' })
    const t = setTimeout(() => setResaltados({}), 1200)
    animRef.current.push(t)
  }, [estado, limpiarAnimacion])

  const buscar = useCallback((clave: string, tipo: 'Secuencial' | 'Binaria') => {
    if (!estado) { setMensaje({ texto: 'Primero cree la estructura', tipo: 'warning' }); return }
    const err = validarClaveSB(clave.trim(), estado.config.digitosClave)
    if (err) { setMensaje(err); return }
    if (estado.datos.length === 0) { setMensaje({ texto: 'La estructura está vacía', tipo: 'warning' }); return }

    limpiarAnimacion()
    setResaltados({})
    const snapshotActual = obtenerArregloSB(estado)

    if (tipo === 'Secuencial') {
      const res: ResultadoSBExterna = resolverSecuencialPorBloques(estado, clave.trim())
      const frames: AnimFrame[] = []
      
      let currResaltados: Record<number, TipoResaltado> = {}
      res.rutaComparacion.forEach((idx, i) => {
        currResaltados = { [idx]: 'comparando' }
        frames.push({
          resaltados: currResaltados,
          mensaje: { texto: `Paso ${frames.length + 1}: Comparando con el final del bloque ${i + 1}`, tipo: 'info' },
          arregloSnapshot: snapshotActual,
        })
      })
      res.rutaRecorrido.forEach((idx) => {
        currResaltados = { [idx]: 'buscando' }
        frames.push({
          resaltados: currResaltados,
          mensaje: { texto: `Paso ${frames.length + 1}: Buscando en posición ${idx + 1}`, tipo: 'info' },
          arregloSnapshot: snapshotActual,
        })
      })
      
      frames.push({
        resaltados: res.encontrado ? { [res.indice]: 'encontrado' } : {},
        mensaje: res.encontrado 
          ? { texto: `✓ Clave "${clave}" encontrada en posición ${res.indice + 1} (${res.pasos} pasos)`, tipo: 'success' }
          : { texto: `✕ Clave "${clave}" no encontrada (${res.pasos} pasos)`, tipo: 'danger' },
        arregloSnapshot: snapshotActual,
      })
      setFramesBusqueda(frames)

    } else {
      const res: ResultadoBinariaExterna = resolverBinariaExterna(estado, clave.trim())
      const frames: AnimFrame[] = []
      
      let currResaltados: Record<number, TipoResaltado> = {}
      res.rutaFase1.forEach((idx, i) => {
        currResaltados = { [idx]: 'comparando' }
        frames.push({
          resaltados: currResaltados,
          mensaje: { texto: `Fase 1 (Binaria): Evaluando bloque candidato en iteración ${i + 1}`, tipo: 'info' },
          arregloSnapshot: snapshotActual,
        })
      })
      res.rutaFase2.forEach((idx) => {
        currResaltados = { [idx]: 'buscando' }
        frames.push({
          resaltados: currResaltados,
          mensaje: { texto: `Fase 2: Inspeccionando registro en posición ${idx + 1}`, tipo: 'info' },
          arregloSnapshot: snapshotActual,
        })
      })
      
      frames.push({
        resaltados: res.encontrado ? { [res.indice]: 'encontrado' } : {},
        mensaje: res.encontrado 
          ? { texto: `✓ Clave "${clave}" encontrada en posición ${res.indice + 1} (${res.pasos} pasos)`, tipo: 'success' }
          : { texto: `✕ Clave "${clave}" no encontrada (${res.pasos} pasos)`, tipo: 'danger' },
        arregloSnapshot: snapshotActual,
      })
      setFramesBusqueda(frames)
    }
  }, [estado, limpiarAnimacion])

  const eliminar = useCallback((clave: string, tipo: 'Secuencial' | 'Binaria') => {
    if (!estado) { setMensaje({ texto: 'Primero cree la estructura', tipo: 'warning' }); return }
    const err = validarClaveSB(clave.trim(), estado.config.digitosClave)
    if (err) { setMensaje(err); return }

    limpiarAnimacion()
    const snapshotConClave = obtenerArregloSB(estado)

    if (tipo === 'Secuencial') {
      const res = resolverSecuencialPorBloques(estado, clave.trim())
      const frames: AnimFrame[] = []
      let currResaltados: Record<number, TipoResaltado> = {}
      
      res.rutaComparacion.forEach((idx, i) => {
        currResaltados = { [idx]: 'comparando' }
        frames.push({
          resaltados: currResaltados,
          mensaje: { texto: `Paso ${frames.length + 1}: Comparando con fin del bloque ${i + 1}`, tipo: 'info' },
          arregloSnapshot: snapshotConClave,
        })
      })
      res.rutaRecorrido.forEach((idx) => {
        currResaltados = { [idx]: 'buscando' }
        frames.push({
          resaltados: currResaltados,
          mensaje: { texto: `Paso ${frames.length + 1}: Buscando en posición ${idx + 1}`, tipo: 'info' },
          arregloSnapshot: snapshotConClave,
        })
      })
      
      if (!res.encontrado) {
        frames.push({
          resaltados: {},
          mensaje: { texto: `Clave "${clave}" no encontrada. No se puede eliminar.`, tipo: 'danger' },
          arregloSnapshot: snapshotConClave,
        })
        setMensaje({ texto: `Clave "${clave}" no encontrada`, tipo: 'danger' })
      } else {
        const { nuevoEstado, mensaje: mElim } = eliminarClaveSB(estado, clave.trim())
        const snapshotSinClave = obtenerArregloSB(nuevoEstado)

        // Frame de marcado para eliminación (el elemento sigue visible en rojo)
        frames.push({
          resaltados: { [res.indice]: 'eliminando' },
          mensaje: { texto: `Clave "${clave}" localizada en posición ${res.indice + 1}. Marcando para eliminar...`, tipo: 'warning' },
          arregloSnapshot: snapshotConClave,
        })
        // Frame final: se remueve de la estructura con éxito
        frames.push({
          resaltados: {},
          mensaje: mElim,
          arregloSnapshot: snapshotSinClave,
        })
        
        setEstado(nuevoEstado)
      }
      setFramesEliminacion(frames)
      
    } else {
      const res = resolverBinariaExterna(estado, clave.trim())
      const frames: AnimFrame[] = []
      let currResaltados: Record<number, TipoResaltado> = {}
      
      res.rutaFase1.forEach((idx, i) => {
        currResaltados = { [idx]: 'comparando' }
        frames.push({
          resaltados: currResaltados,
          mensaje: { texto: `Fase 1 (Binaria): Evaluando bloque ${i + 1}`, tipo: 'info' },
          arregloSnapshot: snapshotConClave,
        })
      })
      res.rutaFase2.forEach((idx) => {
        currResaltados = { [idx]: 'buscando' }
        frames.push({
          resaltados: currResaltados,
          mensaje: { texto: `Fase 2: Inspeccionando registro en posición ${idx + 1}`, tipo: 'info' },
          arregloSnapshot: snapshotConClave,
        })
      })
      
      if (!res.encontrado) {
        frames.push({
          resaltados: {},
          mensaje: { texto: `Clave "${clave}" no encontrada. No se puede eliminar.`, tipo: 'danger' },
          arregloSnapshot: snapshotConClave,
        })
        setMensaje({ texto: `Clave "${clave}" no encontrada`, tipo: 'danger' })
      } else {
        const { nuevoEstado, mensaje: mElim } = eliminarClaveSB(estado, clave.trim())
        const snapshotSinClave = obtenerArregloSB(nuevoEstado)

        // Frame de marcado para eliminación (el elemento sigue visible en rojo)
        frames.push({
          resaltados: { [res.indice]: 'eliminando' },
          mensaje: { texto: `Clave "${clave}" localizada en posición ${res.indice + 1}. Marcando para eliminar...`, tipo: 'warning' },
          arregloSnapshot: snapshotConClave,
        })
        // Frame final: se remueve de la estructura con éxito
        frames.push({
          resaltados: {},
          mensaje: mElim,
          arregloSnapshot: snapshotSinClave,
        })
        
        setEstado(nuevoEstado)
      }
      setFramesEliminacion(frames)
    }
  }, [estado, limpiarAnimacion])

  const limpiar = useCallback(() => {
    if (!estado) return
    limpiarAnimacion()
    setEstado(prev => prev ? { ...prev, datos: [] } : null)
    setArregloVisual(null)
    setResaltados({})
    setFramesBusqueda([])
    setFramesEliminacion([])
    setMensaje({ texto: 'Estructura y operaciones limpiadas correctamente', tipo: 'success' })
  }, [estado, limpiarAnimacion])

  const guardar = useCallback((tipo: 'Secuencial' | 'Binaria') => {
    if (!estado) return
    const key = `novaext_sbext_${tipo.toLowerCase()}`
    localStorage.setItem(key, JSON.stringify({ estado }))
    setMensaje({ texto: 'Estructura guardada', tipo: 'success' })
  }, [estado])

  const recuperar = useCallback((tipo: 'Secuencial' | 'Binaria') => {
    const key = `novaext_sbext_${tipo.toLowerCase()}`
    const raw = localStorage.getItem(key)
    if (!raw) { setMensaje({ texto: 'No hay estado guardado', tipo: 'warning' }); return }
    const parsed = JSON.parse(raw)
    setEstado(parsed.estado)
    setArregloVisual(null)
    setResaltados({})
    setFramesBusqueda([])
    setFramesEliminacion([])
    setMensaje({ texto: 'Estructura recuperada', tipo: 'success' })
  }, [])

  const arreglo = arregloVisual || (estado ? obtenerArregloSB(estado) : [])

  return {
    estado, arreglo, mensaje, resaltados, framesBusqueda, framesEliminacion,
    setMensaje, setResaltados, setArregloVisual, setFramesBusqueda, setFramesEliminacion,
    crearEstructura, insertar, buscar, eliminar, limpiar, guardar, recuperar,
  }
}
