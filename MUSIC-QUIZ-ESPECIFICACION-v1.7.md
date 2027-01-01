# MUSIC QUIZ — v1.7

## Cambios de interfaz de juego

- El panel de canción/reproductor se presenta siempre primero.
- Modalidad por turnos: el formulario aparece inmediatamente debajo del panel; el participante introduce los datos y pulsa «Revelar respuesta» (en Spotify, el botón se habilita al terminar los 30 segundos). Al revelar aparecen los datos correctos, el desglose de puntos y el botón para continuar.
- Modalidad grupal: primero se muestra el panel de canción y el botón de revelar. Tras revelar, aparece la respuesta completa y debajo el formulario de evaluación de todos los participantes. «Validar puntuaciones» registra los puntos, muestra el desglose individual y habilita «Siguiente canción».
- La pantalla de partida utiliza el alto disponible del viewport, oculta el scroll de la página y ajusta tamaños y espacios para móvil. Los formularios de evaluación pueden desplazarse internamente si hay muchos participantes.
- Se oculta el marcador general durante la ronda para reservar espacio a la jugabilidad.

## Alcance de validación

Se ha comprobado la sintaxis de `app.js` con `node --check` y la integridad del ZIP. No se ha realizado una prueba real en Android/iOS ni con una sesión Spotify conectada. Conviene probar especialmente el modo grupal con varios participantes y pantallas de poca altura.


## Corrección v1.7.2
Se añade tolerancia a elementos opcionales del DOM y se incrementa la versión de caché del Service Worker para forzar la actualización de los recursos instalados.
