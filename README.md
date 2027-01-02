# Music Quiz PWA

**Versión de la aplicación: 1.16.1**

PWA de concurso musical con tres experiencias de juego:

- **Sin Spotify:** catálogo local, sin reproducción de audio; se adivina el año.
- **Con Spotify:** juego grupal o por turnos usando una playlist o selección por filtros; se adivinan artista, título y año.
- **Línea del tiempo:** modalidad individual por turnos con la playlist completa. Cada jugador construye su cronología y gana quien alcance primero el objetivo de años acertados. Los puntos de artista y título se utilizan únicamente para desempatar.

## Publicación

1. Descarga y descomprime el ZIP.
2. Sustituye los archivos de la raíz del repositorio GitHub Pages por el contenido de la carpeta `music-quiz-pwa`.
3. Confirma los cambios y espera a que GitHub Pages publique la nueva versión.
4. Si el navegador conserva recursos antiguos, fuerza la recarga o borra los datos de la PWA para actualizar la caché.

## Documentación

- `MUSIC-QUIZ-DOCUMENTO-DE-DISENO.md`: especificación funcional completa, reglas, puntuación, modalidades y flujos de pantalla.
- `CAMBIOS-v1.16.1.txt`: resumen de los cambios de esta versión.

## Requisitos y notas

- La modalidad Spotify utiliza Spotify Web Playback SDK y requiere Spotify Premium para reproducir en el navegador.
- La disponibilidad de reproducción depende también de que exista un dispositivo Spotify válido y conectado.
- La modalidad Sin Spotify funciona con el catálogo local incluido.
- La partida guardada se conserva localmente en el navegador; para continuar una partida Spotify puede ser necesario restablecer la conexión y el reproductor.
