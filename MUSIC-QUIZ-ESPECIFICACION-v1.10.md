# MUSIC QUIZ v1.10.0 – fragmentos de reproducción

- Añade selección de fragmento: destacado, aleatorio o desde el principio.
- Duración configurable: 15, 30 o 45 segundos.
- La posición se envía al reproductor Spotify mediante `position_ms`.
- Spotify no ofrece un detector automático de estribillos/fragmentos más reconocibles. En modo destacado se usa `highlightStartMs` si el registro lo contiene; si no, se aplica una posición aleatoria como alternativa explícita.
- Las canciones importadas desde playlist y búsqueda incluyen `duration_ms` para calcular una posición reproducible.


## Ajustes v1.10.1
- En Spotify se ocultan artista y título durante la reproducción.
- En el panel de solución: artista en negrita, título en peso normal y año en verde y negrita, todos con tamaño uniforme.
- La carátula se muestra debajo de los datos y ocupa la anchura disponible del panel.
