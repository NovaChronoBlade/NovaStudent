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
    setResaltados({})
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

    if (tipo === 'Secuencial') {
      const res: ResultadoSBExterna = resolverSecuencialPorBloques(estado, clave.trim())
      const frames: AnimFrame[] = []
      
      let currResaltados: Record<number, TipoResaltado> = {}
      res.rutaComparacion.forEach((idx, i) => {
        currResaltados = { [idx]: 'comparando' }
        frames.push({
          resaltados: currResaltados,
          mensaje: { texto: `Comparando fin del bloque ${i+1}`, tipo: 'info' }
        })
      })
      res.rutaRecorrido.forEach((idx) => {
        currResaltados = { [idx]: 'buscando' }
        frames.push({
          resaltados: currResaltados,
          mensaje: { texto: `Buscando en posición ${idx}`, tipo: 'info' }
        })
      })
      
      frames.push({
        resaltados: res.encontrado ? { [res.indice]: 'encontrado' } : {},
        mensaje: res.encontrado 
          ? { texto: `Clave "${clave}" encontrada en ${res.pasos} pasos`, tipo: 'success' }
          : { texto: `Clave "${clave}" no encontrada (${res.pasos} pasos)`, tipo: 'danger' }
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
          mensaje: { texto: `Buscando bloque (binaria) - iteración ${i+1}`, tipo: 'info' }
        })
      })
      res.rutaFase2.forEach((idx) => {
        currResaltados = { [idx]: 'buscando' }
        frames.push({
          resaltados: currResaltados,
          mensaje: { texto: `Buscando registro en posición ${idx}`, tipo: 'info' }
        })
      })
      
      frames.push({
        resaltados: res.encontrado ? { [res.indice]: 'encontrado' } : {},
        mensaje: res.encontrado 
          ? { texto: `Clave "${clave}" encontrada en ${res.pasos} pasos`, tipo: 'success' }
          : { texto: `Clave "${clave}" no encontrada (${res.pasos} pasos)`, tipo: 'danger' }
      })
      setFramesBusqueda(frames)
    }
  }, [estado, limpiarAnimacion])

  const eliminar = useCallback((clave: string, tipo: 'Secuencial' | 'Binaria') => {
    if (!estado) { setMensaje({ texto: 'Primero cree la estructura', tipo: 'warning' }); return }
    const err = validarClaveSB(clave.trim(), estado.config.digitosClave)
    if (err) { setMensaje(err); return }

    limpiarAnimacion()

    if (tipo === 'Secuencial') {
      const res = resolverSecuencialPorBloques(estado, clave.trim())
      const frames: AnimFrame[] = []
      let currResaltados: Record<number, TipoResaltado> = {}
      
      res.rutaComparacion.forEach((idx, i) => {
        currResaltados = { [idx]: 'comparando' }
        frames.push({ resaltados: currResaltados, mensaje: { texto: `Comparando fin de bloque ${i+1}`, tipo: 'info' } })
      })
      res.rutaRecorrido.forEach((idx) => {
        currResaltados = { [idx]: 'buscando' }
        frames.push({ resaltados: currResaltados, mensaje: { texto: `Buscando en posición ${idx}`, tipo: 'info' } })
      })
      
      if (!res.encontrado) {
        frames.push({ resaltados: {}, mensaje: { texto: `Clave "${clave}" no encontrada`, tipo: 'danger' } })
      } else {
        frames.push({ resaltados: { [res.indice]: 'eliminando' }, mensaje: { texto: `Eliminando clave en posición ${res.indice}`, tipo: 'warning' } })
        frames.push({ resaltados: {}, mensaje: { texto: `Clave eliminada`, tipo: 'success' } })
      }
      setFramesEliminacion(frames)
      
      if (res.encontrado) {
        const { nuevoEstado } = eliminarClaveSB(estado!, clave.trim())
        setEstado(nuevoEstado)
      }
    } else {
      const res = resolverBinariaExterna(estado, clave.trim())
      const frames: AnimFrame[] = []
      let currResaltados: Record<number, TipoResaltado> = {}
      
      res.rutaFase1.forEach((idx, i) => {
        currResaltados = { [idx]: 'comparando' }
        frames.push({ resaltados: currResaltados, mensaje: { texto: `Comparando bloque (binaria) ${i+1}`, tipo: 'info' } })
      })
      res.rutaFase2.forEach((idx) => {
        currResaltados = { [idx]: 'buscando' }
        frames.push({ resaltados: currResaltados, mensaje: { texto: `Buscando registro en posición ${idx}`, tipo: 'info' } })
      })
      
      if (!res.encontrado) {
        frames.push({ resaltados: {}, mensaje: { texto: `Clave "${clave}" no encontrada`, tipo: 'danger' } })
      } else {
        frames.push({ resaltados: { [res.indice]: 'eliminando' }, mensaje: { texto: `Eliminando clave en posición ${res.indice}`, tipo: 'warning' } })
        frames.push({ resaltados: {}, mensaje: { texto: `Clave eliminada`, tipo: 'success' } })
      }
      setFramesEliminacion(frames)
      
      if (res.encontrado) {
        const { nuevoEstado } = eliminarClaveSB(estado!, clave.trim())
        setEstado(nuevoEstado)
      }
    }
  }, [estado, limpiarAnimacion])

  const limpiar = useCallback(() => {
    if (!estado) return
    limpiarAnimacion()
    setEstado(prev => prev ? { ...prev, datos: [] } : null)
    setResaltados({})
    setMensaje({ texto: 'Estructura limpiada correctamente', tipo: 'success' })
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
    setResaltados({})
    setMensaje({ texto: 'Estructura recuperada', tipo: 'success' })
  }, [])

  const arreglo = estado ? obtenerArregloSB(estado) : []

  return {
    estado, arreglo, mensaje, resaltados, framesBusqueda, framesEliminacion,
    setMensaje, setResaltados, crearEstructura, insertar, buscar, eliminar, limpiar, guardar, recuperar,
  }
}
