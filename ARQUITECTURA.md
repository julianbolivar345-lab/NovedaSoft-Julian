# Diagnóstico Técnico — NovedaSoft-Julian

## 1. Estructura y Arquitectura

### Árbol de carpetas y responsabilidades

```
NovedaSoft-Julian/
├── .gitignore, package.json, package-lock.json, README.md
├── index.html              # Punto de entrada HTML: monta <div id="root"> y carga /src/main.jsx
├── vite.config.js          # Bundler Vite + plugin React (sin proxy, sin alias, sin env)
├── eslint.config.js        # ESLint Flat Config (reglas React, hooks, vite-refresh)
├── public/
│   ├── favicon.svg
│   └── icons.svg           # Iconos SVG sociales y de documentación
└── src/
    ├── main.jsx            # Entry point: ReactDOM.createRoot + BrowserRouter + App
    ├── App.jsx             # Componente raíz: define TODAS las rutas de la aplicación
    ├── App.css / index.css # Estilos del App raíz y CSS global base
    ├── components/         # UI reutilizable
    │   ├── Button/Button.jsx          # Botón genérico con variantes primary/secondary/danger/ghost
    │   ├── common/DashboardLayout.jsx # Layout compartido: Sidebar + Topbar + Outlet + breadcrumbs
    │   ├── common/Sidebar.jsx + .css  # Menú lateral por rol (instructor / coordinación)
    │   ├── Header/Header.jsx + .css   # Header institucional SENA (no usado activamente)
    │   └── Footer/Footer.jsx + .css   # VACÍOS (0 bytes)
    ├── context/
    │   ├── AlertContext/AlertContext.jsx + .css  # Contexto de alertas/modales globales (IMPLEMENTADO)
    │   └── AuthContext.jsx                 # VACÍO (0 bytes)
    ├── hooks/
    │   ├── useAuth.js    # VACÍO (0 bytes)
    │   └── useFetch.js   # VACÍO (0 bytes)
    ├── pages/              # Vistas / páginas (todas con implementación real salvo Dashboard)
    │   ├── Home/                   # Landing pública
    │   ├── Login/                  # Autenticación (dominio @sena.edu.co)
    │   ├── ForgotPassword/         # Recuperación en 4 pasos
    │   ├── Dashboard/              # VACÍO (0 bytes)
    │   ├── MiHorario/              # Malla horaria instructor (datos mock)
    │   ├── VerificarAmbiente/      # Verificación de estado de aula
    │   ├── ReportarNovedadForm/    # Formulario de reporte con evidencia fotográfica
    │   ├── HistorialReportes/      # Historial con paginación, búsqueda, export PDF/CSV, trazabilidad
    │   ├── ConsultaMateriales/     # Inventario de activos con filtros, paginación, ficha técnica
    │   └── Coordinacion/
    │       ├── Autorizaciones/     # Bandeja de aprobaciones coordinación
    │       ├── MapaAmbientes/      # Mapa de disponibilidad de ambientes
    │       └── HistorialDecisiones/# Historial de decisiones con export
    ├── routes/AppRoutes.jsx      # VACÍO (0 bytes)
    ├── services/                 # Capa de API — TODOS VACÍOS (0 bytes)
    │   ├── api.js, authService.js, userService.js
    ├── styles/
    │   ├── variables.css   # Variables CSS :root (colores SENA, layout, sombras, tipografía)
    │   └── global.css      # Estilos globales: botones, pills, badges, layout shell, modal logout
    └── utils/              # Utilidades — TODAS VACÍAS (0 bytes)
        ├── formatDate.js, validators.js
```

### Tecnologías, librerías y versiones

| Capa | Tecnología | Versión |
|------|-----------|---------|
| Lenguaje | JavaScript (ESM, `.jsx`) | — |
| Framework | React | ^19.2.8 |
| Render DOM | react-dom | ^19.2.8 |
| Enrutamiento | react-router-dom | ^7.18.5 |
| Iconos | lucide-react | ^1.80.0 |
| Bundler | Vite | ^8.3.0 |
| Plugin Vite | @vitejs/plugin-react | ^6.1.1 |
| Linting | ESLint (Flat Config) | ^10.10.0 |
| TypeScript | @types/react, @types/react-dom (instalados pero **sin tsconfig.json ni archivos .ts**) | — |

**Nota crítica:** Aunque `@types/react` y `@types/react-dom` están en `devDependencies`, no existe `tsconfig.json` ni hay archivos `.ts`/`.tsx`. TypeScript **no está activo**; el proyecto es puramente JavaScript.

---

## 2. Flujo de Funcionamiento

### Arranque de la aplicación

1. `index.html` monta `<div id="root">` y carga `<script type="module" src="/src/main.jsx">`.
2. `src/main.jsx:8-14` crea el root con `ReactDOM.createRoot`, envuelve `<App />` en `<BrowserRouter>` y renderiza en `StrictMode`.
3. `src/App.jsx` define todas las rutas con `Routes`/`Route` de React Router DOM y envuelve todo en `<AlertProvider>`.

### Enrutamiento y navegación

- **Rutas públicas:** `/`, `/home` → `Home`; `/login` → `Login`; `/forgot-password` → `ForgotPassword`.
- **Rutas Instructor** (layout `DashboardLayout role="instructor"`): `/instructor/horario`, `/verificar-ambiente`, `/reportar-novedad`, `/historial`, `/consulta-materiales`.
- **Rutas Coordinación** (layout `DashboardLayout role="coordinacion"`): `/coordinacion/autorizaciones`, `/mapa-ambientes`, `/historial`.
- **Fallback:** `*` → `<Navigate to="/" replace />`.
- Navegación programática mediante `useNavigate()` y `useLocation()` en cada página.
- `src/routes/AppRoutes.jsx` existe pero está vacío — las rutas viven todas en `App.jsx`.

### Flujo de datos

1. **Datos mock hardcodeados:** Cada página define sus propias constantes de datos al inicio del archivo (ej. `MALLA_SEMANAL`, `REPORTES_MOCK`, `INVENTARIO_INICIAL`). No hay llamadas a API reales.
2. **Estado local:** `useState` en cada componente para formularios, modales, paginación, selección.
3. **Estado global:** Solo `AlertContext` (Context API) para notificaciones y modales globales (`showAlert`, `showConfirm`, `closeAlert`). Intercepta `window.alert` nativo y lo convierte en modales personalizados.
4. **Servicios:** `src/services/api.js`, `authService.js`, `userService.js` están vacíos (0 bytes) — no hay capa de servicio implementada.
5. **Autenticación:** `Login.jsx` valida dominio `@sena.edu.co` y longitud mínima de contraseña, luego redirige a `/instructor/horario`. No hay `AuthContext` real, ni `useAuth` implementado.

### Módulos implementados vs pendientes

| Módulo | Estado |
|--------|--------|
| Login / Autenticación básica | Implementado (sin backend real) |
| Recuperación de contraseña (4 pasos) | Implementado (mock) |
| Dashboard | Pendiente (archivo vacío) |
| Mi Horario | Implementado (mock) |
| Verificar Ambiente | Implementado (mock) |
| Reportar Novedad | Implementado (mock) |
| Historial Reportes | Implementado (mock) |
| Consulta Materiales | Implementado (mock) |
| Coordinación: Autorizaciones | Implementado (mock) |
| Coordinación: Mapa Ambientes | Implementado (mock) |
| Coordinación: Historial Decisiones | Implementado (mock) |
| Servicios de API | Pendiente (todos vacíos) |
| AuthContext / useAuth / useFetch | Pendiente (vacíos) |
| Utils (formatDate, validators) | Pendiente (vacíos) |
| Footer | Pendiente (vacío) |

---

## 3. Sintaxis y Convenciones de Código

### Estructura de componentes

- Todos los componentes son **funcionales** (funciones de flecha o `function`). No hay componentes de clase.
- Exportación dual frecuente: `export const Componente = () => {}` + `export default Componente` al final.
- Importación de estilos: `./NombreComponente.css` al final de las importaciones.

### Manejo de estados

- **Estado local:** `useState` extensivo en casi todas las páginas.
- **Efectos:** `useEffect` para temporizadores, event listeners (click fuera, teclado), interceptar `window.alert`.
- **Refs:** `useRef` para inputs de archivo, contenedores de menú, foco en OTP.
- **Memoización:** `useMemo` para conteos filtrados, listas filtradas, paginación.
- **No usados:** `useCallback`, `useReducer`.

### Estilos CSS

- CSS puro en archivos `.css` individuales por componente/página.
- Variables CSS `:root` en `src/styles/variables.css` (colores SENA: `--color-primary #39a900`, `--color-secondary #3c627f`, `--color-danger #ba1a1a`; layout: `--sidebar-width 288px`, `--topbar-height 64px`).
- CSS anidado en `App.css` (compatible con Vite).
- Estilos inline extensivos (`style={{ ... }}`) para colores dinámicos, posiciones, badges, etc.
- No hay CSS Modules, Styled Components, Tailwind, ni SCSS.

### Convenciones de nombrado

| Elemento | Convención | Ejemplo |
|----------|-----------|---------|
| Archivos componentes/páginas | PascalCase | `Home.jsx`, `MiHorario.jsx` |
| Archivos servicios/hooks/utils | camelCase | `api.js`, `useAuth.js`, `formatDate.js` |
| Contextos | PascalCase | `AlertContext.jsx`, `AuthContext.jsx` |
| Carpetas | camelCase / PascalCase mixto | `components/`, `pages/`, `Coordinacion/` |
| Clases CSS | kebab-case | `.nsw-btn-primary`, `.sidebar-container` |
| Variables CSS (`--`) | kebab-case | `--color-primary`, `--sidebar-width` |
| Custom hooks | camelCase con prefijo `use` | `useAlert`, `useAuth` |
| IDs / data attributes | kebab-case | `data-label="Radicado / Fecha"` |

### Estructura típica de componente

```jsx
import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAlert } from '../../context/AlertContext/AlertContext';
import Button from '../../components/Button/Button';
import './NombreComponente.css';

export const NombreComponente = () => {
  const navigate = useNavigate();
  const { showAlert } = useAlert() || {};
  const [estado, setEstado] = useState(valorInicial);
  // ...
  return (<div className="...">...</div>);
};
export default NombreComponente;
```

---

## 4. Variables, Componentes y Lógica Reutilizable

### Componentes reutilizables

| Componente | Archivo | Cómo se importa y usa |
|------------|---------|----------------------|
| `Button` | `src/components/Button/Button.jsx` | `import Button from '../../components/Button/Button';` Props: `children`, `variant` ('primary'\|'secondary'\|'danger'\|'ghost'), `type`, `className`, `onClick`, `disabled`, `...props`. Clases CSS: `nsw-btn nsw-btn-${variant}`. |
| `DashboardLayout` | `src/components/common/DashboardLayout.jsx` | `import { DashboardLayout } from './components/common/DashboardLayout';` Props: `role` ('instructor'\|'coordinacion', default 'instructor'). Renderiza Sidebar + Topbar + `<Outlet />`. Define `TITULOS_RUTA` para breadcrumbs. |
| `Sidebar` | `src/components/common/Sidebar.jsx` | Importado dentro de `DashboardLayout`. Menú lateral por rol con items dinámicos y modal de cerrar sesión. |

### Contextos y estado global

| Contexto | Archivo | Qué expone |
|----------|---------|------------|
| `AlertContext` | `src/context/AlertContext/AlertContext.jsx` | `useAlert()` → `{ showAlert, showConfirm, closeAlert }`. Intercepta `window.alert` globalmente. Tipos: success, error, warning, info, logout. |
| `AuthContext` | `src/context/AuthContext.jsx` | **Vacío** — no implementado. |

### Hooks custom

| Hook | Archivo | Estado |
|------|---------|--------|
| `useAuth` | `src/hooks/useAuth.js` | **Vacío** (0 bytes) |
| `useFetch` | `src/hooks/useFetch.js` | **Vacío** (0 bytes) |

### Servicios de API

| Servicio | Archivo | Estado |
|----------|---------|--------|
| `api.js` | `src/services/api.js` | **Vacío** (0 bytes) |
| `authService.js` | `src/services/authService.js` | **Vacío** (0 bytes) |
| `userService.js` | `src/services/userService.js` | **Vacío** (0 bytes) |

### Utilidades

| Utilidad | Archivo | Estado |
|----------|---------|--------|
| `formatDate` | `src/utils/formatDate.js` | **Vacío** (0 bytes) |
| `validators` | `src/utils/validators.js` | **Vacío** (0 bytes) |

### Funciones auxiliares locales (no exportadas, duplicadas en múltiples páginas)

- `descargarCSV(filename, headers, rows)` — duplicada en `HistorialReportes.jsx:45` y `ConsultaMateriales.jsx:43`. Genera CSV con BOM UTF-8 y descarga vía `<a>`.
- `handleExportPDF` — implementada de forma independiente en `MiHorario.jsx:137`, `HistorialReportes.jsx:133`, `ConsultaMateriales.jsx:152`. Todas abren `window.open('', '_blank')`, escriben HTML con `<style>` embebido y llaman `print()`.
- Variables de estado por página: formularios, paginación (`currentPage`, `itemsPerPage`, `totalPages`), filtros (`searchTerm`, `activeTab`/`activeCategory`), modales/drawers (`selectedSession`, `selectedNovedad`, `selectedEquipo`).

---

## 5. Hallazgos y Recomendaciones

### Errores y problemas críticos

1. **Archivos vacíos (0 bytes) que rompen expectativas de importación:**
   - `src/routes/AppRoutes.jsx` — existe pero vacío. Las rutas están todas en `App.jsx`, lo cual está bien, pero el archivo vacío genera confusión.
   - `src/services/api.js`, `authService.js`, `userService.js` — vacíos. Cualquier importación de estos fallará en tiempo de ejecución.
   - `src/hooks/useAuth.js`, `src/hooks/useFetch.js` — vacíos.
   - `src/context/AuthContext.jsx` — vacío. No hay autenticación real con contexto.
   - `src/pages/Dashboard/Dashboard.jsx` — vacío. La ruta `/` y `/home` redirigen a `Home`, no hay Dashboard real.
   - `src/components/Footer/Footer.jsx` y `Footer.css` — vacíos.

2. **Sin TypeScript activo a pesar de tener `@types/react`:** No hay `tsconfig.json` ni archivos `.ts`/`.tsx`. Se instalan tipos pero no se usan. Recomendación: o eliminar los `@types` o migrar a TypeScript formalmente.

3. **Autenticación simulada:** `Login.jsx` valida `@sena.edu.co` y longitud de contraseña, luego redirige sin verificar credenciales contra ningún backend. No hay token, no hay `AuthProvider`, no hay protección de rutas (cualquier usuario puede acceder a `/instructor/*` directamente escribiendo la URL).

4. **Interceptor global de `window.alert`:** `AlertContext.jsx:61-79` reemplaza `window.alert` globalmente en toda la app. Esto puede interferir con librerías de terceros o comportamientos esperados del navegador.

### Código duplicado

- **`descargarCSV`** está duplicada idéntica en `HistorialReportes.jsx:45-57` y `ConsultaMateriales.jsx:43-55`. Debería extraerse a `src/utils/csv.js` o similar.
- **`handleExportPDF`** tiene la misma estructura en 3 páginas (`MiHorario.jsx:137`, `HistorialReportes.jsx:133`, `ConsultaMateriales.jsx:152`): abre ventana, escribe HTML con CSS embebido, `print()`. Debería ser un hook o utilidad compartida `useExportPDF` o `src/utils/exportPDF.js`.
- **Paginación** está reimplementada manualmente en `HistorialReportes.jsx` y `ConsultaMateriales.jsx` con la misma lógica (`currentPage`, `itemsPerPage`, `totalPages`, slicing). Podría ser un hook `usePagination`.
- **Estilos inline repetitivos:** Muchos componentes usan `style={{ ... }}` para badges, colores, posiciones, en lugar de clases CSS. Esto dificulta el mantenimiento y el tema consistente.

### Posibles errores de sintaxis / importación

- `main.jsx:4` importa `./App.jsx` — funciona con Vite pero no es estándar en otros bundlers. No es un error, solo una convención poco común.
- `App.jsx` importa `Navigate` de `react-router-dom` y lo usa como fallback — correcto.
- Los componentes hacen `export const X = ...` y `export default X` al final — válido pero inconsistente (algunos solo usan `export default function`).

### Mejoras rápidas recomendadas (antes de seguir desarrollando)

1. **Implementar capa de servicios:** Llenar `src/services/api.js` con una instancia de `fetch`/`axios` base (URL base, interceptores de token, manejo de errores). Conectar las páginas que usan datos mock a servicios reales.
2. **Crear `AuthContext` real y proteger rutas:** Implementar `useAuth`, almacenar token (localStorage/session), crear `PrivateRoute` wrapper para rutas `/instructor/*` y `/coordinacion/*`.
3. **Extraer utilidades duplicadas:** Mover `descargarCSV` a `src/utils/csv.js`, crear `usePagination` hook, crear `useExportPDF` o utilidad de impresión.
4. **Estandarizar exportación de componentes:** Elegir un solo estilo (`export default function` o `export const`) y aplicarlo consistentemente.
5. **Reducir estilos inline:** Mover estilos repetitivos a clases CSS en los archivos `.css` correspondientes.
6. **Completar archivos vacíos:** O rellenar `Dashboard.jsx`, `Footer.jsx`, `AppRoutes.jsx`, o eliminarlos si no se usarán.
7. **Agregar `tsconfig.json` y migrar a TypeScript** (o eliminar `@types/react` si se queda en JS puro).
8. **Revisar el interceptor de `window.alert`:** Considerar si es realmente necesario o si se puede reemplazar por llamadas explícitas a `showAlert()`.