import { useRef, useState } from 'react'
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, Typography } from '@mui/material'
import { crearArchivoGrafos, leerArchivoGrafos, prepararCarga, type DestinoGrafo, type EntradaGrafo } from '../../algorithms/grafosPersistencia'

interface Props {
  origen: string
  entradas: EntradaGrafo[]
  destino: DestinoGrafo
  nombres?: [string, string]
  onCargar: (entradas: EntradaGrafo[], indice: number) => void
}

interface Pendiente {
  entradas: EntradaGrafo[]
  indice: number
  cambios: string[]
}

export default function ArchivosGrafo({ origen, entradas, destino, nombres, onCargar }: Props) {
  const archivo = useRef<HTMLInputElement>(null)
  const indiceCarga = useRef(0)
  const [pendiente, setPendiente] = useState<Pendiente>()
  const [ocupado, setOcupado] = useState(false)
  const [mensaje, setMensaje] = useState<{ texto: string; severidad: 'success' | 'error' }>()

  function guardar(indice: number, cantidad: number) {
    const datos = crearArchivoGrafos(entradas.slice(indice, indice + cantidad), origen)
    const url = URL.createObjectURL(new Blob([datos], { type: 'application/json' }))
    const enlace = document.createElement('a')
    enlace.href = url
    const sufijo = cantidad === 2 ? '-par' : nombres ? `-${indice + 1}` : ''
    enlace.download = `${origen}${sufijo}.json`
    enlace.click()
    setTimeout(() => URL.revokeObjectURL(url), 0)
  }

  function aplicar(carga: Pendiente) {
    onCargar(carga.entradas, carga.indice)
    setPendiente(undefined)
    setMensaje({ texto: carga.entradas.length === 2 ? 'Se cargaron ambos grafos.' : 'Grafo cargado.', severidad: 'success' })
  }

  async function leer(file: File, indice: number) {
    setOcupado(true)
    setMensaje(undefined)
    try {
      const entrantes = leerArchivoGrafos(await file.text())
      const esPar = indice === -1
      if (entrantes.length !== (esPar ? 2 : 1)) {
        throw new Error(esPar ? 'Selecciona un archivo que contenga dos grafos.' : 'Selecciona un archivo con un solo grafo.')
      }
      const preparados = entrantes.map(entrada => prepararCarga(entrada, destino))
      const carga = {
        entradas: preparados.map(p => p.entrada),
        indice: Math.max(0, indice),
        cambios: preparados.flatMap((p, i) => p.cambios.map(cambio => nombres ? `${nombres[esPar ? i : indice]}: ${cambio}` : cambio)),
      }
      if (carga.cambios.length) setPendiente(carga)
      else aplicar(carga)
    } catch (error) {
      setMensaje({ texto: error instanceof Error ? error.message : 'No se pudo cargar el grafo.', severidad: 'error' })
    } finally {
      setOcupado(false)
    }
  }

  function seleccionar(indice: number) {
    indiceCarga.current = indice
    archivo.current?.click()
  }

  return (
    <Stack spacing={1} sx={{ my: 1 }}>
      <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
        {entradas.map((entrada, i) => (
          <Stack key={i} direction="row" spacing={1}>
            <Button size="small" variant="outlined" disabled={!entrada.grafo.vertices.length} onClick={() => guardar(i, 1)}>
              Guardar{nombres ? ` ${nombres[i]}` : ''}
            </Button>
            <Button size="small" variant="outlined" disabled={ocupado} onClick={() => seleccionar(i)}>
              Cargar{nombres ? ` ${nombres[i]}` : ''}
            </Button>
          </Stack>
        ))}
        {nombres && (
          <Stack direction="row" spacing={1}>
            <Button size="small" variant="outlined" disabled={entradas.some(e => !e.grafo.vertices.length)} onClick={() => guardar(0, 2)}>Guardar ambos</Button>
            <Button size="small" variant="outlined" disabled={ocupado} onClick={() => seleccionar(-1)}>Cargar ambos</Button>
          </Stack>
        )}
      </Stack>
      <input type="file" ref={archivo} hidden accept=".json,application/json" onChange={event => {
        const file = event.currentTarget.files?.[0]
        event.currentTarget.value = ''
        if (file) void leer(file, indiceCarga.current)
      }} />
      {mensaje && <Alert severity={mensaje.severidad} onClose={() => setMensaje(undefined)}>{mensaje.texto}</Alert>}
      <Dialog open={Boolean(pendiente)} onClose={() => setPendiente(undefined)}>
        <DialogTitle>Convertir grafo para este ejercicio</DialogTitle>
        <DialogContent>
          <Typography>Al cargar el archivo se aplicarán estos cambios al grafo importado.</Typography>
          <ul>{pendiente?.cambios.map((cambio, i) => <li key={i}>{cambio}</li>)}</ul>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPendiente(undefined)}>Cancelar</Button>
          <Button variant="contained" onClick={() => { if (pendiente) aplicar(pendiente) }}>Convertir y cargar</Button>
        </DialogActions>
      </Dialog>
    </Stack>
  )
}
