# MUSIC QUIZ v1.9.2

PWA de concurso musical con modos Sin Spotify y Spotify, juego grupal y por turnos.

## Publicación
Sube todos los archivos de esta carpeta a la raíz del repositorio GitHub Pages, sustituyendo los anteriores. Incluye `catalog-seed.json`, `app.js`, `styles.css`, `index.html` y `sw.js`.

## Cambios v1.9
- Flujo de juego por etapas exclusivas; no quedan paneles de etapas anteriores.
- Modo grupal: revelar antes de introducir respuestas.
- Modo por turnos: validar antes de revelar la respuesta.
- Resultados parciales compactos y desglose al pulsar la puntuación.
- Clasificación acumulada con histórico plegado.
- Confirmación antes de pasar a la siguiente canción.
- Nueva caché `music-quiz-v1.9.2`.

La sintaxis JavaScript se ha validado con `node --check`. No se ha realizado una prueba integral en navegador ni una prueba real de Spotify.


## Cambio v1.9.2
- El botón «Siguiente canción» avanza directamente, sin diálogo de confirmación.
- Se conserva la revelación previa a las respuestas en modo grupal y la revelación posterior a validar en modo por turnos.
