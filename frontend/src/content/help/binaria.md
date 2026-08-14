# Búsqueda binaria

La búsqueda binaria aprovecha que el arreglo esté ordenado para descartar la mitad del espacio de búsqueda en cada paso.

## ¿Cuándo se usa?

- El arreglo ya está ordenado.
- Se realizan muchas consultas sobre el mismo conjunto.
- Se necesita rendimiento en grandes volúmenes de datos.

## Idea del algoritmo

```text
low = 0
high = n - 1

mientras low <= high:
  mid = floor((low + high) / 2)
  si arr[mid] == objetivo:
    devolver mid
  si arr[mid] < objetivo:
    low = mid + 1
  sino:
    high = mid - 1

retornar -1
```

## Ejemplo visual

```text
Arreglo ordenado:
[10, 20, 30, 40, 50, 60, 70, 80]
Objetivo: 60

low=0, high=7, mid=3 => 40
40 < 60  → mover low a 4

low=4, high=7, mid=5 => 60
60 == 60 → encontrado ✅
```

## Señales visuales en la simulación

- El rango activo se marca con dos límites: `LOW` y `HIGH`.
- El punto medio `MID` se resalta para compararlo con el objetivo.
- Los elementos fuera del rango aparecen atenuados.
- Cuando se encuentra el valor, la celda se marca como exitosa.

## Complejidad

| Caso | Tiempo | Espacio |
|------|--------|---------|
| Mejor caso | O(1) | O(1) |
| Caso promedio | O(log n) | O(1) |
| Peor caso | O(log n) | O(1) |

## Ventajas

✅ Es mucho más rápida que la secuencial en arreglos grandes.
✅ Requiere un espacio constante.
✅ Excelente para búsquedas repetidas.

## Desventajas

❌ Solo funciona con arreglos ordenados.
❌ La inserción o eliminación puede requerir reordenar datos.
❌ No es útil si el conjunto cambia con frecuencia en desorden.

## Regla práctica

Si el arreglo se mantiene ordenado y se hacen muchas búsquedas, la búsqueda binaria es la mejor opción por su eficiencia logarítmica.
