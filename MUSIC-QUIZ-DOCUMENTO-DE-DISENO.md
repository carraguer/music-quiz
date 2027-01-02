# MUSIC QUIZ — Documento de diseño completo

**Versión funcional documentada:** 1.16.2  
**Tipo de producto:** aplicación web progresiva (PWA) para concursos musicales  
**Idioma de interfaz:** español

## 1. Objetivo y concepto

MUSIC QUIZ es un juego de preguntas musicales para varios participantes. En cada ronda se presenta una canción y los jugadores deben identificar su año de publicación y, cuando se juega con Spotify, también su intérprete y título. La aplicación calcula puntos, mantiene una clasificación acumulada y conserva la partida para poder continuarla más tarde.

La aplicación ofrece dos fuentes de canciones: un catálogo local sin audio y Spotify. En ambas fuentes se puede jugar en modalidad grupal o por turnos.

## 2. Modalidades y fuentes

### 2.1 Sin Spotify

- Utiliza el catálogo musical local incluido o disponible para la aplicación.
- No reproduce audio.
- Muestra el título y el artista como pistas.
- La única respuesta que se introduce y puntúa es el año.
- Permite filtrar el repertorio por género, década, país o continente, idioma y relevancia (grandes éxitos o cualquiera), según los metadatos disponibles.
- Permite configurar el tamaño mínimo del repertorio: N canciones para el modo grupal o M canciones por participante para el modo por turnos.
- El repertorio se mezcla y las canciones seleccionadas no se repiten dentro de la partida.
- Se puede exportar el catálogo local.

### 2.2 Con Spotify

Requiere conectar una cuenta de Spotify y utilizar las funciones de reproducción compatibles. La reproducción mediante Spotify Web Playback SDK requiere una cuenta Premium y un dispositivo de reproducción disponible.

Hay dos submodalidades de origen:

1. **Mi playlist:** carga las listas de reproducción de la cuenta o permite pegar el enlace/identificador de una playlist. Se cargan las pistas reproducibles y se forma el mazo de la partida.
2. **Selección por filtros:** busca canciones en el catálogo de Spotify aplicando los criterios configurados. La disponibilidad de algunos criterios depende de los metadatos complementarios que existan.

Para cada canción se puede configurar:
- Duración del fragmento: 15, 30 o 45 segundos.
- Tipo de fragmento: destacado, aleatorio o desde el principio.
- El modo destacado utiliza una posición destacada cuando el registro la contiene. Si no existe esa referencia, utiliza una posición aleatoria. Spotify no identifica automáticamente el estribillo ni garantiza que el fragmento sea la parte más reconocible.

Durante la escucha se ocultan el título y el artista. Se ofrecen controles para pausar, reanudar y reiniciar el fragmento.

## 3. Modalidades de participación

### 3.1 Por turnos

Cada canción corresponde a un participante, siguiendo el orden de la lista. Todos los participantes permanecen en la clasificación acumulada.

- Sin Spotify: el participante introduce únicamente el año.
- Con Spotify: introduce artista, título y año.
- Primero se valida la respuesta; después se revela la solución y se calculan los puntos.
- En los resultados individuales se muestra la respuesta introducida, la solución y el desglose de puntos.
- En artista y título se permite aceptar manualmente una respuesta mediante casillas de aceptación, por ejemplo cuando una respuesta equivalente no coincide literalmente.

### 3.2 Grupal

Todos los participantes responden a la misma canción y se puntúa a cada uno por separado.

- Primero se revela la solución.
- Después se introducen las respuestas de todos los participantes en un formulario común.
- Sin Spotify se introduce el año de cada persona.
- Con Spotify se marca si cada participante ha acertado artista y título y se introduce su año.
- No se puede validar hasta que todos hayan introducido un año.
- Los resultados muestran la puntuación de cada participante; al pulsar una puntuación se consulta su desglose.

## 4. Flujo de pantallas

La interfaz de partida utiliza etapas sucesivas y muestra un único panel principal de etapa cada vez.

### 4.1 Inicio y configuración

La pantalla inicial permite iniciar una partida nueva o continuar una partida guardada. En la configuración se seleccionan:

1. Fuente de canciones: Sin Spotify o Con Spotify.
2. Si se usa Spotify: Mi playlist o Selección por filtros.
3. Configuración de fragmento para Spotify.
4. Modalidad: Por turnos o Grupal.
5. Participantes (se requieren al menos dos).
6. Valores de puntuación.
7. Filtros y tamaño del repertorio cuando se utiliza el catálogo local.

### 4.2 Etapas de juego

**Canción:** presenta la pista o el reproductor. En Sin Spotify se muestran artista y título y el año oculto como `????`. En Spotify se presenta el reproductor sin revelar los metadatos de la canción.

**Formulario:** en modo por turnos permite introducir la respuesta del participante. En modo grupal aparece después de revelar la solución y permite introducir las respuestas de todos.

**Revelación:** presenta artista, título, año y carátula cuando están disponibles. El año se muestra en un campo numérico editable. El usuario puede corregirlo si la fecha del catálogo o de Spotify no corresponde al año de publicación que se desea considerar correcto.

**Resultados:** muestra la puntuación de la ronda o del turno. En el modo por turnos se puede aceptar manualmente artista y título y se recalcula la puntuación correspondiente.

**Clasificación:** muestra los puntos acumulados de todos los participantes y un histórico de rondas plegable. Desde aquí se pasa directamente a la siguiente canción.

Al terminar el repertorio se presenta la clasificación final.

## 5. Año correcto y corrección manual

El año de referencia para puntuar es el valor vigente en el campo editable de la pantalla de revelación (`answerYear`). Inicialmente se carga el año disponible en el registro de la canción. Si el usuario lo modifica, la aplicación valida que sea un número entero entre 1800 y 2100 y actualiza el año de la canción en curso.

La corrección se aplica a los cálculos posteriores de esa ronda:
- puntuación por proximidad del año;
- detección de año exacto;
- bonus por acertar simultáneamente artista, título y año.

Por tanto, el año corregido sustituye al año inicial como dato correcto de esa canción para el cálculo de resultados. No se modifica automáticamente el catálogo original ni se sincroniza la corrección con Spotify. El botón de búsqueda del año abre una búsqueda web orientativa; el usuario debe verificar la fuente y decidir qué año introducir.

## 6. Sistema de puntuación

Los valores son configurables antes de iniciar la partida:

- `PA`: puntos por artista correcto.
- `PT`: puntos por título correcto.
- `Y`: puntos por año exacto.
- `S1`: primera sustracción por desviación de un año.
- `Sn`: sustracción por cada año adicional de desviación.
- `B`: bonus por acertar artista, título y año.

Para una respuesta de año con diferencia absoluta `d` respecto al año correcto:

- Si `d = 0`: `Y`.
- Si `d = 1`: `Y - S1`.
- Si `d >= 2`: `Y - S1 - (d - 1) × Sn`.

La puntuación de año puede ser negativa; no se aplica un suelo de cero.

En Spotify, la puntuación total es la suma de artista, título, año y bonus cuando corresponda. El bonus se concede cuando artista y título están aceptados y el año introducido coincide exactamente con el año correcto vigente. En Sin Spotify solo se puntúa el año.

En modo por turnos, la aceptación manual de artista o título actualiza el total de la ronda y la clasificación acumulada. En modo grupal, artista y título se marcan como acertados durante la introducción de respuestas.

## 7. Clasificación e histórico

La clasificación acumulada ordena a los participantes por puntos totales. El histórico de rondas se mantiene plegado para no ocupar espacio y permite consultar el resumen de cada ronda. Los resultados individuales muestran el desglose de categorías cuando está disponible.

## 8. Guardado y recuperación

La aplicación guarda automáticamente la partida en el almacenamiento local del navegador (`localStorage`). Se conservan, entre otros datos, participantes, modalidad, fuente, configuración de puntuación, mazo pendiente, canción actual, ronda, turno, clasificación, histórico, etapa, respuestas y configuración del fragmento.

La opción **Seguir partida** recupera la partida guardada y la etapa registrada. La sesión de Spotify puede requerir reconexión si el token ha caducado o el reproductor no está disponible. Al finalizar la partida se elimina el guardado activo.

El guardado es local al navegador/dispositivo; no es una sincronización en la nube ni una copia de seguridad entre dispositivos.

## 9. PWA, publicación y estructura

La aplicación se distribuye como PWA, con manifiesto y service worker para la instalación y caché de recursos. Se publica en GitHub Pages:

- `https://carraguer.github.io/music-quiz/`
- Repositorio: `https://github.com/carraguer/music-quiz`

Archivos principales:
- `index.html`: estructura de pantallas y controles.
- `styles.css`: presentación adaptable.
- `app.js`: lógica de juego, Spotify, puntuación y guardado.
- `sw.js`: caché y actualización de recursos.
- `manifest.webmanifest`: metadatos de instalación PWA.
- `catalog-seed.json`: datos iniciales del catálogo local.
- `icon.svg`: icono de la aplicación.

Para publicar una versión, se sustituyen los archivos de la carpeta de la aplicación en la raíz del repositorio y se confirma el cambio en GitHub. La versión de caché del service worker y las referencias versionadas a los recursos deben mantenerse alineadas con la versión de la aplicación.

## 10. Límites y aspectos que requieren validación

- La calidad y exhaustividad del catálogo local dependen de sus registros y metadatos; no se debe asumir que todas las canciones o años están verificados.
- La búsqueda por filtros en Spotify depende de los datos disponibles para cada criterio y del acceso que permita la API.
- La posición destacada no equivale necesariamente al estribillo.
- La reproducción real depende de Spotify, de los permisos, del estado de la sesión, de la cuenta Premium y de que el dispositivo esté listo.
- El guardado local no sincroniza partidas entre navegadores o dispositivos.
- La corrección del año se aplica a la canción de la partida en curso, no al catálogo persistente.
- La validación estática de JavaScript y del ZIP no sustituye una prueba integral en navegador, móvil ni una prueba real de Spotify.

---

**Historial resumido de evolución incluido en esta versión:** la aplicación ha incorporado progresivamente modalidades grupal y por turnos, reproducción Spotify, fragmentos configurables, controles de reproducción, navegación entre etapas, guardado y recuperación de partidas, búsqueda orientativa del año original y edición manual del año correcto en la revelación. Este documento describe el comportamiento consolidado de la versión 1.14.0; no es un registro de cambios de cada versión histórica.


## Ajuste de interfaz de revelación — versión 1.14.2

En la pantalla de revelación de la respuesta:
- El control «Etapa anterior» se sitúa debajo de la tarjeta de respuesta.
- El año correcto se presenta centrado en una línea compacta, con un campo dimensionado para cuatro dígitos.
- A la derecha del año aparece un botón de lupa que abre la búsqueda web del año original de publicación.
- Se elimina el botón de texto de búsqueda que aparecía bajo la portada y también su explicación.
- La portada se adapta al espacio vertical y al ancho disponible, manteniendo proporción cuadrada. En pantallas de poca altura reduce su tamaño para evitar desplazamiento vertical en esta etapa.
- La edición del año sigue actualizando el año correcto de la canción y se utiliza para calcular los resultados.

La lupa realiza una búsqueda externa; no valida ni cambia automáticamente el año. El usuario confirma el año correcto editando el campo.


## Persistencia y reconexión de Spotify — versión 1.14.3

La autorización de Spotify (token de acceso, vencimiento y token de renovación) se conserva en almacenamiento local para que pueda recuperarse después de cerrar por completo el navegador o la PWA. Al abrir de nuevo la aplicación se restaura la autorización, se renueva el token de acceso cuando sea necesario y se vuelve a cargar el SDK de Spotify para crear un nuevo reproductor/dispositivo. La partida guardada se puede continuar sin depender de que el dispositivo anterior siga vivo.

El token de renovación se conserva cuando Spotify no devuelve uno nuevo durante una renovación. La restauración del reproductor es asíncrona: el SDK debe emitir el evento «ready» antes de que pueda reproducirse audio. Si la autorización ha sido revocada o Spotify no permite renovar el token, será necesario volver a autorizar la cuenta desde el botón de conexión.


## Reconexión explícita del reproductor al continuar partida — versión 1.14.4

Al seleccionar «Seguir partida», la aplicación restaura el estado del juego y, en partidas Spotify, espera a que el SDK de Spotify esté cargado y emita el evento `ready` con un nuevo identificador de dispositivo antes de declarar el reproductor disponible. Se renueva el token de acceso cuando está próximo a caducar. La reproducción y la reanudación solicitan esta comprobación antes de usar el dispositivo.

El botón superior de Spotify ya no inicia un nuevo flujo OAuth cuando existe una autorización guardada: intenta recuperar el token, cargar/iniciar el reproductor y actualizar las playlists. Solo inicia la autorización OAuth cuando no hay una sesión disponible. Así, continuar una partida no depende de volver a entrar en «Mi playlist» ni de cargar de nuevo el setlist; las canciones de la partida ya están guardadas en el estado de juego.


## Alineación del año y tamaño de portada — versión 1.14.5

En la tarjeta de revelación, el campo editable del año queda centrado respecto al ancho de la tarjeta y al resto de la información. El botón de lupa se posiciona de forma independiente a la derecha, por lo que no desplaza el centro visual del año. La carátula aumenta de tamaño y se adapta a la altura disponible, conservando su formato cuadrado y los límites para evitar desplazamiento vertical.


## Compactación de resultados de turno — versión 1.14.6

Se elimina la frase de ayuda que explicaba que se puede pulsar una puntuación para consultar su desglose. La tarjeta de resultados reduce márgenes, tamaños tipográficos, espacios entre filas y tamaño del botón de clasificación. Se mantiene la respuesta introducida, la respuesta correcta, las casillas de aceptación manual y el desglose de puntos. El diseño adapta aún más estos elementos en pantallas de poca altura para minimizar el desplazamiento vertical.


## Navegación de revelación y botones de avance — versión 1.14.7

En el modo individual, el botón «Ver resultados del turno» se coloca inmediatamente debajo de la tarjeta de revelación y utiliza el estilo primario verde con texto blanco. Los botones que avanzan a la siguiente etapa usan el estilo primario; «Etapa anterior» mantiene el estilo secundario para distinguir la navegación hacia atrás.

Se corrige la navegación desde la revelación de vuelta al formulario individual: al regresar a «Tu respuesta» se restablece el estado de revelación para que «Validar respuesta» vuelva a ejecutar la validación y avance otra vez a la pantalla de revelación, en lugar de quedar bloqueado por el indicador `revealed`.


## Bloqueo de respuestas tras revelar — versión 1.14.8

En el modo individual, una vez validada la respuesta y mostrada la solución, los campos de artista, título y año quedan bloqueados. Si se pulsa «Etapa anterior» para regresar al formulario, los datos siguen visibles pero no se pueden modificar. El botón cambia a «Ver solución» y permite volver a la pantalla de revelación para continuar el flujo normal hacia los resultados. El estado de bloqueo también se restaura al recuperar una partida guardada.


## Navegación en la etapa de revelación — versión 1.14.9

Se oculta el botón «Etapa anterior» durante la pantalla de revelación en el modo individual y grupal. El flujo no permite regresar desde la solución a una etapa anterior; se mantiene la navegación habitual en las demás etapas.


## Aprovechamiento de altura en resultados individuales — versión 1.14.10

La tarjeta de resultados de la ronda individual ocupa el espacio vertical disponible en el área de juego. Se recupera tamaño de texto y separación entre filas para mejorar la legibilidad, y se distribuyen los bloques verticalmente para aprovechar la altura sin introducir scroll cuando el contenido cabe en pantalla. El diseño mantiene ajustes específicos para pantallas de menor altura.


## Posición del botón «Etapa anterior» — versión 1.14.11

El botón «Etapa anterior» se coloca al final del contenedor de etapas, debajo del contenido y de los controles de avance, y se muestra en todas las etapas cuando existe una etapa previa en el historial, incluida la revelación. Se mantiene oculto únicamente cuando no hay una etapa anterior a la que regresar.


## Visibilidad completa del botón de resultados — versión 1.14.12

Se ajusta la distribución vertical de la tarjeta de resultados individuales para reservar espacio explícito al botón verde de avance. Se compactan ligeramente el encabezado, los metadatos de canción y los espacios entre filas, manteniendo el tamaño legible de respuestas y puntuaciones. El botón de avance no se contrae ni queda recortado por el contenedor.


## Botones de avance fuera de las tarjetas — versión 1.14.13

Los botones verdes que avanzan de etapa se sitúan fuera de las tarjetas y formularios, como controles hermanos dentro del contenedor de etapas: «Validar respuesta», «Validar respuestas», «Ver clasificación total» y «Siguiente canción». La lógica de visibilidad se sincroniza con la etapa activa. Esto evita que el desbordamiento o el alto interno de una tarjeta recorte los botones y permite que permanezcan completos y accesibles. «Etapa anterior» sigue al final del contenedor.


## Mejora visual del formulario individual — versión 1.14.14

Se aumenta el tamaño de los subtítulos y la tipografía de las etiquetas del formulario individual. Se corrigen interlineados y separaciones para que título, subtítulo, etiquetas y campos tengan una jerarquía más clara. Los tres campos editables se presentan en una única columna y ocupan todo el ancho interior de la tarjeta, con altura y padding más cómodos. Se mantienen ajustes para pantallas de poca altura.


## Homogeneización de botones de navegación — versión 1.14.15

Todos los botones verdes de avance y el botón secundario «Etapa anterior» comparten las mismas dimensiones: ancho completo, altura fija de 50 px, padding horizontal uniforme, radio de borde, tamaño de texto y alineación centrada. De este modo, los controles de avanzar y volver tienen el mismo tamaño visual en todas las etapas y dispositivos.

## Nueva modalidad «Línea del tiempo» — versión 1.15.0

### Configuración
- Nueva modalidad individual disponible con Spotify y «Mi playlist».
- Se utiliza la playlist completa, en orden aleatorio, sin aplicar el límite de canciones por jugador de los filtros de catálogo.
- Se configura el número de aciertos necesarios para ganar (valor inicial: 10).
- Cada participante recibe dos años distintos, elegidos aleatoriamente entre 1980 y 2010 inclusive. Cada participante conserva su propia cronología.

### Turno
- Se reproduce el fragmento Spotify de la canción y se identifica al participante activo.
- El formulario pide artista y título; no pide escribir un año.
- Debajo se muestra una rueda táctil de posiciones cronológicas: antes del primer año, entre dos años consecutivos o después del último.
- La posición central se puede cambiar tocando las posiciones vecinas o deslizando verticalmente. El botón verde «Validar» ocupa el centro de la rueda; las referencias superiores e inferiores usan el mismo estilo tipográfico.
- Al validar se revela la canción y se comprueba la posición. Los límites son inclusivos: si el año real coincide con cualquiera de los dos años que delimitan el intervalo elegido, cuenta como acierto.
- Si acierta, el año real se incorpora a la cronología personal en orden creciente. Si falla, la cronología no cambia.
- Artista y título se puntúan con los valores configurados en la partida, pero sus puntos se reservan exclusivamente para desempates; no se suman a los años acertados ni alteran la clasificación ordinaria.
- En la pantalla de resultados de cada ronda se puede aceptar manualmente o rechazar la respuesta de artista y título. El cambio actualiza los puntos de desempate.
- La clasificación general muestra primero los años acertados y después los puntos de desempate.

### Victoria y desempate
- Se comprueba el objetivo al finalizar el ciclo de turnos, para permitir que quienes juegan en la misma ronda puedan alcanzar el objetivo antes de declarar ganador.
- Si varios participantes alcanzan el objetivo en el mismo ciclo, gana quien tenga más puntos acumulados por artista y título.
- Si persiste el empate, las rondas adicionales se juegan únicamente entre los empatados. Se comparan los aciertos de año de cada ronda adicional y, si siguen igualados, los puntos de artista/título de esa ronda. Se repiten rondas mientras queden canciones y persista el empate.
- Si se agota la playlist sin resolver el desempate, la partida termina sin ganador.

### Pantalla y adaptación móvil
- La rueda aparece debajo de los campos de artista y título.
- Los campos y la rueda usan espaciados compactos y medidas adaptables a la altura de pantalla, con el objetivo de mostrar el formulario completo sin scroll vertical.
- La rueda presenta hasta tres posiciones anteriores y tres posteriores a la selección; cuando no existen suficientes posiciones se conservan espacios simétricos.
- El botón de validación central mantiene el estilo y dimensiones homogéneas de los botones de avance del juego.

### Datos de playlist
- La modalidad necesita un año de publicación para poder comprobar la posición. Las canciones de Spotify sin año de publicación disponible se excluyen del repertorio de esta modalidad y se informa de cuántas se han omitido. El resto de modalidades mantiene el comportamiento habitual.
- La partida guarda cronologías, aciertos, puntuaciones, participantes activos en desempate, canción y posición seleccionada para poder continuarla.

- En revelación se puede corregir el año de publicación si Spotify muestra una fecha de reedición; la posición se recalcula con el año corregido. Si coincide con un año ya existente, suma el acierto sin duplicar la fecha en la cronología.


## Rueda cronológica con validación entre límites — versión 1.15.1

La rueda ya no muestra el intervalo completo como una etiqueta encima del botón. En su lugar, muestra hasta tres años en orden descendente por encima y hasta tres por debajo. Para un intervalo interior, el límite superior seleccionado queda inmediatamente encima del botón «VALIDAR» y el límite inferior inmediatamente debajo, de modo que la acción aparece físicamente entre los dos años que delimitan la posición. En los extremos se muestran las etiquetas «Antes de [año]» o «Después de [año]». Se conserva la navegación táctil vertical y el botón central.


## Rueda cronológica ajustada al boceto — versión 1.15.2

La rueda presenta la cronología en vertical y en orden descendente: los años más recientes arriba y los más antiguos abajo. Para un intervalo interior, el límite superior (año más reciente) aparece resaltado inmediatamente encima del botón «VALIDAR», y el límite inferior (año más antiguo) aparece resaltado inmediatamente debajo. Hasta dos años adicionales de contexto se muestran por encima y por debajo, respectivamente. Así, por ejemplo, un intervalo entre 2004 y 2012 se visualiza con años recientes como 2022 y 2020 por encima de 2012, el botón en medio, y años anteriores como 1993 y 1980 por debajo de 2004. En los intervalos extremos, el botón queda antes del año más antiguo o después del más reciente, según corresponda. Se mantiene la navegación táctil entre intervalos.


## Corrección de límites recuadrados y adyacentes — versión 1.15.3

En los intervalos interiores, los años se ordenan correctamente en sentido descendente alrededor del botón. El límite superior (año más reciente del intervalo) es el último elemento inmediatamente encima de «VALIDAR» y el límite inferior (año más antiguo) es el primer elemento inmediatamente debajo. Ambos límites tienen un recuadro verde visible. Los años de contexto quedan por encima y por debajo de esos dos límites, sin intercalarse entre el botón y los recuadros.


## Corrección de orden y posición de la rueda — versión 1.15.4

Se corrige la selección de los elementos visibles para que los años de contexto no desplacen el límite seleccionado lejos del botón. En intervalos interiores se muestran como máximo los tres años más próximos de cada lado: los años superiores en orden descendente y con el límite superior como último elemento, inmediatamente encima de VALIDAR; los inferiores en orden descendente y con el límite inferior como primer elemento, inmediatamente debajo de VALIDAR. Ambos límites llevan recuadro. En los intervalos extremos, el año límite queda junto al botón por el lado cronológicamente correspondiente. Los años de contexto permanecen al otro lado de cada límite.


## Topes y orden cronológico estable de la rueda — versión 1.15.5

La rueda deja de funcionar de forma circular: al alcanzar el primer o último intervalo, los gestos y la rueda del ratón no avanzan más allá del extremo. La representación se calcula siempre desde la cronología ordenada ascendentemente y se presenta visualmente en orden descendente. Para un intervalo interior, los años más recientes aparecen arriba y el límite superior queda como último elemento antes del botón; debajo aparecen el límite inferior y los años anteriores en orden descendente. En el extremo anterior, el año más antiguo queda inmediatamente encima del botón; en el extremo posterior, el año más reciente queda inmediatamente debajo. Los años de contexto no cruzan el botón ni cambian de lado al navegar.


## Eliminación de huecos entre años y límites seleccionados — versión 1.15.6

Los espacios vacíos de la rueda se sitúan en los extremos exteriores, nunca entre un año de contexto y el año límite recuadrado que queda junto a «VALIDAR». En la zona superior, los huecos se colocan antes de los años de contexto; en la zona inferior, después de los años de contexto. Así, los años visibles quedan agrupados junto al botón sin huecos intermedios.


## Resultados de Línea del tiempo — versión 1.16.0

- Se elimina el texto explicativo bajo «Tu respuesta» en esta modalidad para ahorrar altura.
- En resultados de ronda, artista y título incluyen casillas de aceptación manual. Se pueden marcar o desmarcar tras ver la solución; los puntos de ambos conceptos se actualizan en el marcador de desempate.
- El resultado cronológico se mantiene separado: acertar la posición suma un año acertado e incorpora el año a la cronología.
- En clasificación y resultados generales se muestra primero el número de años acertados y después los puntos de artista/título, identificados como puntos de desempate. Estos puntos no sustituyen ni se suman al número de aciertos.


## Revisión integral del flujo de etapas — versión 1.16.1

Se fija el flujo de etapas por modalidad y se hace explícita la visibilidad de la acción principal en cada nueva canción.

### Sin Spotify — modo grupal
Canción (artista y título visibles, año oculto) → Revelar solución → Introducir respuestas de todos → Resultados de ronda → Clasificación general → Siguiente canción.

### Sin Spotify — modo por turnos
Canción (artista y título visibles, año oculto) → Introducir año → Revelar solución → Resultados del turno → Clasificación general → Siguiente canción.

### Spotify — modo grupal
Canción y fragmento ocultando metadatos → Revelar solución → Introducir respuestas de todos → Resultados de ronda → Clasificación general → Siguiente canción.

### Spotify — modo por turnos
Canción y fragmento ocultando metadatos → Introducir artista, título y año → Revelar solución → Resultados del turno (aceptación manual de artista/título) → Clasificación general → Siguiente canción.

### Spotify — Línea del tiempo
Canción y fragmento → Introducir artista y título y seleccionar intervalo en la rueda → Validar (revela la solución y registra el acierto cronológico) → Resultados de ronda (aceptación manual de artista/título, cuyos puntos solo sirven para desempate) → Clasificación general (años acertados primero, puntos de desempate después) → Siguiente canción/jugador → vuelve a Canción.

En cada nueva canción se reinicia la pila de etapas, se limpia el estado de respuesta anterior, se habilita el botón «Introducir respuesta» para los modos individuales y se oculta «Revelar» en esos modos. En el modo grupal se muestra «Revelar» y la entrada de respuestas se ofrece después de revelar. Esto evita que el estado visual de una canción anterior oculte el formulario de la siguiente.


## Presentación compacta de la clasificación — versión 1.16.2

En Línea del tiempo, la clasificación muestra exclusivamente dos valores numéricos separados por una barra: años acertados / puntos de artista y título para desempate. Se reduce el espaciado vertical de las filas y del panel de clasificación.
