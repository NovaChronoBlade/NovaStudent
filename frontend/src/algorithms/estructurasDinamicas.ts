/**
 * estructurasDinamicas.ts
 * Simula Hashing Extensible (Extendible Hashing) con:
 *  - Directorio global con profundidad global (d)
 *  - Cubetas con profundidad local
 *  - Expansión total (duplicar directorio) o parcial (solo split local)
 *  - Operaciones: Insertar, Buscar, Eliminar con pasos animados
 */

export type TipoReduccion = 'total' | 'parcial'

export interface ConfigDinamica {
  cantidadCubetas: number    // 2^d inicial
  registrosPorCubeta: number // capacidad de cada cubeta
  tamañoClave: number        // bits para la función hash
  tipoReduccion: TipoReduccion
}

export interface Cubeta {
  id: number
  profLocal: number          // profundidad local de la cubeta
  registros: number[]        // claves almacenadas
  capacidad: number
}

export interface EstadoHash {
  profGlobal: number
  directorio: number[]       // directorio[i] = id de la cubeta que apunta
  cubetas: Map<number, Cubeta>
  nextId: number
}

export interface PasoHashDinamico {
  mensaje: string
  fase: 'inicio' | 'busqueda' | 'coincidencia' | 'no_encontrado' | 'insertar' | 'split' | 'duplicar' | 'eliminado' | 'completado'
  dirEntrada: number | null         // entrada del directorio activa
  cubetaActiva: number | null       // id cubeta activa
  registroActivo: number | null     // índice del registro en la cubeta
  // snapshot del estado completo del hash para renderizar
  profGlobal: number
  directorio: number[]
  cubetas: { id: number; profLocal: number; registros: number[]; capacidad: number }[]
}

// ─── helpers ────────────────────────────────────────────────────────────────

function hashBits(clave: number, bits: number): number {
  // Toma los `bits` bits menos significativos
  return clave & ((1 << bits) - 1)
}

function snap(estado: EstadoHash, fase: PasoHashDinamico['fase'], mensaje: string, opts: Partial<PasoHashDinamico> = {}): PasoHashDinamico {
  const cubetas = Array.from(estado.cubetas.values()).map(c => ({ ...c, registros: [...c.registros] }))
  return {
    mensaje,
    fase,
    dirEntrada: null,
    cubetaActiva: null,
    registroActivo: null,
    profGlobal: estado.profGlobal,
    directorio: [...estado.directorio],
    cubetas,
    ...opts,
  }
}

// Clona el estado profundamente
function clonar(e: EstadoHash): EstadoHash {
  const cubetas = new Map<number, Cubeta>()
  e.cubetas.forEach((v, k) => cubetas.set(k, { ...v, registros: [...v.registros] }))
  return { ...e, directorio: [...e.directorio], cubetas }
}

// ─── Crear estado inicial ────────────────────────────────────────────────────

export function crearEstadoInicial(cfg: ConfigDinamica): EstadoHash {
  // profundidad global inicial = log2(cantidadCubetas)
  const d = Math.max(1, Math.round(Math.log2(cfg.cantidadCubetas)))
  const numDirEntradas = 1 << d
  const cubetas = new Map<number, Cubeta>()
  const directorio: number[] = []

  for (let i = 0; i < numDirEntradas; i++) {
    const c: Cubeta = { id: i, profLocal: d, registros: [], capacidad: cfg.registrosPorCubeta }
    cubetas.set(i, c)
    directorio.push(i)
  }

  return { profGlobal: d, directorio, cubetas, nextId: numDirEntradas }
}

// ─── BUSCAR ──────────────────────────────────────────────────────────────────

export function buscarHashDinamico(estado: EstadoHash, clave: number): PasoHashDinamico[] {
  const e = clonar(estado)
  const pasos: PasoHashDinamico[] = []

  pasos.push(snap(e, 'inicio', `Iniciando búsqueda de clave ${clave}. Profundidad global d=${e.profGlobal}.`))

  const bits = hashBits(clave, e.profGlobal)
  pasos.push(snap(e, 'busqueda', `h(${clave}) = ${clave} & ${(1 << e.profGlobal) - 1} = ${bits} → Entrada directorio[${bits}].`, { dirEntrada: bits }))

  const cubetaId = e.directorio[bits]
  const cubeta = e.cubetas.get(cubetaId)!
  pasos.push(snap(e, 'busqueda', `Cargando Cubeta ${cubetaId} (profLocal=${cubeta.profLocal}). Tiene ${cubeta.registros.length} registro(s).`, { dirEntrada: bits, cubetaActiva: cubetaId }))

  const idx = cubeta.registros.indexOf(clave)
  if (idx !== -1) {
    pasos.push(snap(e, 'coincidencia', `¡Clave ${clave} encontrada en Cubeta ${cubetaId}, posición ${idx}!`, { dirEntrada: bits, cubetaActiva: cubetaId, registroActivo: idx }))
  } else {
    pasos.push(snap(e, 'no_encontrado', `Clave ${clave} no encontrada en Cubeta ${cubetaId}.`, { dirEntrada: bits, cubetaActiva: cubetaId }))
  }

  return pasos
}

// ─── INSERTAR ────────────────────────────────────────────────────────────────

export function insertarHashDinamico(estado: EstadoHash, clave: number, cfg: ConfigDinamica): { pasos: PasoHashDinamico[]; nuevoEstado: EstadoHash } {
  const e = clonar(estado)
  const pasos: PasoHashDinamico[] = []

  pasos.push(snap(e, 'inicio', `Insertando clave ${clave}. Profundidad global d=${e.profGlobal}.`))

  // Verificar duplicado
  const bitsChk = hashBits(clave, e.profGlobal)
  const cubetaChk = e.cubetas.get(e.directorio[bitsChk])!
  if (cubetaChk.registros.includes(clave)) {
    pasos.push(snap(e, 'no_encontrado', `Clave ${clave} ya existe en Cubeta ${cubetaChk.id}. No se inserta duplicado.`, { cubetaActiva: cubetaChk.id }))
    return { pasos, nuevoEstado: e }
  }

  // Intentar insertar con posibles splits
  let maxIter = 20
  while (maxIter-- > 0) {
    const bits = hashBits(clave, e.profGlobal)
    pasos.push(snap(e, 'busqueda', `h(${clave}) mod 2^${e.profGlobal} = ${bits} → directorio[${bits}] = Cubeta ${e.directorio[bits]}.`, { dirEntrada: bits }))

    const cubetaId = e.directorio[bits]
    const cubeta = e.cubetas.get(cubetaId)!

    if (cubeta.registros.length < cubeta.capacidad) {
      // Cabe en la cubeta
      cubeta.registros.push(clave)
      cubeta.registros.sort((a, b) => a - b)
      pasos.push(snap(e, 'completado', `Clave ${clave} insertada en Cubeta ${cubetaId}. Registros: [${cubeta.registros.join(', ')}].`, { dirEntrada: bits, cubetaActiva: cubetaId }))
      break
    }

    // Cubeta llena → split
    pasos.push(snap(e, 'split', `Cubeta ${cubetaId} llena (${cubeta.registros.length}/${cubeta.capacidad}). Se realizará un split.`, { dirEntrada: bits, cubetaActiva: cubetaId }))

    if (cubeta.profLocal < e.profGlobal) {
      // Split local (parcial): profLocal < profGlobal → no necesita duplicar directorio
      const nuevaProfLocal = cubeta.profLocal + 1
      const nuevaCubetaId = e.nextId++
      const nuevaCubeta: Cubeta = { id: nuevaCubetaId, profLocal: nuevaProfLocal, registros: [], capacidad: cfg.registrosPorCubeta }
      cubeta.profLocal = nuevaProfLocal
      e.cubetas.set(nuevaCubetaId, nuevaCubeta)

      pasos.push(snap(e, 'split', `Split parcial: Cubeta ${cubetaId} (profLocal ${nuevaProfLocal - 1}→${nuevaProfLocal}). Nueva Cubeta ${nuevaCubetaId}.`, { cubetaActiva: cubetaId }))

      // Reasignar entradas del directorio
      const step = 1 << nuevaProfLocal
      for (let i = 0; i < e.directorio.length; i++) {
        if (e.directorio[i] === cubetaId) {
          // La mitad de las entradas que antes apuntaban a cubetaId ahora apuntan a nuevaCubeta
          if ((i & (step - 1)) === (step >> 1)) {
            e.directorio[i] = nuevaCubetaId
          }
        }
      }

      // Redistribuir registros
      const todosReg = [...cubeta.registros]
      cubeta.registros = []
      nuevaCubeta.registros = []
      for (const r of todosReg) {
        const b = hashBits(r, e.profGlobal)
        const cid = e.directorio[b]
        e.cubetas.get(cid)!.registros.push(r)
      }

      pasos.push(snap(e, 'split', `Registros redistribuidos. Cubeta ${cubetaId}: [${cubeta.registros.join(', ')}]. Cubeta ${nuevaCubetaId}: [${nuevaCubeta.registros.join(', ')}].`))

    } else {
      // Split requiere duplicar directorio
      if (cfg.tipoReduccion === 'total') {
        // Duplicación total del directorio
        e.profGlobal++
        const newDir: number[] = []
        for (const ptr of e.directorio) {
          newDir.push(ptr)
          newDir.push(ptr)
        }
        e.directorio = newDir
        pasos.push(snap(e, 'duplicar', `Reducción TOTAL: directorio duplicado. Nueva profundidad global d=${e.profGlobal}. Entradas: ${e.directorio.length}.`))
      } else {
        // Reducción parcial: igual duplicamos pero solo aumentamos profGlobal localmente
        e.profGlobal++
        const newDir: number[] = []
        for (const ptr of e.directorio) {
          newDir.push(ptr)
          newDir.push(ptr)
        }
        e.directorio = newDir
        pasos.push(snap(e, 'duplicar', `Reducción PARCIAL: directorio extendido localmente. Nueva profundidad global d=${e.profGlobal}.`))
      }
      // Ahora el split local ya puede proceder en la siguiente iteración
    }
  }

  return { pasos, nuevoEstado: e }
}

// ─── ELIMINAR ────────────────────────────────────────────────────────────────

export function eliminarHashDinamico(estado: EstadoHash, clave: number): { pasos: PasoHashDinamico[]; nuevoEstado: EstadoHash } {
  const e = clonar(estado)
  const pasos: PasoHashDinamico[] = []

  // Primero buscar
  const pasosBusq = buscarHashDinamico(e, clave)
  pasos.push(...pasosBusq)

  const encontrado = pasosBusq.some(p => p.fase === 'coincidencia')
  if (!encontrado) {
    pasos.push(snap(e, 'no_encontrado', `Clave ${clave} no encontrada. No se puede eliminar.`))
    return { pasos, nuevoEstado: e }
  }

  // Eliminar
  const bits = hashBits(clave, e.profGlobal)
  const cubetaId = e.directorio[bits]
  const cubeta = e.cubetas.get(cubetaId)!
  cubeta.registros = cubeta.registros.filter(r => r !== clave)

  pasos.push(snap(e, 'eliminado', `Clave ${clave} eliminada de Cubeta ${cubetaId}. Registros restantes: [${cubeta.registros.join(', ')}].`, { dirEntrada: bits, cubetaActiva: cubetaId }))

  // Intentar fusión de cubetas (si profLocal > 1 y la cubeta hermana está vacía o se pueden combinar)
  pasos.push(snap(e, 'completado', `✓ Eliminación completada. Cubeta ${cubetaId} tiene ${cubeta.registros.length} registro(s).`, { cubetaActiva: cubetaId }))

  return { pasos, nuevoEstado: e }
}
