# Hashing con encadenamiento

El hashing usa una función matemática para convertir un valor en una posición dentro de una tabla. Así, en lugar de recorrer el arreglo completo, se calcula directamente dónde podría estar el dato.

## ¿Cuándo se usa?

- Se hacen muchas inserciones, búsquedas y eliminaciones.
- No es necesario mantener un orden específico.
- Se conoce aproximadamente el tamaño total de la tabla.

## Función hash

```text
indice = valor mod tamaño_tabla
```

Esto permite ubicar rápidamente el contenedor asociado al valor.

## Colisiones y encadenamiento

Cuando dos valores producen el mismo índice, aparece una colisión. Una solución común es encadenar los elementos dentro de la misma posición.

```text
tabla[4] -> [12, 56, 88]
```

En este caso, todos esos valores comparten la misma posición y se almacenan en una lista o cadena.

## Ejemplo visual

```text
Tamaño de la tabla: 7

valor 14 -> 14 mod 7 = 0
valor 21 -> 21 mod 7 = 0
valor 35 -> 35 mod 7 = 0

tabla:
0 -> [14, 21, 35]
1 -> []
2 -> []
3 -> []
4 -> []
5 -> []
6 -> []
```

## Señales visuales en la simulación

- Cada valor calcula un índice hash.
- Si hay colisión, la celda muestra la cadena acumulada.
- El índice se resalta para mostrar la posición exacta.
- La comparación se realiza dentro del bucket o cadena asociada.

## Complejidad

| Operación | Tiempo promedio | Peor caso |
|-----------|-----------------|-----------|
| Insertar | O(1) | O(n) |
| Buscar | O(1) | O(n) |
| Eliminar | O(1) | O(n) |
| Espacio | O(n) | O(n) |

> El peor caso aparece cuando muchas claves generan la misma posición y la tabla se vuelve muy colisionada.

## Factor de carga

El rendimiento depende del factor de carga:

```text
λ = número_de_elementos / tamaño_de_la_tabla
```

- λ bajo: mejor rendimiento.
- λ alto: más colisiones y menor velocidad.

## Ventajas

✅ Búsquedas casi inmediatas en promedio.
✅ Muy útil para sistemas con muchas consultas.
✅ No requiere ordenar los datos.

## Desventajas

❌ El peor caso puede degradarse a O(n).
❌ Requiere más memoria que un arreglo simple.
❌ No es apropiado para buscar rangos o ordenar elementos automáticamente.

## Regla práctica

Cuando la prioridad es velocidad en acceso aleatorio y necesitas insertar, buscar y eliminar con frecuencia, el hashing suele ser la mejor opción.
