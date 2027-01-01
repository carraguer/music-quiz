# MUSIC QUIZ v1.8.0 — Correcciones de catálogo y pistas

## Catálogo local
- Se incorpora `catalog-seed.json` con 2.794 canciones candidatas únicas procedentes del catálogo CSV ampliado.
- El archivo se importa en IndexedDB y se conserva para posteriores partidas sin conexión.
- El contador de la pantalla inicial se calcula sobre el catálogo local completo y los filtros seleccionados, no sobre el antiguo catálogo de demostración de 83 canciones.
- La opción predeterminada de relevancia es «Cualquiera», por lo que no se aplica por defecto el filtro «Grandes éxitos».
- Los registros mantienen estado pendiente y fuente. No se afirma que sus años estén verificados.
- Los filtros de década se pueden aplicar con los años disponibles. Género, procedencia e idioma solo se aplican cuando el registro dispone de esos metadatos; los registros sin metadatos no se clasifican artificialmente.

## Pantalla de juego sin Spotify
- El panel principal muestra el título y el artista de la canción desde el comienzo, como pistas.
- El participante actual aparece en una línea separada.
- La respuesta completa y el año siguen apareciendo al revelar.
- En Spotify se conserva el comportamiento de ocultar título y artista hasta revelar.

## Caché
- Nueva caché `music-quiz-v1.8.0`.
- `catalog-seed.json` se incluye en los recursos del Service Worker.
- Versiones de app y CSS actualizadas.

## Validación
- Validación sintáctica de JavaScript y estructura ZIP.
- No se ha realizado una prueba real de navegador/Spotify en un dispositivo móvil.
