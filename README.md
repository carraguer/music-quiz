# MUSIC QUIZ

PWA para organizar concursos musicales con dos modalidades principales:

- **Sin Spotify:** catálogo local, sin audio; se muestran artista y título y solo se adivina el año.
- **Con Spotify → Mi playlist:** usa una playlist accesible para la cuenta.
- **Con Spotify → Selección por filtros:** busca canciones en Spotify mediante géneros y décadas, y aplica filtros complementarios de procedencia, idioma y popularidad cuando existen metadatos adecuados.

Las tres fuentes utilizan el mismo motor de juego: por turnos o grupal, participantes, puntuación, marcador y clasificación.

Consulta `MUSIC-QUIZ-ESPECIFICACION-v1.5.md` para las reglas y limitaciones completas.

## Requisitos
- Sin Spotify: navegador moderno; no requiere login ni reproducción.
- Spotify: cuenta Premium y acceso elegible al Web Playback SDK.
- App creada en Spotify Developer Dashboard y URL HTTPS registrada como Redirect URI.
- El nivel Personal de Spotify puede limitar el uso al propietario y hasta cinco usuarios autorizados. Revisa el nivel y las condiciones vigentes de tu app.

## Configuración Spotify
1. Crea una aplicación en Spotify Developer Dashboard.
2. Registra como Redirect URI la URL exacta de despliegue, incluida la ruta y la barra final si corresponde.
3. Publica los archivos de esta carpeta en hosting HTTPS.
4. Pulsa Conectar Spotify e introduce el Client ID cuando se solicite.
5. Autoriza los permisos solicitados.
6. Activa el reproductor Spotify en el navegador cuando sea necesario.

No introduzcas ni publiques un Client Secret. Se utiliza Authorization Code con PKCE.

## Selección por filtros Spotify
La búsqueda combina consultas de género y año a través del endpoint Search. La API devuelve hasta 10 resultados por tipo y petición; la app limita inicialmente las combinaciones consultadas. País de origen e idioma requieren metadatos complementarios y «Grandes éxitos» se aproxima mediante popularidad; ninguno de estos tres criterios es un filtro nativo fiable de Spotify.

## Desarrollo local
```bash
python -m http.server 5173 --bind 127.0.0.1
```
Registra la URI local exacta en Spotify Developer Dashboard.

## Instalación PWA
Con HTTPS, abre la web en Chrome Android y selecciona Instalar aplicación o Añadir a pantalla de inicio.

## Limitaciones
La autenticación, el acceso a playlists, las búsquedas y el Web Playback SDK dependen del nivel de acceso de la app, permisos, cuenta, navegador y políticas vigentes. No se descarga ni almacena audio.

## Interfaz de juego v1.7
La pantalla de juego se adapta al alto del móvil y evita el desplazamiento de toda la página. En modo por turnos, el formulario queda debajo del panel de canción y la revelación muestra la respuesta y puntuación. En modo grupal, se revela primero la canción y después se evalúan las respuestas de todos; al validar se muestran los puntos parciales y totales antes de pasar a la siguiente.


## Versión 1.7.3 – actualización y diagnóstico

Esta versión muestra en la consola del navegador `MUSIC QUIZ app version 1.7.3`, actualiza la caché del Service Worker y usa estrategia de red primero para `index.html`, `app.js` y `styles.css`, con respaldo en caché si no hay conexión.
