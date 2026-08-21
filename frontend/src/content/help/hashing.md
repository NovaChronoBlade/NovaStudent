# Búsquedas Internas — Transformación de Claves (Hashing)

El **Hashing** (o Transformación de Claves) es una técnica de búsqueda interna que transforma una clave directamente en una dirección o índice de tabla mediante una función matemática, permitiendo búsquedas en tiempo promedio $O(1)$.

---

## 1. Funciones Hash (Generación de Índices)

Son los métodos matemáticos para transformar la clave original en una dirección válida dentro del rango $[0, N-1]$:

### a) Función Hash Mod (Módulo / División)
- **Fórmula:** `h(k) = k mod N`
- **Descripción:** Toma el residuo de dividir la clave `k` entre el tamaño de la tabla `N` (preferiblemente un número primo).
- **Uso:** Es el método más simple y utilizado.

### b) Función Cuadrado (Centro al Cuadrado / Mid-Square)
- **Descripción:** Eleva la clave al cuadrado ($k^2$) y extrae los dígitos centrales que corresponden al tamaño de la dirección requerida.
- **Ventaja:** Todos los dígitos de la clave contribuyen al resultado.

### c) Plegamiento (Folding)
- **Descripción:** Divide la clave en bloques del mismo número de dígitos que la dirección objetivo y suma dichos bloques (ignorando los acarreos finales).
- **Uso:** Útil para claves muy largas como cédulas o códigos de barras.

### d) Truncamiento (Truncation)
- **Descripción:** Selecciona directamente ciertos dígitos específicos de la clave (por ejemplo, el 1.º, 3.º y 5.º dígito) para formar el índice final.
- **Ventaja:** Muy rápido de computar, aunque sensible a patrones repetitivos.

---

## 2. Solución de Colisiones

Una colisión ocurre cuando dos claves distintas $k_1 \neq k_2$ producen la misma dirección hash $h(k_1) = h(k_2)$. Para resolverla se emplean dos grandes estrategias:

### Categoría A: Direccionamiento Abierto (Open Addressing)
Búsca una posición libre alternativa dentro del mismo arreglo:

1. **Prueba Lineal (Linear Probing):**
   - Evalúa $(h(k) + i) \bmod N$ para $i = 1, 2, 3...$
   - Recorre la tabla celda por celda consecutiva hasta hallar un espacio libre.
   - *Riesgo:* Agrupamiento primario (clusters).

2. **Prueba Cuadrática (Quadratic Probing):**
   - Evalúa $(h(k) + i^2) \bmod N$ para $i = 1, 2, 3...$
   - Da saltos cuadráticos ($+1, +4, +9...$) para reducir el agrupamiento.

3. **Doble Función Hash (Double Hashing):**
   - Evalúa $(h_1(k) + i \cdot h_2(k)) \bmod N$
   - Emplea una segunda función hash $h_2(k)$ para determinar el tamaño del salto.

### Categoría B: Encadenamiento Directo (Direct Chaining)

4. **Arreglos Anidados / Encadenamiento (Chaining):**
   - Cada celda de la tabla apunta a un arreglo anidado o lista enlazada donde se guardan todas las claves que colisionan en esa posición.
   - *Ventaja:* La tabla nunca se llena por completo y soporta múltiples elementos por slot.

---

## Comparativa de Complejidad

| Método | Búsqueda Promedio | Peor Caso | Requiere Arreglo Ordenado |
|--------|------------------|-----------|---------------------------|
| Búsqueda Lineal | $O(n)$ | $O(n)$ | ❌ No |
| Búsqueda Binaria | $O(\log n)$ | $O(\log n)$ | ✅ Sí |
| **Hashing (Transformación)** | $O(1)$ | $O(n)$ | ❌ No |

