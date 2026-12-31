# MUSIC QUIZ
## Especificación funcional y de diseño · Versión 1.5
**Fecha:** 31 de diciembre de 2026

## 1. Visión general

MUSIC QUIZ es una aplicación web progresiva (PWA) para organizar concursos musicales. La experiencia ofrece **dos modalidades principales de juego** y, dentro de la modalidad conectada, **dos fuentes alternativas de canciones**.

### Modalidad principal A — Sin Spotify
- Utiliza un catálogo local de canciones y metadatos.
- No reproduce audio ni simula una escucha.
- Muestra artista y título como pistas.
- Los participantes deben adivinar únicamente el año de publicación.
- Solo se puntúa el año.

### Modalidad principal B — Con Spotify
Permite elegir una de estas fuentes:

1. **Mi playlist:** el usuario conecta Spotify y selecciona una playlist propia o pega su enlace.
2. **Selección por filtros:** la aplicación busca canciones en el catálogo de Spotify según los filtros musicales seleccionados y crea un repertorio temporal para la partida. No crea ni modifica una playlist en la cuenta del usuario.

En ambas fuentes Spotify:
- Se reproduce un fragmento de 30 segundos por canción mediante Spotify Web Playback SDK.
- Se adivinan artista, título y año.
- Se puntúan las tres categorías y puede aplicarse un bonus por los tres aciertos exactos.

Las tres fuentes utilizan un mismo motor de partida: participantes, modalidad por turnos/grupal, rondas, validación de años, puntuación, marcador y clasificación.

## 2. Flujo inicial y arquitectura de navegación

La primera decisión visible es **¿Cómo quieres jugar?**

- **Sin Spotify**
- **Con Spotify**

No debe aparecer el término «demo» en la interfaz ni presentarse el modo sin Spotify como prueba temporal.

### 2.1 Si se elige Sin Spotify
Se muestran los filtros musicales locales, modalidad, participantes y puntuación del año. No se muestran conexión Spotify, selección de playlist, campos de artista/título ni puntos de artista/título/bonus.

### 2.2 Si se elige Con Spotify
Se muestra un segundo selector:

- **Mi playlist**
- **Selección por filtros**

#### Mi playlist
- Requiere autorización de Spotify.
- Permite seleccionar una playlist accesible para la cuenta o pegar el enlace/ID de una playlist.
- La aplicación obtiene las canciones reproducibles y prepara un repertorio aleatorio sin repeticiones.
- El botón de inicio permanece desactivado hasta que se haya cargado una playlist válida.

#### Selección por filtros
- Requiere autorización de Spotify.
- Presenta los mismos filtros musicales que el modo sin Spotify.
- Busca canciones mediante Spotify Web API Search.
- Combina y deduplica resultados para crear un repertorio temporal.
- El botón «Buscar canciones y empezar» inicia la búsqueda; solo comienza la partida si hay resultados válidos.
- No crea ni guarda una playlist en Spotify.

## 3. Filtros musicales compartidos

Los mismos criterios y controles se utilizan en:
- Catálogo local sin Spotify.
- Selección por filtros con Spotify.

### 3.1 Géneros (multiselección)
- Pop
- Rock
- Pop rock
- Rock alternativo
- Indie
- Disco / Funk
- Soul / R&B
- Hip hop / Rap
- Electrónica
- Reggae / Ska
- Punk / Metal
- Jazz / Blues
- Flamenco
- Música latina
- Cantautor
- Folk / Country
- Clásica / Bandas sonoras

### 3.2 Décadas (multiselección)
1950, 1960, 1970, 1980, 1990, 2000, 2010 y 2020.

### 3.3 País o continente (multiselección)
- España
- EEUU
- Gran Bretaña
- Italia
- Europa
- Latinoamérica
- Internacional

Este criterio representa procedencia del artista, no mercado de disponibilidad de Spotify.

### 3.4 Idioma (multiselección)
- Español
- Inglés
- Otros

### 3.5 Relevancia (selección única)
- **Grandes éxitos**
- **Cualquiera**

### 3.6 Lógica de combinación
- Dentro de cada grupo multiselección se aplica OR: basta con coincidir con una opción elegida.
- Entre grupos diferentes se aplica AND.
- Un grupo sin opciones seleccionadas no restringe ese criterio.
- Relevancia es un selector único.
- Los resultados se mezclan aleatoriamente y no se repiten durante la partida.
- Se informa del número de canciones disponibles/encontradas.
- Si no hay resultados, se informa y se invita a ampliar filtros; nunca se inicia una partida vacía.

## 4. Aplicación de filtros según la fuente

### 4.1 Catálogo local sin Spotify
Cada canción contiene metadatos locales: título, artista, año, géneros, regiones, idioma y etiqueta editorial de grandes éxitos. Los filtros se aplican directamente a esos metadatos.

### 4.2 Selección por filtros Spotify
La búsqueda se construye con los criterios que Spotify permite consultar:
- **Género:** mediante el filtro `genre:` del endpoint Search, con una correspondencia entre las categorías de MUSIC QUIZ y los términos de género admitidos por Spotify.
- **Década/año:** mediante el filtro `year:` con intervalos por década.
- **Mercado:** se usa `ES` para solicitar canciones disponibles en España; esto no equivale al país de origen del artista.

La aplicación deduplica las canciones obtenidas en las distintas consultas y aplica después los filtros complementarios.

#### Limitaciones de metadatos y reglas transparentes
Spotify no proporciona en el objeto de canción un campo directo y fiable para:
- País de origen del artista.
- Idioma de la grabación.
- Etiqueta editorial «Grandes éxitos».

Por ello:
- **País/continente e idioma:** se aplican mediante metadatos complementarios disponibles en el catálogo local de referencia. Si el artista no está clasificado, no se puede verificar el criterio y se excluye cuando el usuario ha seleccionado un filtro que exige esa clasificación. La interfaz debe explicarlo.
- **Grandes éxitos:** en Spotify se aproxima con popularidad de pista (umbral inicial configurable en código, actualmente 65/100). No es una etiqueta oficial de Spotify ni garantiza que una canción histórica muy conocida aparezca como éxito, ya que la popularidad puede favorecer reproducciones recientes.
- **Cualquiera:** no aplica el umbral de popularidad.

La búsqueda por filtros no debe afirmar que todos los criterios son filtros nativos de Spotify. Debe distinguir claramente entre búsqueda directa y enriquecimiento complementario.

#### Límites operativos
- El endpoint Search devuelve un máximo de 10 resultados por tipo y petición.
- Para evitar demasiadas peticiones, la implementación limita las combinaciones género × década consultadas en una ejecución (máximo inicial de 24 consultas).
- Si se alcanza el límite, se informa de que se ha consultado una muestra de combinaciones.
- Se deben manejar errores de autorización, cuota/rate limit, falta de resultados y resultados no reproducibles.
- El repertorio es temporal y vive en memoria durante la partida.

## 5. Configuración de partida compartida

Antes de empezar:
1. Elegir Sin Spotify o Con Spotify.
2. Si se elige Con Spotify, seleccionar Mi playlist o Selección por filtros.
3. Elegir modalidad: Por turnos o Grupal.
4. Añadir al menos dos participantes; permitir eliminar participantes.
5. Configurar puntuación.
6. Cargar/obtener un repertorio válido.
7. Iniciar partida.

Todos los participantes aparecen en el marcador en ambas modalidades.

### Parámetros de puntuación
- PA: puntos por artista.
- PT: puntos por título.
- Y: puntos por año exacto.
- S1: primera sustracción absoluta.
- Sn: sustracción sucesiva.
- B: bonus por artista, título y año exactos.

En Sin Spotify, PA, PT y B no se muestran ni se aplican.

## 6. Modalidades de juego

### 6.1 Por turnos
Cada canción corresponde al siguiente participante según el orden de la lista. Solo puntúa esa persona en esa ronda.

**Sin Spotify**
- Artista y título se muestran como pista.
- El participante introduce únicamente el año antes de revelar.
- El año es obligatorio.
- Solo se puntúa el año.

**Con Spotify**
- Se reproduce el fragmento de 30 segundos.
- El participante introduce artista, título y año antes de revelar.
- El año es obligatorio.
- Se puntúan artista, título, año y bonus cuando corresponda.

### 6.2 Grupal
Todos responden cada canción y se evalúan individualmente.

**Sin Spotify**
- Artista y título se muestran como pista.
- Tras revelar, se introduce el año que ha respondido cada participante.
- No aparecen casillas de acierto de artista ni título.
- Todos los años son obligatorios antes de confirmar.

**Con Spotify**
- Todos escuchan el fragmento.
- Tras revelar, se marca individualmente si cada participante acertó artista y título y se introduce su año.
- Todos los años son obligatorios antes de confirmar.

No se puede confirmar la ronda ni avanzar si falta el año de cualquier participante que deba responder.

## 7. Flujo de canción

### Sin Spotify
1. Se muestra el participante al que le toca o «Todos los participantes».
2. Se muestran artista y título; el año aparece oculto como «????».
3. Los participantes intentan adivinar el año.
4. Se pulsa «Revelar respuesta».
5. Se revela el año correcto.
6. Se registra el año de la persona (por turnos) o de todos (grupal).
7. Se calcula y actualiza la puntuación.
8. Se habilita la siguiente canción solo cuando la respuesta obligatoria está registrada.

No hay reproductor, temporizador de escucha ni audio simulado.

### Con Spotify
1. Se toma aleatoriamente una canción no utilizada del repertorio.
2. Se reproduce durante 30 segundos mediante Web Playback SDK.
3. Al finalizar, se pausa automáticamente y la respuesta sigue oculta.
4. En por turnos, se introducen artista, título y año antes de revelar.
5. En grupal, se revela y se evalúa a cada participante.
6. El año es obligatorio en todos los casos.
7. Se actualiza el marcador y se pasa a la siguiente canción.

## 8. Puntuación

### 8.1 Año
Sea `d` la diferencia absoluta entre año respondido y año correcto:
- d = 0: Y
- d = 1: Y − S1
- d >= 2: Y − S1 − (d − 1) × Sn

Puede haber puntuaciones negativas.

### 8.2 Sin Spotify
Solo se aplica la fórmula del año. Artista, título y bonus no intervienen.

### 8.3 Con Spotify
- Artista: PA si coincide; 0 si no.
- Título: PT si coincide; 0 si no.
- Año: fórmula anterior.
- Bonus B: solo si artista, título y año son exactos.
- Total de ronda: suma de conceptos.

## 9. Marcador y final de partida
- Todos los participantes aparecen desde el comienzo.
- Se muestra puntuación acumulada y clasificación descendente.
- El marcador se actualiza al confirmar cada ronda.
- No se repiten canciones durante una partida.
- Al agotarse el repertorio, se muestra la clasificación final.
- Debe ser posible iniciar una nueva partida y volver a la configuración.

## 10. Diseño de interfaz
- Estética oscura, responsive y optimizada para móvil.
- Verde de acento inspirado en Spotify, pero la modalidad Sin Spotify debe sentirse completa e independiente.
- Selector inicial de dos tarjetas equivalentes: Sin Spotify / Con Spotify.
- En Con Spotify, segundo selector: Mi playlist / Selección por filtros.
- Los filtros deben ser chips o controles multiselección visibles, táctiles y claramente seleccionados; no simples encabezados sin controles.
- Los botones de inicio deben validar los requisitos y ofrecer mensajes de error comprensibles.
- En Sin Spotify se ocultan controles de conexión, playlist, audio y respuestas de artista/título.
- En Spotify se muestran los campos y puntuaciones completos.
- La identidad que deba adivinarse permanece oculta según el flujo definido.
- Debe existir una indicación clara del origen de la canción y de los filtros aplicados.

## 11. Arquitectura técnica
- PWA estática HTML/CSS/JavaScript.
- OAuth Authorization Code con PKCE; nunca almacenar Client Secret en el frontend.
- Spotify Web API Search para la selección por filtros; API de playlist para Mi playlist.
- Spotify Web Playback SDK para reproducir los fragmentos de 30 segundos, sujeto a requisitos y restricciones vigentes.
- No descargar ni almacenar audio.
- Modelo de canción normalizado independiente del proveedor:
  `{ id, title, artist, year, genres, regions, language, hit, popularity, uri, image, url, source }`.
- Proveedores: catálogo local, playlist Spotify, búsqueda filtrada Spotify.
- La partida consume un array de canciones normalizadas y no necesita conocer cómo se obtuvo.
- El Service Worker debe versionar la caché en cada despliegue relevante.

## 12. Criterios de aceptación
1. Se puede elegir Sin Spotify o Con Spotify desde el inicio.
2. Sin Spotify funciona sin login, playlist ni audio.
3. Con Spotify presenta Mi playlist y Selección por filtros.
4. Mi playlist permite cargar una playlist válida y empezar.
5. Selección por filtros muestra los mismos filtros musicales.
6. La búsqueda Spotify usa género/año cuando se han seleccionado y mercado ES para disponibilidad.
7. Procedencia/idioma se identifican como metadatos complementarios, no filtros nativos de Spotify.
8. Grandes éxitos en Spotify se presenta como aproximación por popularidad.
9. No se inicia una partida sin repertorio válido.
10. Los filtros multiselección aplican OR dentro del grupo y AND entre grupos.
11. Sin Spotify muestra artista y título y solo puntúa el año.
12. Spotify reproduce 30 segundos y puntúa artista, título y año.
13. En por turnos solo puntúa el participante asignado.
14. En grupal se evalúa a todos individualmente.
15. No se puede avanzar si falta un año obligatorio.
16. La fórmula del año, puntos negativos y bonus se calculan correctamente.
17. Todos aparecen en el marcador.
18. No se repiten canciones.
19. La clasificación final aparece al agotar el repertorio.
20. La aplicación informa de límites de búsqueda, falta de resultados y restricciones de metadatos.

## 13. Estado de validación
La versión 1.5 incorpora la estructura de navegación y la primera implementación de búsqueda por filtros Spotify usando el endpoint Search, además del catálogo local y la carga de playlist. La búsqueda por filtros está limitada inicialmente a 24 combinaciones de género y década por partida. La sintaxis JavaScript y la estructura del paquete se comprueban en el proceso de generación. La autenticación, las consultas reales, los límites de la cuenta Spotify y la reproducción deben validarse desde el navegador del usuario con su propia aplicación y cuenta Spotify.
