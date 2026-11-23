export type ModoNombre = 'letras' | 'numeros'

export function siguienteNombre(vertices: string[], modo: ModoNombre): string {
  const usados = new Set(vertices)
  for (let i = 0; ; i++) {
    const letra = String.fromCharCode(97 + i % 26)
    const ciclo = Math.floor(i / 26)
    const nombre = modo === 'numeros' ? String(i + 1) : ciclo ? `${letra}${ciclo}` : letra
    if (!usados.has(nombre)) return nombre
  }
}
