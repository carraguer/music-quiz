# MUSIC QUIZ — Especificación v1.9

## Objetivo
Reorganizar la interfaz de partida en etapas mutuamente excluyentes. No deben permanecer paneles de una etapa anterior visibles al avanzar.

## Decisiones de flujo confirmadas
- Modo grupal: revelar la solución antes de mostrar los formularios de respuestas.
- Modo por turnos: el jugador introduce y valida su respuesta antes de revelar la solución.
- Después de consultar la clasificación, pedir confirmación antes de iniciar la siguiente canción.
- Formularios grupales y resultados parciales priorizan las respuestas y puntuaciones; los datos de la canción se omiten o se muestran en formato reducido.

## Sin Spotify — grupal
1. Panel de canción con artista, título y año oculto; botón Revelar respuesta.
2. Panel de respuesta completa y botón Introducir respuestas.
3. Formulario de todos los participantes, año obligatorio; Validar respuestas.
4. Resultados de ronda: total por participante. Pulsar el total muestra desglose de puntos.
5. Clasificación acumulada, histórico de rondas plegado y Siguiente canción con confirmación.

## Sin Spotify — por turnos
1. Panel de canción con artista, título y ????; participante actual y botón Introducir respuesta.
2. Formulario del participante con año obligatorio; Validar respuesta.
3. Revelación de canción y resultado del participante, con desglose desplegable.
4. Clasificación acumulada e histórico plegado; siguiente canción con confirmación.

## Spotify — grupal
1. Panel de reproducción de 30 segundos y datos ocultos; al terminar se habilita Revelar respuesta.
2. Respuesta completa y botón Introducir respuestas.
3. Formulario de todos los participantes (artista, título y año); Validar respuestas.
4. Resultados por participante con puntuación de artista, título, año y bonus. El desglose se consulta pulsando el total.
5. Clasificación e histórico plegado; siguiente canción con confirmación.

## Spotify — por turnos
1. Reproductor y datos ocultos; participante actual. Tras los 30 segundos se habilita Introducir respuesta.
2. Formulario de artista, título y año; Validar respuesta.
3. Revelación y puntuación del participante.
4. Clasificación e histórico plegado; siguiente canción con confirmación.

## Interfaz
- Solo una etapa principal visible a la vez.
- Encabezado de partida persistente.
- Los formularios de varios participantes pueden desplazarse internamente si no caben en pantalla.
- Los resultados parciales muestran los datos de la canción de forma compacta.
- El histórico de rondas está plegado por defecto.


## Ajuste de decisión v1.9.1
- Modo grupal: revelar antes de introducir respuestas.
- Modo por turnos: revelar después de validar la respuesta.
- Después de la clasificación: avanzar directamente a la siguiente canción, sin confirmación.
