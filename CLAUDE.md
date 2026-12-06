# CLAUDE.md — Artemis II Mission Tracker

## Descripción del Proyecto y Conexión con Artemis II
**Artemis II Mission Tracker** es un simulador 3D interactivo en tiempo real de la misión **Artemis II** de la NASA (lanzamiento: 1 de abril de 2026 desde Kennedy Space Center LC-39B), el primer vuelo tripulado al entorno lunar desde Apolo 17 en 1972.

La aplicación visualiza la trayectoria **figure-8 de retorno libre** de la nave **Orion** llevando a los cuatro astronautas — **Reid Wiseman** (Comandante, NASA), **Victor Glover** (Piloto, NASA), **Christina Koch** (Especialista de Misión, NASA) y **Jeremy Hansen** (Especialista de Misión, CSA) — más allá del lado oculto de la Luna (~6,545 km sobre la superficie lunar) antes de regresar para amerizar en el Océano Pacífico frente a San Diego.

---

## Setup y Comandos Oficiales

```bash
npm install
npm run dev      # Servidor de desarrollo con tsx watch en http://localhost:3000
npm run build    # Compila TypeScript (src/ -> dist/)
npm test         # Ejecuta la suite de tests con Vitest
npm start        # Ejecuta el build compilado (dist/server.js)
```

Puerto por defecto: `3000` (configurable mediante la variable de entorno `PORT`).

---

## Convenciones 3D (Coordenadas, Escala y Colores)

- **Sistema de coordenadas**: Mano derecha (estándar Three.js). Tierra en `(0, 0, 0)`, Luna en `(384.4, 0, 0)` en el Máximo Acercamiento (`MET 005:19:02:00`).
- **Escala espacial**: `1 unidad = 1,000 km` (Radio Tierra `6.371`, Radio Luna `1.737`, Distancia Tierra–Luna `384.4`, Orion exagerada ~500x).
- **Paleta**: Espacio `#0a0a0f`, HUD y ruta recorrida `#00ff88`, segmento actual `#ff8c00`, paneles `#111827cc` con borde `#1e3a5f`, atmósfera Fresnel `#38bdf8`.

---

## API REST
- `GET /api/trajectory`
- `GET /api/events`
- `GET /api/events/upcoming?met=<sec>`
- `GET /api/telemetry/current`
- `GET /api/telemetry/:met`
- `GET /api/crew`
