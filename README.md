# Pichanga · Videos

Galería estática de videos agrupados por fecha. Solo HTML, CSS y JS.

## Estructura

```
index.html
style.css
app.js
videos.json
videos/            <- aquí van tus .mp4
```

## Cómo agregar un video

1. Sube el archivo a la carpeta `videos/` (ej: `videos/2026-12-05-gol.mp4`).
2. Agrega una entrada en `videos.json`:

```json
{ "date": "2026-12-05", "title": "Gol de Pedro", "src": "videos/2026-12-05-gol.mp4" }
```

Campo opcional: `"poster": "videos/gol.jpg"` para una miniatura propia.

## Publicar en GitHub Pages

1. Crea un repositorio y sube todos los archivos.
2. Settings → Pages → Source: `Deploy from a branch` → rama `main`, carpeta `/ (root)`.
3. En 1-2 minutos estará en `https://TU-USUARIO.github.io/NOMBRE-REPO/`.

## Límites de GitHub

- Máximo **100 MB por archivo** (GitHub rechaza archivos más grandes).
- Repositorio recomendado: menos de **1 GB** en total.
- Comprime los videos antes de subirlos (HandBrake, H.264, 720p o 1080p, ~3-5 Mbps).
- Usa formato **MP4 (H.264 + AAC)** para que funcione en todos los celulares.
- Si los videos pesan más, puedes alojarlos en otro lado (Cloudflare R2, Backblaze B2, etc.) y poner la URL completa en `src`.
