# Búsqueda secuencial

La búsqueda secuencial revisa cada elemento del arreglo desde el inicio hasta el final, comparando cada valor con el objetivo.

## ¿Cuándo se usa?

- El arreglo está desordenado.
- El conjunto de datos es pequeño o mediano.
- No necesitas optimizar el tiempo de acceso en cada consulta.
- La simplicidad importa más que la velocidad.

## Idea del algoritmo

```text
i = 0
mientras i < n:
  si arr[i] == objetivo:
    devolver i
  i = i + 1
retornar -1
```

## Ejemplo visual

```text
Índice:   0   1   2   3   4   5
Valor:   12  33  17  41  8   25
Objetivo: 41

Paso 1: compara 12  → no coincide
Paso 2: compara 33  → no coincide
Paso 3: compara 17  → no coincide
Paso 4: compara 41  → coincide ✅
```

## Señales visuales en la simulación

- El elemento actual se resalta con color activo.
- Los elementos ya revisados aparecen con un tono de “historial”.
- El valor encontrado se marca con éxito.
- Si termina sin encontrarlo, se muestra la salida final `-1`.

## Complejidad

| Caso | Tiempo | Espacio |
|------|--------|---------|
| Mejor caso | O(1) | O(1) |
| Caso promedio | O(n) | O(1) |
| Peor caso | O(n) | O(1) |

## Ventajas

✅ Muy fácil de implementar.
✅ Funciona con datos desordenados.
✅ Requiere poca lógica adicional.

## Desventajas

❌ No es eficiente para arreglos grandes.
❌ En el peor caso revisa todos los elementos.
❌ No aporta información extra sobre el orden de los datos.

## Cuando elegirla

Es una opción sólida cuando la prioridad es una solución simple y clara, y el volumen de datos no exige un algoritmo más complejo.
