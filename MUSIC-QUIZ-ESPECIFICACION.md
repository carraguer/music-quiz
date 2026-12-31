# MUSIC QUIZ – Spotify Edition
## Especificación funcional revisada · Versión 1.1

## 1. Objetivo
Aplicación web progresiva (PWA) para organizar un concurso musical a partir de una playlist de Spotify. La aplicación selecciona canciones aleatoriamente, reproduce un fragmento de 30 segundos, mantiene oculta la identidad de la canción hasta que se solicite revelar y gestiona la puntuación.

## 2. Configuración obligatoria antes de cada partida
Antes de iniciar la primera canción se debe completar la configuración:

1. Conectar Spotify y seleccionar una playlist mediante selector o enlace.
2. Elegir modalidad: **Por turnos** o **Grupal**.
3. Configurar participantes: añadir nombres, eliminar o corregir nombres. Se requieren al menos dos participantes. La lista de participantes es común a ambas modalidades.
4. Configurar la puntuación de artista, título, año exacto, primera sustracción, sustracción sucesiva y bonus.
5. Iniciar partida. La configuración queda fijada para esa partida.

Todos los participantes deben aparecer en el marcador general, independientemente de la modalidad.

## 3. Flujo de canción
- La aplicación elige una canción aleatoria de la playlist sin repetirla durante la partida.
- Se muestra un reproductor visual con contador de 30 segundos.
- Al terminar el fragmento, la reproducción se pausa automáticamente.
- La respuesta permanece oculta hasta que el usuario pulsa **Revelar respuesta**.
- Antes de revelar no se muestran título, artista ni año.
- No se puede avanzar a la siguiente canción hasta haber introducido el año de respuesta requerido para todos los participantes que intervienen en esa ronda y haber confirmado la evaluación.

## 4. Modalidad por turnos
- Cada canción se asigna a un participante siguiendo el orden configurado.
- En pantalla se identifica claramente a quién le toca.
- Ese participante introduce artista, título y año antes de revelar la respuesta.
- El año es obligatorio: si está vacío, el botón de revelar no permite continuar y se muestra un aviso.
- Tras revelar, se comparan las respuestas y se calcula la puntuación de ese participante.
- Se actualiza el marcador acumulado de todos los participantes, aunque solo puntúe el participante de esa ronda.
- La siguiente canción pasa al siguiente participante.

## 5. Modalidad grupal
- Todos los participantes escuchan el mismo fragmento y anotan sus respuestas fuera de la aplicación.
- Tras revelar la solución, aparece una ficha de evaluación individual para cada participante.
- Para cada participante se puede marcar si acertó artista y si acertó título, mediante controles independientes.
- Para cada participante se introduce el año que respondió.
- **El año es obligatorio para todos los participantes.** No se puede confirmar la ronda ni avanzar mientras falte un año.
- La aplicación calcula los puntos individualmente y actualiza el marcador general.
- La evaluación de un participante no altera las respuestas ni la puntuación de los demás.

## 6. Marcador
- Mostrar a todos los participantes desde el inicio de la partida.
- Mostrar puntuación acumulada y ordenar por puntuación descendente.
- Actualizar el marcador tras confirmar la puntuación de cada canción.
- Mostrar clasificación final al agotarse las canciones de la playlist.

## 7. Puntuación
Los parámetros se configuran antes de empezar y son comunes a las dos modalidades:

- `PA`: puntos por acertar artista.
- `PT`: puntos por acertar título.
- `Y`: puntos por año exacto.
- `S1`: primera sustracción absoluta, en puntos.
- `Sn`: sustracción sucesiva, en puntos.
- `B`: bonus por acertar artista, título y año exacto.

Artista y título: se otorgan sus puntos configurados si la respuesta coincide; en caso contrario, 0.

Año, siendo `d` la diferencia absoluta entre año respondido y año correcto:

- `d = 0`: `Y`
- `d = 1`: `Y - S1`
- `d >= 2`: `Y - S1 - (d - 1) * Sn`

La puntuación de año puede ser negativa. El bonus `B` solo se concede si artista, título y año son exactos. No se concede por año aproximado.

Puntuación total de la ronda = puntos artista + puntos título + puntos año + bonus.

## 8. Diseño e interfaz
- Diseño oscuro, moderno, responsive y optimizado para móvil.
- Verde inspirado en Spotify como color de acento.
- Pantalla de configuración, pantalla de juego, evaluación individual y clasificación.
- Respuesta oculta durante la escucha.
- Mensajes de validación visibles cuando falte un año o no se pueda avanzar.

## 9. Integración técnica
- PWA estática con HTML, CSS y JavaScript.
- Spotify Authorization Code con PKCE; no se almacena Client Secret.
- Spotify Web Playback SDK para reproducción, sujeto a elegibilidad y restricciones vigentes de Spotify.
- No descargar ni almacenar audio.
- Service worker para recursos estáticos y manifest instalable.

## 10. Criterios de aceptación
1. No se puede iniciar partida sin playlist cargada y al menos dos participantes.
2. Los nombres se configuran antes de la primera canción y todos aparecen en el marcador en ambas modalidades.
3. En modo por turnos, no se puede revelar hasta introducir un año.
4. En modo grupal, tras revelar se puede evaluar por separado artista, título y año de cada participante.
5. En modo grupal, no se puede confirmar ni avanzar mientras falte el año de cualquier participante.
6. Los puntos se calculan con la fórmula configurada, incluido el caso de puntuación negativa.
7. El bonus solo se concede con los tres aciertos exactos.
8. El marcador se actualiza al confirmar cada ronda y muestra a todos los participantes.
9. Las canciones no se repiten durante una partida.
10. La respuesta permanece oculta hasta la acción manual de revelar.

## 11. Limitaciones
La conexión real y la reproducción deben validarse con la aplicación Spotify Developer, el Client ID, una cuenta elegible y la URL HTTPS definitiva. Las restricciones de Spotify API y Web Playback SDK pueden cambiar. El prototipo no debe considerarse validado con una cuenta real hasta completar esas pruebas.


## 1.2 — Modo de demostración sin Spotify

Se incorpora un modo de demostración accesible desde la pantalla de configuración, sin autorización ni playlist de Spotify. Permite iniciar una partida con una pequeña lista de canciones ficticias y probar ambas modalidades, el marcador, el temporizador simulado de 30 segundos, la revelación de respuestas, la evaluación individual y el cálculo de puntos. El modo demo no reproduce audio y sus canciones no proceden de Spotify.

La partida real continúa requiriendo una playlist cargada desde Spotify y un reproductor Spotify compatible. El botón de partida real permanece condicionado a la carga correcta de la playlist. El modo demo se ofrece como alternativa independiente para validar la mecánica antes de conectar Spotify.


## 1.3 — Modo demo jugable con filtros musicales

El modo demo deja de ser una lista fija de canciones ficticias. Pasa a utilizar un catálogo local de metadatos de canciones reales, sin reproducir audio, para que la partida pueda jugarse y probarse sin conexión con Spotify. El reproductor simula el fragmento de 30 segundos y mantiene oculta la identidad de la canción hasta la revelación manual.

### Filtros de selección (multiselección)
- **Géneros:** Pop, Rock, Pop rock, Rock alternativo, Indie, Disco/Funk, Soul/R&B, Hip hop/Rap, Electrónica, Reggae/Ska, Punk/Metal, Jazz/Blues, Flamenco, Música latina, Cantautor, Folk/Country y Clásica/Bandas sonoras.
- **Décadas:** 1950, 1960, 1970, 1980, 1990, 2000, 2010 y 2020.
- **País o continente:** España, EEUU, Gran Bretaña, Italia, Europa, Latinoamérica e Internacional.
- **Idioma:** Español, Inglés y Otros.
- **Relevancia:** Grandes éxitos o Cualquiera.

Se pueden marcar varias opciones dentro de cada grupo. Dentro de un grupo se aplica OR (coincide con cualquiera de las opciones seleccionadas); entre grupos se aplica AND (debe cumplir los grupos que tengan selección). Un grupo sin opciones marcadas no restringe la búsqueda. “Grandes éxitos” limita el catálogo demo a canciones etiquetadas como éxitos; “Cualquiera” incluye también selecciones menos conocidas.

### Selección y avance
- Antes de iniciar se muestra el número de canciones disponibles con los filtros actuales.
- Al comenzar, las canciones que coinciden se mezclan aleatoriamente.
- No se repiten canciones durante una partida.
- Si no hay coincidencias, se informa al usuario y no se inicia la partida.
- En modalidad por turnos se avisa si el número de canciones disponibles es inferior al número de participantes.
- El catálogo demo contiene metadatos (artista, título, año, géneros, región, idioma y etiqueta de éxito); no incluye audio ni enlaces de reproducción.
- El flujo de temporizador, revelación, evaluación individual, obligatoriedad del año, puntuación y clasificación es el mismo que en el modo Spotify.

### Extensión futura a Spotify
La interfaz de filtros debe ser independiente del origen del catálogo. En una fase posterior, el mismo objeto de filtros podrá alimentar un proveedor Spotify. La API de búsqueda de Spotify admite filtros de género y año/rango de años, y búsqueda de pistas/artistas; no ofrece filtros equivalentes directos y fiables para idioma, país de origen del artista ni etiqueta editorial de “gran éxito”. Para esos criterios será necesario enriquecer y clasificar los resultados mediante metadatos propios y/o una capa de catálogo externa autorizada. La popularidad devuelta por Spotify puede servir como aproximación técnica a “Grandes éxitos”, pero no debe presentarse como una clasificación editorial oficial.

La integración Spotify debe tratarse como proveedor de catálogo y reproducción distinto del proveedor local demo. El mismo flujo de partida y puntuación consume una lista normalizada de canciones, de modo que no haya que duplicar la lógica del juego.
