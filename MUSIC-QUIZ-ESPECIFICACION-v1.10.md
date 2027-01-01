# MUSIC QUIZ v1.10.0 – fragmentos de reproducción

- Añade selección de fragmento: destacado, aleatorio o desde el principio.
- Duración configurable: 15, 30 o 45 segundos.
- La posición se envía al reproductor Spotify mediante `position_ms`.
- Spotify no ofrece un detector automático de estribillos/fragmentos más reconocibles. En modo destacado se usa `highlightStartMs` si el registro lo contiene; si no, se aplica una posición aleatoria como alternativa explícita.
- Las canciones importadas desde playlist y búsqueda incluyen `duration_ms` para calcular una posición reproducible.
