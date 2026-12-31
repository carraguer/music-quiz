# MUSIC QUIZ
## Especificación funcional · Versión 1.4

## 1. Objetivo y principio de diseño
MUSIC QUIZ es una aplicación web progresiva para organizar concursos musicales. Antes de configurar participantes y empezar, se elige uno de dos orígenes de canciones:
- **Sin Spotify**: juego autónomo con catálogo local de canciones y metadatos. No reproduce audio. El único dato que deben adivinar los participantes es el año de publicación.
- **Con Spotify**: juego conectado a una playlist del usuario. Reproduce fragmentos de 30 segundos y se adivinan artista, título y año.

Ambos modos comparten participantes, modalidades de juego, marcador, gestión de rondas y clasificación. No se debe llamar «demo» al modo sin Spotify: es una modalidad de juego completa.

## 2. Flujo inicial
La primera pantalla debe permitir elegir claramente **Sin Spotify** o **Con Spotify**.

### 2.1 Sin Spotify
- No requiere iniciar sesión ni conectar una cuenta.
- No requiere playlist.
- Muestra los filtros musicales descritos en el apartado 3.
- No reproduce ni simula audio: el juego consiste exclusivamente en adivinar el año.
- El botón «Empezar partida sin Spotify» inicia una partida si existen al menos dos participantes y hay canciones coincidentes con los filtros.

### 2.2 Con Spotify
- Requiere autorización Spotify mediante OAuth Authorization Code con PKCE.
- Permite seleccionar una playlist o introducir su enlace.
- El botón de inicio solo se habilita cuando se ha cargado una playlist con canciones válidas.
- Reproduce 30 segundos por canción y pausa al terminar.
- Se puntúan artista, título y año.

## 3. Filtros musicales del modo sin Spotify
Todos los grupos de filtros admiten multiselección:
- **Géneros**: Pop, Rock, Pop rock, Rock alternativo, Indie, Disco/Funk, Soul/R&B, Hip hop/Rap, Electrónica, Reggae/Ska, Punk/Metal, Jazz/Blues, Flamenco, Música latina, Cantautor, Folk/Country y Clásica/Bandas sonoras.
- **Décadas**: 1950, 1960, 1970, 1980, 1990, 2000, 2010 y 2020.
- **País o continente**: España, EEUU, Gran Bretaña, Italia, Europa, Latinoamérica e Internacional.
- **Idioma**: Español, Inglés y Otros.
- **Relevancia**: Grandes éxitos o Cualquiera.

Dentro de cada grupo se aplica OR: basta con coincidir con una de las opciones seleccionadas. Entre grupos se aplica AND. Un grupo sin opciones seleccionadas no restringe ese criterio. Relevancia es una elección única. La aplicación muestra el número de canciones disponibles y avisa si no hay coincidencias.

El catálogo local contiene metadatos de canciones (título, artista, año, géneros, regiones, idioma y etiqueta de relevancia), pero no audio ni enlaces de reproducción. Las canciones se mezclan aleatoriamente y no se repiten durante una partida.

## 4. Configuración de partida compartida
Antes de comenzar:
1. Seleccionar origen de canciones (Sin Spotify o Con Spotify).
2. Seleccionar modalidad: Por turnos o Grupal.
3. Añadir, renombrar o eliminar participantes. Mínimo dos participantes.
4. Configurar la puntuación aplicable al origen elegido.
5. Iniciar partida.

Todos los participantes aparecen en el marcador en ambas modalidades.

## 5. Modalidades de juego
### 5.1 Por turnos
Cada canción corresponde al siguiente participante según el orden de la lista. Solo puntúa esa persona en esa ronda.
- **Sin Spotify**: el participante introduce únicamente el año antes de revelar la respuesta. Artista y título no se preguntan ni puntúan.
- **Con Spotify**: el participante introduce artista, título y año antes de revelar. El año es obligatorio.

### 5.2 Grupal
Todos responden cada canción y se evalúan individualmente.
- **Sin Spotify**: después de revelar la respuesta, se introduce el año que ha respondido cada participante. No se muestran controles de acierto de artista o título.
- **Con Spotify**: después de revelar, se marca individualmente si cada participante acertó artista y título y se introduce su año.
- En ambas variantes, el año es obligatorio para todos. No se puede confirmar la ronda ni avanzar si falta el año de alguna persona.

## 6. Flujo de canción
### Sin Spotify
1. Se muestra el nombre del participante (por turnos) o «Todos los participantes» (grupal).
2. Se muestran el artista y el título de la canción, pero el año aparece oculto como «????». No hay reproductor ni audio.
3. Los participantes intentan adivinar el año. El usuario pulsa «Revelar respuesta» cuando hayan anotado sus respuestas.
4. Se revela el año correcto (el artista y el título ya eran visibles como pista).
5. Se registra el año respondido por el participante o por cada participante.
6. No se puede avanzar hasta que se hayan introducido todos los años requeridos y confirmado la ronda.

### Con Spotify
1. Se selecciona aleatoriamente una canción no utilizada de la playlist.
2. Se reproduce un fragmento de 30 segundos.
3. Al finalizar, se pausa automáticamente y la respuesta sigue oculta.
4. Se introduce la respuesta (por turnos) o se evalúa a todos (grupal) tras revelar.
5. El año es obligatorio antes de revelar en modo por turnos y antes de confirmar en modo grupal.

## 7. Puntuación
### 7.1 Parámetros
- `PA`: puntos por acertar artista.
- `PT`: puntos por acertar título.
- `Y`: puntos por año exacto.
- `S1`: primera sustracción absoluta.
- `Sn`: sustracción sucesiva.
- `B`: bonus por acertar artista, título y año exacto.

### 7.2 Modo sin Spotify
Solo se puntúa el año. Artista, título y bonus no intervienen:
- `d = 0`: `Y`
- `d = 1`: `Y - S1`
- `d >= 2`: `Y - S1 - (d - 1) * Sn`

`d` es la diferencia absoluta entre año respondido y año correcto. La puntuación puede ser negativa. El año debe estar introducido y ser numérico.

### 7.3 Modo Spotify
- Artista: `PA` si coincide; 0 si no.
- Título: `PT` si coincide; 0 si no.
- Año: misma fórmula de `Y`, `S1` y `Sn`.
- Bonus `B`: solo si artista, título y año son exactos.
- Total de ronda: suma de los conceptos aplicables.

## 8. Marcador y clasificación
- Todos los participantes aparecen desde el comienzo de la partida.
- Se muestra puntuación acumulada y clasificación descendente.
- El marcador se actualiza al confirmar cada ronda.
- Al agotarse las canciones disponibles, se muestra la clasificación final.
- No se repiten canciones durante una partida.

## 9. Arquitectura de catálogo y evolución Spotify
La lógica de partida debe consumir un formato normalizado de canción, independientemente de su origen:
`{ id, title, artist, year, genres, regions, language, hit, uri, image, url }`.

Proveedores:
1. Catálogo local sin Spotify.
2. Playlist Spotify.

Los filtros del catálogo local establecen el diseño objetivo para una futura búsqueda Spotify. Spotify permite ciertos criterios como género y año, pero no ofrece filtros directos y fiables para idioma, país de origen ni relevancia editorial. Esos filtros requerirán metadatos adicionales. No se debe confundir mercado de disponibilidad con país de origen. La relevancia «Grandes éxitos» puede aproximarse con metadatos propios o popularidad, pero no presentarse como una etiqueta oficial de Spotify.

## 10. Interfaz y accesibilidad
- Diseño oscuro, responsive y optimizado para móvil.
- Verde de acento inspirado en Spotify, sin depender de la marca para el modo sin Spotify.
- Los dos orígenes se presentan al principio como opciones equivalentes.
- En modo sin Spotify no se muestran controles de conexión, playlist ni respuestas de artista/título.
- Los filtros deben ser visibles, desplegables o chips seleccionables y responder inmediatamente.
- Los botones de inicio deben tener validación y mensajes claros.
- Respuestas ocultas hasta la acción manual de revelar.
- Los controles deben seguir funcionando en móvil y tras actualizar la PWA.

## 11. Integración técnica
- PWA estática con HTML, CSS y JavaScript.
- Spotify Authorization Code con PKCE; no almacenar Client Secret.
- Spotify Web Playback SDK sujeto a requisitos y restricciones vigentes.
- No descargar ni almacenar audio.
- Catálogo local de metadatos sin audio.
- Service worker con versión de caché actualizada en cada despliegue relevante.

## 12. Criterios de aceptación
1. Se puede seleccionar Sin Spotify o Con Spotify desde el inicio.
2. Sin Spotify se puede empezar sin login, playlist ni red de Spotify.
3. Los filtros se muestran y se pueden seleccionar; el contador cambia con ellos.
4. Sin Spotify se muestran artista y título como pista; solo se pregunta y puntúa el año.
5. En modo sin Spotify no se reproduce audio ni se muestra un temporizador de escucha obligatorio; artista y título se muestran antes de revelar el año.
6. En modo Spotify se requiere playlist y se reproduce el fragmento de 30 segundos.
7. En modo por turnos solo puntúa el participante asignado.
8. En modo grupal se evalúa a todos individualmente.
9. El año es obligatorio para cada participante que interviene en la ronda.
10. No se puede confirmar ni avanzar si falta algún año.
11. La fórmula del año, los puntos negativos y el bonus Spotify se calculan correctamente.
12. Todos los participantes aparecen en el marcador en ambas modalidades.
13. Las canciones no se repiten en una partida.
14. La clasificación final aparece al agotarse el catálogo o playlist.
15. Las respuestas permanecen ocultas hasta la revelación manual.

## 13. Estado de validación
La versión 1.4 reorganiza la experiencia en dos modos de juego. La sintaxis del JavaScript y la estructura del paquete deben verificarse antes de publicar. La conexión Spotify y reproducción real siguen pendientes de validación con una cuenta elegible.
