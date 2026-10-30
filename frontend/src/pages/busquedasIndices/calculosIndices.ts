import type {
  TipoIndice,
  UnNivelCalculo,
  MultinivelCalculo,
  RutaBusquedaRegistro,
  PasoRutaAcceso,
} from './types'

export const PRESETS_INDICES = [
  {
    nombre: 'Caso Clásico (80,000 reg / 1 KB)',
    tipo: 'primario' as TipoIndice,
    r: 80000,
    B: 1024,
    R: 120,
    Ri: 15,
    descripcion: 'Ejemplo representativo de libro de texto con bloque estándar de 1024 B.',
  },
  {
    nombre: 'Archivo Mediano (20,000 reg / 512 B)',
    tipo: 'primario' as TipoIndice,
    r: 20000,
    B: 512,
    R: 64,
    Ri: 12,
    descripcion: 'Estructura compacta con registros de 64 bytes y bloques de 512 bytes.',
  },
  {
    nombre: 'Secundario Denso (10,000 reg / 1 KB)',
    tipo: 'secundario' as TipoIndice,
    r: 10000,
    B: 1024,
    R: 120,
    Ri: 16,
    descripcion: 'Índice secundario con una entrada por cada registro individual de datos.',
  },
  {
    nombre: 'Caso Didáctico Pequeño (600 reg / 256 B)',
    tipo: 'primario' as TipoIndice,
    r: 600,
    B: 256,
    R: 32,
    Ri: 8,
    descripcion: 'Ideal para visualizar todos los bloques completos sin omisiones.',
  },
]

export function calcularUnNivel(
  tipo: TipoIndice,
  r: number,
  B: number,
  R: number,
  Ri: number
): UnNivelCalculo {
  if (r <= 0 || B <= 0 || R <= 0 || Ri <= 0) {
    throw new Error('Todos los parámetros deben ser enteros positivos mayores que cero.')
  }
  if (R > B) {
    throw new Error('El tamaño del registro de datos (R) no puede exceder el tamaño del bloque (B).')
  }
  if (Ri > B) {
    throw new Error('El tamaño del registro de índice (Ri) no puede exceder el tamaño del bloque (B).')
  }

  const bfr = Math.floor(B / R)
  const b = Math.ceil(r / bfr)
  const bfri = Math.floor(B / Ri)
  const ri = tipo === 'primario' ? b : r
  const bi = Math.ceil(ri / bfri)

  const accesosSinIndice = Math.ceil(Math.log2(b))
  const accesosConIndice = Math.ceil(Math.log2(bi)) + 1

  const mejoraPorcentual =
    accesosSinIndice > 0
      ? Math.max(0, Math.round(((accesosSinIndice - accesosConIndice) / accesosSinIndice) * 100))
      : 0

  return {
    tipo,
    r,
    B,
    R,
    Ri,
    bfr,
    b,
    bfri,
    ri,
    bi,
    accesosSinIndice,
    accesosConIndice,
    mejoraPorcentual,
  }
}

export function calcularMultinivel(
  tipo: TipoIndice,
  r: number,
  B: number,
  R: number,
  Ri: number
): MultinivelCalculo {
  if (r <= 0 || B <= 0 || R <= 0 || Ri <= 0) {
    throw new Error('Todos los parámetros deben ser enteros positivos mayores que cero.')
  }
  if (R > B) {
    throw new Error('El tamaño del registro de datos (R) no puede exceder el tamaño del bloque (B).')
  }
  if (Ri > B) {
    throw new Error('El tamaño del registro de índice (Ri) no puede exceder el tamaño del bloque (B).')
  }

  const bfr = Math.floor(B / R)
  const b = Math.ceil(r / bfr)
  const bfri = Math.floor(B / Ri)
  const fo = bfri
  const riBase = tipo === 'primario' ? b : r

  const niveles: { nivel: number; riEntradas: number; bloques: number }[] = []
  let riActual = riBase

  while (true) {
    const bloques = Math.ceil(riActual / fo)
    niveles.push({
      nivel: niveles.length + 1,
      riEntradas: riActual,
      bloques,
    })
    if (bloques <= 1) break
    riActual = bloques
  }

  const t = niveles.length
  const tLog = fo > 1 && riBase > 0 ? Math.log(riBase) / Math.log(fo) : 1
  const accesos = t + 1
  const accesosSinIndice = Math.ceil(Math.log2(b))

  const mejoraPorcentual =
    accesosSinIndice > 0
      ? Math.max(0, Math.round(((accesosSinIndice - accesos) / accesosSinIndice) * 100))
      : 0

  return {
    tipo,
    r,
    B,
    R,
    Ri,
    bfr,
    b,
    bfri,
    fo,
    riBase,
    niveles,
    t,
    tLog,
    accesos,
    accesosSinIndice,
    mejoraPorcentual,
  }
}

export function calcularRutaUnNivel(p: UnNivelCalculo, regNum: number): RutaBusquedaRegistro {
  const k = Math.min(Math.max(1, regNum), p.r)
  const bloqueDato = Math.ceil(k / p.bfr)
  const posicionEnBloque = ((k - 1) % p.bfr) + 1

  const pasos: PasoRutaAcceso[] = []

  let bloqueIndice = 1
  let entradaIndice = 1

  if (p.tipo === 'primario') {
    entradaIndice = bloqueDato
    bloqueIndice = Math.ceil(entradaIndice / p.bfri)
    pasos.push({
      nivel: 'Índice de 1 Nivel (Primario)',
      bloque: bloqueIndice,
      entrada: entradaIndice,
      descripcion: `Búsqueda binaria en bloques de índice: se ubica el bloque B${bloqueIndice} con entrada clave hacia el bloque de datos B${bloqueDato}.`,
    })
  } else {
    entradaIndice = k
    bloqueIndice = Math.ceil(entradaIndice / p.bfri)
    pasos.push({
      nivel: 'Índice de 1 Nivel (Secundario)',
      bloque: bloqueIndice,
      entrada: entradaIndice,
      descripcion: `Búsqueda binaria en bloques de índice denso: se ubica el bloque B${bloqueIndice} con entrada para el registro ${k}, apuntando al bloque de datos B${bloqueDato}.`,
    })
  }

  pasos.push({
    nivel: 'Archivo de Datos',
    bloque: bloqueDato,
    entrada: posicionEnBloque,
    descripcion: `Acceso al disco en bloque B${bloqueDato} para leer el registro ${k} en la posición ${posicionEnBloque}.`,
  })

  return {
    registroBuscado: k,
    bloqueDato,
    posicionEnBloque,
    pasos,
    totalAccesos: p.accesosConIndice,
    accesosSinIndice: p.accesosSinIndice,
  }
}

export function calcularRutaMultinivel(p: MultinivelCalculo, regNum: number): RutaBusquedaRegistro {
  const k = Math.min(Math.max(1, regNum), p.r)
  const bloqueDato = Math.ceil(k / p.bfr)
  const posicionEnBloque = ((k - 1) % p.bfr) + 1

  const pasos: PasoRutaAcceso[] = []

  // De nivel t (raíz) hasta nivel 1
  // Para saber el bloque en cada nivel:
  // En el nivel 1, la entrada objetivo es bloqueDato (si primario) o k (si secundario)
  const entradaBase = p.tipo === 'primario' ? bloqueDato : k
  const bloquesPorNivel: { nivel: number; bloque: number; entrada: number }[] = []

  let entrada = entradaBase
  for (let idx = 0; idx < p.t; idx++) {
    const nivelNum = idx + 1
    const bloque = Math.ceil(entrada / p.fo)
    bloquesPorNivel.push({ nivel: nivelNum, bloque, entrada })
    entrada = bloque
  }

  // Ahora recorremos de raíz (nivel t) a 1
  for (let idx = p.t - 1; idx >= 0; idx--) {
    const info = bloquesPorNivel[idx]
    const esRaiz = info.nivel === p.t
    pasos.push({
      nivel: esRaiz ? `Nivel ${info.nivel} (Raíz)` : `Nivel ${info.nivel}`,
      bloque: info.bloque,
      entrada: info.entrada,
      descripcion: `Acceso a disco en bloque B${info.bloque} del Nivel ${info.nivel}: localiza la entrada ${info.entrada} que contiene el puntero al nivel inferior.`,
    })
  }

  pasos.push({
    nivel: 'Archivo de Datos',
    bloque: bloqueDato,
    entrada: posicionEnBloque,
    descripcion: `Acceso a disco en bloque B${bloqueDato}: extracción directa del registro ${k} en la posición ${posicionEnBloque}.`,
  })

  return {
    registroBuscado: k,
    bloqueDato,
    posicionEnBloque,
    pasos,
    totalAccesos: p.accesos,
    accesosSinIndice: p.accesosSinIndice,
  }
}
