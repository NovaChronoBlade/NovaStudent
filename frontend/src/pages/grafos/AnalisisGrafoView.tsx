import { useRef, useState } from 'react'
import { Alert, Box, Button, Card, CardContent, Chip, Container, MenuItem, Stack, TextField, Typography } from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import PlayArrowIcon from '@mui/icons-material/PlayArrow'
import RestartAltIcon from '@mui/icons-material/RestartAlt'
import { GraphCanvas } from '../../components/grafos/GraphCanvas'
import { InteractiveDirectedGraphEditor, type EditorArista, type EditorGrafo, type Posiciones } from '../../components/grafos/InteractiveDirectedGraphEditor'
import { siguienteNombreArista, siguienteNombreVertice } from '../../algorithms/grafosOperaciones'
import { centroArbol, colorearGrafo, distanciaArboles, expansionMinima, pesoTotal, validarGrafo } from '../../algorithms/grafosAnalisis'

const MODOS = {
  vertices: 'Coloreado de vértices',
  aristas: 'Coloreado de aristas',
  centro: 'Centro o bicentro',
  expansion: 'Árbol de expansión mínimo',
  distancia: 'Distancia entre dos árboles',
}

type Modo = keyof typeof MODOS
type Resultado =
  | { tipo: 'color'; datos: ReturnType<typeof colorearGrafo> }
  | { tipo: 'centro'; datos: ReturnType<typeof centroArbol> }
  | { tipo: 'expansion'; datos: EditorArista[] }
  | { tipo: 'distancia'; datos: ReturnType<typeof distanciaArboles> }

const VACIO: EditorGrafo = { vertices: [], aristas: [] }

function grafoCanvas(grafo: EditorGrafo) {
  return { vertices: grafo.vertices, aristas: grafo.aristas.map(a => ({ ...a, nombre: a.id })) }
}

function leerGrafo(valor: unknown, ponderado: boolean): { grafo: EditorGrafo; posiciones: Posiciones } {
  if (!valor || typeof valor !== 'object') throw new Error('Archivo de grafo inválido.')
  const { vertices, aristas, posiciones } = valor as Record<string, unknown>
  if (!Array.isArray(vertices) || !Array.isArray(aristas)) throw new Error('El archivo debe contener vértices y aristas.')
  const puntos = new Map<string, { x: number; y: number }>()
  const ids = vertices.map(v => {
    const id = typeof v === 'string' ? v : v?.id
    if (typeof id !== 'string' || !id.trim()) throw new Error('El archivo contiene un vértice inválido.')
    const punto = posiciones && typeof posiciones === 'object' && Object.hasOwn(posiciones, id)
      ? (posiciones as Posiciones)[id]
      : v
    if (Number.isFinite(punto?.x) && Number.isFinite(punto?.y)) puntos.set(id, { x: punto.x, y: punto.y })
    return id
  })
  const nodos = new Set(ids)
  if (nodos.size !== ids.length) throw new Error('El archivo contiene vértices repetidos.')
  const enlaces = aristas.map((a, i): EditorArista => {
    if (!a || !nodos.has(a.inicio) || !nodos.has(a.fin)) throw new Error('El archivo contiene una arista con extremos desconocidos.')
    const etiqueta = a.id ?? a.nombre ?? `e${i + 1}`
    const id = typeof etiqueta === 'string' && etiqueta ? etiqueta : `e${i + 1}`
    const peso = ponderado ? Number(a.peso ?? 1) : undefined
    if (peso !== undefined && (!Number.isFinite(peso) || peso <= 0)) throw new Error('Los pesos deben ser números positivos.')
    return { id, inicio: a.inicio, fin: a.fin, peso }
  })
  if (new Set(enlaces.map(a => a.id)).size !== enlaces.length) throw new Error('El archivo contiene aristas con el mismo identificador.')
  const grafo = { vertices: ids, aristas: enlaces }
  if (ids.length) validarGrafo(grafo)
  return { grafo, posiciones: Object.fromEntries(puntos) }
}

function ResultadoAnalisis({ resultado, grafo, modo }: { resultado: Resultado; grafo: EditorGrafo; modo: Modo }) {
  const [paso, setPaso] = useState(0)
  if (resultado.tipo === 'color') {
    const { numero, colores, combinaciones } = resultado.datos
    const paleta = new Map(Array.from(colores, ([id, color]) => [id, `hsl(${Math.round(color * 137.508) % 360}, 68%, 34%)`]))
    const esAristas = modo === 'aristas'
    const etiquetas = new Map(grafo.aristas.map(a => [a.id, `${a.inicio}–${a.fin}`]))
    return (
      <Stack spacing={2}>
        <Typography>{esAristas ? 'Índice cromático' : 'Número cromático'} = {numero}</Typography>
        {combinaciones !== undefined && <Typography>P({numero}) = {combinaciones.toString()} coloraciones</Typography>}
        <GraphCanvas grafo={grafoCanvas(grafo)} coloresVertices={esAristas ? undefined : paleta} coloresAristas={esAristas ? paleta : undefined} />
        <Stack direction="row" useFlexGap spacing={1} sx={{ flexWrap: 'wrap' }}>
          {Array.from({ length: numero }, (_, i) => {
            const clase = [...colores].filter(([, color]) => color === i).map(([id]) => id)
            return <Chip key={i} label={`C${i + 1} = {${clase.map(id => esAristas ? etiquetas.get(id) : id).join(', ')}}`} sx={{ bgcolor: paleta.get(clase[0]), color: '#fff' }} />
          })}
        </Stack>
      </Stack>
    )
  }
  if (resultado.tipo === 'centro') {
    const { centro, pasos } = resultado.datos
    const eliminados = new Set(pasos.slice(0, paso).flat())
    const actual = {
      vertices: grafo.vertices.filter(v => !eliminados.has(v)),
      aristas: grafo.aristas.filter(a => !eliminados.has(a.inicio) && !eliminados.has(a.fin)),
    }
    const resaltados = pasos[paso] ?? centro
    return (
      <Stack spacing={2}>
        <Typography>{centro.length === 1 ? 'Centro' : 'Bicentro'} = {'{'}{centro.join(', ')}{'}'}</Typography>
        <GraphCanvas grafo={grafoCanvas(actual)} coloresVertices={new Map(resaltados.map(v => [v, '#0B8043']))} />
        <Typography aria-live="polite">{paso < pasos.length ? `Poda ${paso + 1}. Hojas que se retiran: ${resaltados.join(', ')}` : 'Vértices centrales restantes'}</Typography>
        <Stack direction="row" spacing={1}>
          <Button disabled={paso === 0} onClick={() => setPaso(paso - 1)}>Anterior</Button>
          <Button disabled={paso === pasos.length} onClick={() => setPaso(paso + 1)}>Siguiente</Button>
        </Stack>
      </Stack>
    )
  }
  const listarAristas = (aristas: EditorArista[]) => aristas.map(a => `${a.inicio}–${a.fin} (${a.peso ?? 1})`).join(', ') || '∅'
  if (resultado.tipo === 'expansion') {
    const complemento = grafo.aristas.filter(a => !resultado.datos.includes(a))
    const colores = new Map([
      ...resultado.datos.map(a => [a.id, '#0B8043'] as const),
      ...complemento.map(a => [a.id, '#C62828'] as const),
    ])
    return (
      <Stack spacing={2}>
        <Typography>Peso mínimo = {pesoTotal(resultado.datos)}</Typography>
        <GraphCanvas
          grafo={grafoCanvas(grafo)}
          coloresAristas={colores}
          etiquetasAristas={new Map(grafo.aristas.map(a => [a.id, String(a.peso ?? 1)]))}
        />
        <Typography>Aristas del árbol (verde) · {listarAristas(resultado.datos)}</Typography>
        <Typography>Aristas restantes (rojo) · {listarAristas(complemento)}</Typography>
      </Stack>
    )
  }
  const { union, interseccion, distancia } = resultado.datos
  return (
    <Stack spacing={1}>
      <Typography>Unión · {listarAristas(union)}</Typography>
      <Typography>Intersección · {listarAristas(interseccion)}</Typography>
      <Typography sx={{ fontWeight: 700 }}>d(T1, T2) = ({pesoTotal(union)} − {pesoTotal(interseccion)}) / 2 = {distancia}</Typography>
    </Stack>
  )
}

function EspacioAnalisis({ modo }: { modo: Modo }) {
  const [grafos, setGrafos] = useState([VACIO, VACIO])
  const [posiciones, setPosiciones] = useState<Posiciones[]>([{}, {}])
  const [calculo, setCalculo] = useState<{ modo: Modo; resultado: Resultado }>()
  const resultado = calculo?.modo === modo ? calculo.resultado : undefined
  const [revision, setRevision] = useState(0)
  const [error, setError] = useState('')
  const archivo = useRef<HTMLInputElement>(null)
  const doble = modo === 'distancia'
  const ponderado = modo === 'expansion' || doble

  function setResultado(resultado?: Resultado) {
    setCalculo(resultado && { modo, resultado })
  }

  function calcular() {
    setResultado(undefined)
    setError('')
    try {
      switch (modo) {
        case 'vertices':
        case 'aristas':
          setResultado({ tipo: 'color', datos: colorearGrafo(grafos[0], modo === 'aristas') })
          break
        case 'centro':
          setResultado({ tipo: 'centro', datos: centroArbol(grafos[0]) })
          break
        case 'expansion':
          setResultado({ tipo: 'expansion', datos: expansionMinima(grafos[0]) })
          break
        case 'distancia':
          setResultado({ tipo: 'distancia', datos: distanciaArboles(grafos[0], grafos[1]) })
          break
      }
      setRevision(i => i + 1)
    } catch (error) {
      setError((error as Error).message)
    }
  }

  function guardar() {
    const entradas = grafos.map((grafo, i) => ({ ...grafo, posiciones: posiciones[i] }))
    const datos = doble ? { t1: entradas[0], t2: entradas[1] } : entradas[0]
    const url = URL.createObjectURL(new Blob([JSON.stringify(datos, null, 2)], { type: 'application/json' }))
    const enlace = document.createElement('a')
    enlace.href = url
    enlace.download = `grafos-${modo}.json`
    enlace.click()
    setTimeout(() => URL.revokeObjectURL(url), 0)
  }

  async function cargar(file: File) {
    try {
      const datos = JSON.parse(await file.text())
      const entradas = (doble ? [datos.t1, datos.t2] : [datos]).map(g => leerGrafo(g, ponderado))
      setGrafos([entradas[0].grafo, entradas[1]?.grafo ?? VACIO])
      setPosiciones([entradas[0].posiciones, entradas[1]?.posiciones ?? {}])
      setResultado(undefined)
      setError('')
    } catch (error) {
      setError((error as Error).message)
    }
  }

  return (
    <Stack spacing={2}>
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: doble ? 'repeat(2, minmax(0, 1fr))' : '1fr' } }}>
        {grafos.slice(0, doble ? 2 : 1).map((grafo, i) => (
          <Card key={i}>
            <CardContent>
              <Typography variant="h6" gutterBottom>{doble ? `Árbol T${i + 1}` : 'Grafo de entrada'}</Typography>
              <InteractiveDirectedGraphEditor
                grafo={grafo}
                posiciones={posiciones[i]}
                onPosiciones={p => setPosiciones(prev => prev.map((actual, j) => i === j ? p : actual))}
                onChange={g => {
                  setGrafos(prev => prev.map((actual, j) => i === j ? g : actual))
                  setResultado(undefined)
                  setError('')
                }}
                onError={setError}
                siguienteVertice={vertices => siguienteNombreVertice({ vertices, aristas: [] })}
                siguienteArista={aristas => siguienteNombreArista(grafoCanvas({ vertices: [], aristas }))}
                ponderado={ponderado}
              />
            </CardContent>
          </Card>
        ))}
      </Box>
      <Stack direction="row" useFlexGap spacing={1} sx={{ flexWrap: 'wrap' }}>
        <Button variant="contained" startIcon={<PlayArrowIcon />} onClick={calcular}>Calcular</Button>
        <Button variant="outlined" startIcon={<RestartAltIcon />} onClick={() => {
          setGrafos([VACIO, VACIO])
          setPosiciones([{}, {}])
          setResultado(undefined)
          setError('')
        }}>Limpiar</Button>
        <Button onClick={guardar} disabled={!grafos.some(g => g.vertices.length)}>Guardar</Button>
        <Button onClick={() => archivo.current?.click()}>Cargar</Button>
        <input ref={archivo} type="file" accept=".json,application/json" hidden onChange={event => {
          const file = event.currentTarget.files?.[0]
          event.currentTarget.value = ''
          if (file) void cargar(file)
        }} />
      </Stack>
      {error && <Alert severity="error">{error}</Alert>}
      {resultado && (
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>Resultado</Typography>
            <ResultadoAnalisis key={revision} resultado={resultado} grafo={grafos[0]} modo={modo} />
          </CardContent>
        </Card>
      )}
    </Stack>
  )
}

export default function AnalisisGrafoView({ tema, onVolver }: { tema: 'coloreado' | 'arboles'; onVolver: () => void }) {
  const coloreado = tema === 'coloreado'
  const modos: Modo[] = coloreado ? ['vertices', 'aristas'] : ['centro', 'expansion', 'distancia']
  const [modo, setModo] = useState(modos[0])
  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Stack spacing={2.5}>
        <Button variant="outlined" size="small" startIcon={<ArrowBackIcon />} onClick={onVolver} sx={{ alignSelf: 'flex-start' }}>Volver a Grafos</Button>
        <Typography variant="h4" sx={{ fontFamily: 'var(--font-title)', color: 'primary.main' }}>
          {coloreado ? 'Coloreado' : 'Árboles como grafos'}
        </Typography>
        <TextField select size="small" label="Operación" value={modo} onChange={e => setModo(e.target.value as Modo)} sx={{ width: { xs: '100%', sm: 320 } }}>
          {modos.map(id => <MenuItem key={id} value={id}>{MODOS[id]}</MenuItem>)}
        </TextField>
        {coloreado ? <EspacioAnalisis modo={modo} /> : modos.map(id => (
          <Box key={id} hidden={id !== modo}>
            <EspacioAnalisis modo={id} />
          </Box>
        ))}
      </Stack>
    </Container>
  )
}
