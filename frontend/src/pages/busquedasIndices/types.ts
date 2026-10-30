export type TipoIndice = 'primario' | 'secundario'

export interface UnNivelCalculo {
  tipo: TipoIndice
  r: number
  B: number
  R: number
  Ri: number
  bfr: number
  b: number
  bfri: number
  ri: number
  bi: number
  accesosSinIndice: number
  accesosConIndice: number
  mejoraPorcentual: number
}

export interface NivelInfo {
  nivel: number
  riEntradas: number
  bloques: number
}

export interface MultinivelCalculo {
  tipo: TipoIndice
  r: number
  B: number
  R: number
  Ri: number
  bfr: number
  b: number
  bfri: number
  fo: number
  riBase: number
  niveles: NivelInfo[]
  t: number
  tLog: number
  accesos: number
  accesosSinIndice: number
  mejoraPorcentual: number
}

export interface PasoRutaAcceso {
  nivel: string
  bloque: number
  entrada?: number
  descripcion: string
}

export interface RutaBusquedaRegistro {
  registroBuscado: number
  bloqueDato: number
  posicionEnBloque: number
  pasos: PasoRutaAcceso[]
  totalAccesos: number
  accesosSinIndice: number
}
