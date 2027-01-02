# MUSIC QUIZ v1.14.11

PWA de concurso musical con dos fuentes (catálogo local sin Spotify o Spotify), dos modalidades (grupal y por turnos), puntuación configurable, clasificación acumulada y guardado local de partidas.

## Documento de diseño

El documento de diseño completo y vigente es **`MUSIC-QUIZ-DOCUMENTO-DE-DISENO.md`**. Sustituye a las especificaciones parciales de versiones anteriores; estas se han retirado de este paquete para evitar confusiones.

## Publicación

Sube los archivos de esta carpeta a la raíz del repositorio GitHub Pages, sustituyendo los anteriores. Mantén juntos `index.html`, `app.js`, `styles.css`, `sw.js`, `manifest.webmanifest`, `catalog-seed.json` e `icon.svg`.

URL: https://carraguer.github.io/music-quiz/  
Repositorio: https://github.com/carraguer/music-quiz

## Requisitos y límites

- La reproducción Spotify requiere conexión, permisos válidos y Spotify Premium para Spotify Web Playback SDK.
- La modalidad Sin Spotify utiliza el catálogo local y no reproduce audio.
- El guardado de partida es local al navegador/dispositivo.
- La sintaxis de JavaScript y la integridad del ZIP se validan en cada entrega; eso no equivale a una prueba integral en navegador o Spotify.
