# NovaStudent Pro

Plataforma educativa de escritorio para la visualización interactiva de estructuras de datos y algoritmos en tiempo real. Pensada como material de apoyo para el curso de Ciencias de la Computación II (algoritmos y estructuras de datos).

La aplicación permite explorar, paso a paso y de forma visual, cómo funcionan algoritmos de búsqueda, grafos y compresión de datos.

## Módulos

### Búsqueda y hashing
- Búsqueda en arreglos.
- Tablas hash (hashing).
- Árboles digitales y árboles de residuos.
- Estructuras dinámicas.
- Búsquedas externas (por bloques) y búsquedas por índices.

### Grafos
- Representación por matrices de adyacencia.
- Operaciones sobre grafos y operaciones de conjuntos.
- Algoritmos de recorrido y caminos (incluye seguimiento paso a paso).
- Análisis del grafo.

### Compresión Huffman
- Construcción del árbol de Huffman con visualización.
- Tabla de frecuencias, pasos de combinación y tabla de resultados.

## Stack tecnológico

**Frontend**
- [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- [Vite](https://vite.dev/) como bundler y servidor de desarrollo
- [Material UI (MUI)](https://mui.com/) + [Emotion](https://emotion.sh/) para la interfaz y los temas (modo claro/oscuro)
- [Cytoscape.js](https://js.cytoscape.org/) para la visualización de grafos
- [React Hook Form](https://react-hook-form.com/) + [Zod](https://zod.dev/) para formularios y validación
- [react-markdown](https://github.com/remarkjs/react-markdown) + [remark-gfm](https://github.com/remarkjs/remark-gfm) para contenido en Markdown

**Escritorio**
- [Tauri 2](https://tauri.app/) (backend en Rust) para empaquetar la aplicación como app de escritorio multiplataforma

**Tooling**
- [pnpm](https://pnpm.io/) como gestor de paquetes
- [ESLint](https://eslint.org/) + typescript-eslint

## Estructura del proyecto

```
frontend/
├── src/
│   ├── algorithms/   # Lógica de los algoritmos (búsqueda, grafos, huffman, hashing, ...)
│   ├── components/   # Componentes reutilizables de UI
│   ├── content/      # Contenido educativo / textos
│   ├── huffman/      # Componentes del módulo Huffman
│   ├── pages/        # Vistas y módulos (Dashboard, Búsqueda, Grafos, ...)
│   ├── theme/        # Temas MUI (claro/oscuro)
│   ├── App.tsx       # Shell de la app y navegación entre módulos
│   └── main.tsx      # Punto de entrada
├── src-tauri/        # Proyecto Tauri (Rust) para empaquetado de escritorio
├── public/           # Recursos estáticos
├── index.html
├── package.json
└── vite.config.ts
```

## Requisitos previos

- [Node.js](https://nodejs.org/) (LTS recomendado)
- [pnpm](https://pnpm.io/installation)
- Para compilar la app de escritorio: el entorno de [Tauri](https://tauri.app/start/prerequisites/) (incluye la toolchain de Rust y las dependencias del sistema correspondientes a tu plataforma).

## Instalación

```bash
cd frontend
pnpm install
```

## Uso

Todos los comandos se ejecutan dentro de la carpeta `frontend/`.

### Modo web (navegador)

```bash
pnpm dev        # servidor de desarrollo en http://localhost:5173
pnpm build      # build de producción (type-check + Vite)
pnpm preview    # previsualizar el build de producción
pnpm lint       # análisis estático con ESLint
```

### Modo escritorio (Tauri)

```bash
pnpm tauri:dev    # ejecuta la app de escritorio en modo desarrollo
pnpm tauri:build  # genera los instaladores/binarios de escritorio
```

## Licencia

Proyecto educativo. Revisa `frontend/src-tauri/NOTICE.txt` para los avisos de terceros.

---

NovaStudent Pro © 2026 — Algoritmos y Estructuras de Datos.
