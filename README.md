# MUSIC QUIZ – Spotify Edition

PWA para concurso musical con dos modalidades: por turnos y grupal. Incluye configuración previa de participantes y puntuación, marcador general de todos los participantes, evaluación individual en modo grupal y bloqueo del avance hasta introducir los años obligatorios.

Consulta `MUSIC-QUIZ-ESPECIFICACION.md` para la especificación funcional completa (versión 1.1).

## Requisitos
- Cuenta Spotify Premium y acceso elegible al Web Playback SDK.
- Aplicación creada en [Spotify Developer Dashboard](https://developer.spotify.com/dashboard).
- Hosting HTTPS.
- Navegador compatible.

## Configuración Spotify
1. Crea una aplicación en Spotify Developer Dashboard.
2. Registra como Redirect URI la URL exacta de despliegue, incluida la ruta y la barra final si corresponde.
3. Publica los archivos de esta carpeta en hosting HTTPS.
4. Abre la PWA y pulsa **Conectar Spotify**. La primera vez solicita el Client ID, que se guarda localmente.
5. Autoriza los permisos solicitados.
6. Si el navegador lo requiere, abre Spotify para activar el dispositivo de reproducción y vuelve a Music Quiz.

No introduzcas ni publiques un Client Secret. Se utiliza Authorization Code con PKCE.

## Desarrollo local
```bash
python -m http.server 5173 --bind 127.0.0.1
```
Abre `http://127.0.0.1:5173/` y registra exactamente esa URI en Spotify Dashboard.

## Instalación PWA
Con HTTPS, abre la web en Chrome Android y selecciona **Instalar aplicación** o **Añadir a pantalla de inicio**.

## Limitaciones
La API y Web Playback SDK de Spotify tienen restricciones que dependen de la cuenta, la app, el modo de desarrollo, los permisos y las políticas vigentes. La reproducción real debe probarse con una cuenta autorizada. Esta versión no ha sido validada con una cuenta Spotify real desde este entorno. No descarga ni almacena audio.
