# MUSIC QUIZ – Spotify Edition

PWA estática de inicio para concurso musical. Incluye dos modalidades, marcador por turnos, modo grupal con papel, puntuación configurable y reproducción de 30 segundos mediante Spotify Web Playback SDK.

## Requisitos
- Cuenta Spotify Premium.
- Aplicación creada en [Spotify Developer Dashboard](https://developer.spotify.com/dashboard).
- Hosting HTTPS (GitHub Pages, Netlify, Vercel o similar).
- Navegador móvil compatible y permisos de reproducción/autoplay.

## Configuración Spotify
1. Crea una aplicación en Spotify Developer Dashboard.
2. En Redirect URIs registra la URL exacta donde se alojará la app, incluyendo ruta si la hubiera. Para desarrollo local usa `http://127.0.0.1:5173/`.
3. Publica estos archivos en un hosting HTTPS.
4. Abre la app y pulsa **Conectar Spotify**. La primera vez pedirá el Client ID, que se guarda en el almacenamiento local del navegador.
5. Autoriza los permisos solicitados.
6. Abre la app Spotify una vez si el navegador necesita activar el dispositivo de reproducción. A continuación vuelve a Music Quiz.

No se debe introducir ni publicar un Client Secret. La aplicación utiliza Authorization Code con PKCE.

## Desarrollo local
Desde esta carpeta ejecuta:

```bash
python -m http.server 5173 --bind 127.0.0.1
```

Abre `http://127.0.0.1:5173/` y registra exactamente esa URI en Spotify Dashboard.

## Instalación como PWA
Una vez alojada por HTTPS, abre la URL en Chrome Android y usa el menú del navegador > **Instalar aplicación** o **Añadir a pantalla de inicio**.

## Limitaciones importantes
- Spotify puede restringir las funciones de API, playlists y reproducción según el modo de desarrollo, tipo de cuenta y elegibilidad de la aplicación. Development Mode tiene límites de usuarios autorizados y endpoints disponibles; consulta la documentación vigente.
- El SDK de Spotify requiere Premium y puede necesitar una interacción explícita del usuario en móviles para activar el audio.
- El acceso a playlists y sus elementos puede variar por permisos, tipo de playlist y cambios de API.
- La app no descarga ni almacena audio. El contenido se reproduce mediante Spotify.
- La aplicación es una base funcional de cliente; todavía debe probarse con tu Client ID y playlist real. No se ha podido validar la autorización de tu cuenta desde este entorno.

## Reglas de puntuación
- Artista y título: puntos configurados si coinciden tras normalizar mayúsculas, tildes y espacios.
- Año: exacto = Y; diferencia 1 = Y - S1; diferencia >= 2 = Y - S1 - (d - 1) * Sn.
- Bonus solo con artista, título y año exactos.
