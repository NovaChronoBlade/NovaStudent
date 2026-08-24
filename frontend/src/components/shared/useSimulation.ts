import { useState, useEffect, useRef, useCallback } from 'react'

export interface UseSimulationResult {
  indice: number
  reproduciendo: boolean
  velocidad: number
  setIndice: (idx: number) => void
  setReproduciendo: (repro: boolean) => void
  setVelocidad: (vel: number) => void
  avanzar: () => void
  retroceder: () => void
  reiniciar: () => void
}

export function useSimulation(maxPasos: number, intervalMsInicial = 1000): UseSimulationResult {
  const [indice, setIndice] = useState(0)
  const [reproduciendo, setReproduciendo] = useState(false)
  const [velocidad, setVelocidad] = useState(intervalMsInicial)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const avanzar = useCallback(() => {
    setIndice((prev) => Math.min(maxPasos - 1, prev + 1))
  }, [maxPasos])

  const retroceder = useCallback(() => {
    setIndice((prev) => Math.max(0, prev - 1))
  }, [])

  const reiniciar = useCallback(() => {
    setIndice(0)
    setReproduciendo(false)
  }, [])

  // Limpiar timer al desmontar
  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [])

  // Controlar la reproducción automática
  useEffect(() => {
    if (reproduciendo) {
      // Si ya llegamos al final, no iniciamos
      if (indice >= maxPasos - 1) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setReproduciendo(false)
        return
      }

      intervalRef.current = setInterval(() => {
        setIndice((prev) => {
          if (prev >= maxPasos - 1) {
            setReproduciendo(false)
            if (intervalRef.current) clearInterval(intervalRef.current)
            return prev
          }
          return prev + 1
        })
      }, velocidad)
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }
  }, [reproduciendo, velocidad, maxPasos, indice])

  return {
    indice,
    reproduciendo,
    velocidad,
    setIndice,
    setReproduciendo,
    setVelocidad,
    avanzar,
    retroceder,
    reiniciar,
  }
}
