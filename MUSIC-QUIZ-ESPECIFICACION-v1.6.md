# MUSIC QUIZ — Especificación funcional y técnica v1.6

## 1. Objetivo
Dos modalidades principales:
- **Sin Spotify:** catálogo local, sin audio; se muestran artista y título y solo se adivina el año.
- **Con Spotify:** Mi playlist o Selección por filtros; audio de 30 segundos y puntuación de artista, título y año.

## 2. Catálogo local sin Spotify
El catálogo es independiente del código de la aplicación y se almacena en IndexedDB. El catálogo inicial debe contener **al menos 10.000 canciones únicas y verificadas**. Los metadatos mínimos son ID estable, título, artista, año, géneros, procedencia (país/región), idioma y relevancia. Se pueden conservar también MBID, URL de fuente y fecha de importación.

La aplicación debe deduplicar por identificador MusicBrainz cuando exista y, como respaldo, por combinación normalizada de artista + título + año. No se debe contar una canción como nueva si ya existe con otro ID externo.

### Estado de la implementación v1.6
- Se incorpora almacenamiento persistente IndexedDB.
- El catálogo semilla se copia a IndexedDB la primera vez.
- Se añade exportación del catálogo local en JSON.
- Se añaden los parámetros N y M y la validación del tamaño de repertorio.
- Se incorpora el punto de integración `CATALOG_API_ENDPOINT` para solicitar ampliaciones al servicio externo.
- **El ZIP no incluye todavía un catálogo real de 10.000 canciones.** El catálogo semilla anterior se conserva y no debe presentarse como si alcanzara el mínimo.
- **La ampliación automática externa no queda operativa hasta desplegar un backend** en ese endpoint. No es correcto llamar directamente a MusicBrainz desde el navegador como solución de producción: MusicBrainz exige un User-Agent identificable y limita el uso a una petición por segundo. El navegador no permite establecer libremente el encabezado User-Agent; por ello las consultas deben pasar por un servicio backend/serverless que identifique la aplicación y aplique cola, caché y rate limit.

## 3. Tamaño de repertorio configurable
Antes de iniciar la partida:
- `N`: mínimo de canciones para modalidad grupal (valor inicial 30).
- `M`: canciones por jugador en modalidad por turnos (valor inicial 10).

Necesidad de canciones:
- Grupal: `N`.
- Por turnos/individual: `número de participantes × M`.

La aplicación filtra primero el catálogo local. Si hay conexión y faltan canciones, solicita ampliación al backend. Después de incorporar y deduplicar los resultados, vuelve a aplicar los filtros. Solo inicia si el número final alcanza el mínimo. Si no, muestra cuántas hay, cuántas faltan y permite ampliar los filtros. No debe repetir canciones en una partida.

## 4. Filtros
Multiselección por grupo:
- Géneros: Pop, Rock, Pop rock, Rock alternativo, Indie, Disco/Funk, Soul/R&B, Hip hop/Rap, Electrónica, Reggae/Ska, Punk/Metal, Jazz/Blues, Flamenco, Música latina, Cantautor, Folk/Country, Clásica/Bandas sonoras.
- Décadas: 1950–2020.
- País/región: España, EEUU, Gran Bretaña, Italia, Europa, Latinoamérica, Internacional.
- Idioma: Español, Inglés, Otros.
- Relevancia: Grandes éxitos / Cualquiera.

OR dentro de cada grupo y AND entre grupos. Un grupo vacío no restringe. Las etiquetas de procedencia, idioma y relevancia deben proceder de metadatos, no inferirse sin evidencia.

## 5. Fuente y calidad de datos
MusicBrainz puede aportar grabaciones, artistas, fechas, tags y áreas asociadas, pero no garantiza por sí solo idioma, grandes éxitos ni país de origen inequívoco para cada canción. Las fechas pueden ser de publicación de una edición concreta o de primera publicación; la aplicación debe adoptar una política consistente (preferentemente primera fecha de publicación de la grabación cuando esté disponible) y conservar el campo fuente.
MusicBrainz API: https://musicbrainz.org/doc/MusicBrainz_API
Rate limiting: https://musicbrainz.org/doc/MusicBrainz_API/Rate_Limiting
La capa backend debe:
- incluir User-Agent descriptivo de MUSIC QUIZ y contacto del mantenedor;
- no superar una petición por segundo;
- cachear respuestas;
- respetar errores 503 y reintentar con espera;
- limitar cada ampliación y devolver datos normalizados;
- respetar licencias/atribución de los datos.

## 6. Crecimiento y persistencia
- Con conexión: comprobar suficiencia, pedir solo las canciones que falten y añadirlas a IndexedDB.
- Sin conexión: utilizar el catálogo local disponible.
- Exportar catálogo local a JSON para copia de seguridad y traslado.
- Deduplicar cada importación.
- No borrar el catálogo existente al actualizar la PWA.
- Mostrar total local, total coincidente con filtros y faltantes para la partida.
- No hacer sincronizaciones masivas automáticas en segundo plano: las ampliaciones se disparan por necesidad de la partida y se limitan para no saturar fuentes externas.

## 7. Spotify
Con Spotify ofrece:
1. Mi playlist.
2. Selección por filtros, construyendo un repertorio temporal sin crear playlist en la cuenta.
La búsqueda usa género/año cuando esté soportado; país de origen e idioma requieren metadatos complementarios; grandes éxitos se aproxima mediante popularidad y se informa de ello.

## 8. Juego y puntuación
- Modalidad por turnos: solo puntúa el participante asignado.
- Modalidad grupal: todos responden y se evalúan individualmente.
- Sin Spotify: artista y título visibles como pista; solo se introduce y puntúa el año.
- Spotify: se reproduce audio; se evalúan artista, título y año.
- El año es obligatorio para todos los participantes que intervienen antes de avanzar.
- Año: diferencia `d` absoluta. Si d=0: Y; si d=1: Y−S1; si d>=2: Y−S1−(d−1)×Sn.
- En Spotify, artista PA, título PT y bonus B solo si artista, título y año son exactos.
- Todos aparecen en el marcador. No repetir canciones. Mostrar clasificación final al agotar repertorio.

## 9. Arquitectura
PWA estática en GitHub Pages + IndexedDB en cliente + servicio serverless/backend de catálogo.
La API key/secret de proveedores nunca se coloca en el frontend. El endpoint de catálogo debe validar filtros, deduplicar, cachear, aplicar rate limit y devolver canciones normalizadas.
Formato normalizado:
`{ id, mbid, title, artist, year, genres, regions, language, hit, source, sourceUrl, importedAt }`

## 10. Criterios de aceptación
1. El catálogo inicial real tiene >=10.000 canciones únicas.
2. El total local y los resultados de filtros se muestran al usuario.
3. N y M se pueden configurar.
4. Grupal exige N; por turnos exige participantes×M.
5. Con conexión, si faltan canciones, se solicita ampliación externa.
6. Las canciones nuevas se validan, deduplican y persisten en IndexedDB.
7. Tras cerrar y abrir la PWA, las canciones incorporadas siguen disponibles.
8. Sin conexión, se juega con el catálogo local.
9. Si no se alcanza el mínimo, no se inicia la partida y se explica el déficit.
10. No hay repeticiones en una partida.
11. El catálogo puede exportarse en JSON.
12. MusicBrainz se consulta exclusivamente a través de backend con User-Agent y máximo una petición por segundo.

## 11. Pendientes para completar el requisito de 10.000
- Preparar e importar el conjunto inicial de al menos 10.000 registros.
- Desplegar el backend/serverless de consulta MusicBrainz con identificación, cola, caché y normalización.
- Completar la clasificación de idioma, procedencia y relevancia con fuentes verificables.
- Probar ampliación, persistencia, exportación y funcionamiento offline en móvil.
