# Artemis II Mission Tracker

Simulador 3D interactivo de la misión **Artemis II** de la NASA (lanzada el 1 de abril de 2026), construido con **Node.js + TypeScript + Express + Three.js + Chart.js**.

## Características

- **Escena 3D interactiva (Three.js)**: Tierra con textura procedural y atmósfera Fresnel, Luna con cráteres (bump map) en órbita, Sol, campo de estrellas, nave Orion 3D con paneles solares y trayectoria *figure-8* de retorno libre (recorrida en verde sólido, segmento actual en naranja, futura en verde translúcido).
- **HUD aeroespacial**: MET (`T+ DDD:HH:MM:SS`), distancia a la Tierra, distancia a la Luna, velocidad y fase de la misión.
- **Timeline interactivo**: Slider de `T+0` a `T+10d`, reproducción/pausa, salto entre eventos (`⏪`/`⏩`), selector de velocidad (`1x`, `10x`, `100x`, `1000x`) y marcadores de eventos.
- **5 vistas de cámara**: Vista Tierra, Vista Luna, Seguir a Orion, Vista General y Salida de la Tierra.
- **Gráficas de telemetría (Chart.js)**: Panel colapsable con distancia a Tierra/Luna y perfil de velocidad sincronizado al MET.
- **Tripulación**: Hover o click sobre la nave Orion para ver a los 4 astronautas (Reid Wiseman, Victor Glover, Christina Koch y Jeremy Hansen).

## Inicio Rápido

```bash
npm install
npm run build
npm test
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000) en tu navegador.

## Texturas NASA Opcionales

El simulador incluye texturas procedurales generadas en `<canvas>` para funcionar sin dependencias externas. Si deseas sustituirlas por mapas fotográficos de alta resolución de la NASA:

- **Tierra (Blue Marble Next Generation)**: https://visibleearth.nasa.gov/collection/1484/blue-marble
- **Luna (LRO CGI Moon Kit)**: https://svs.gsfc.nasa.gov/4720

Coloca las imágenes en `public/textures/` y cárgalas con `THREE.TextureLoader` en `public/js/textures.js`.
