# De a Poco · Ejercita

Prototipo navegable de la app de ejercicio. PWA sin login: los datos quedan en el teléfono (localStorage) y se exportan como respaldo JSON.

## Qué incluye
- Cuestionario de salud (tipo PAR-Q+) al primer uso.
- **Hoy**: sesión del nivel, regla de 48 h, "nunca fallar dos veces", sesión mini de 10 min y registro de caminatas.
- **Entrenamiento**: colores por fase (naranja prepararse, verde trabajo, azul descanso), anillo de tiempo, números grandes, "Ejercicio X de Y · Serie N de M", "Sigue:", modo repeticiones (la voz marca bajá/subí y cuenta) con botón Listo, modo tiempo, pausa tocando la pantalla, saltar, más fácil, pantalla siempre encendida.
- **Me duele**: molestia leve → versión más fácil; dolor punzante o articular → se deja ese ejercicio por hoy; dolor de pecho, mareo o falta de aire → se termina la sesión y muestra el 131 (SAMU).
- **Cierre**: esfuerzo con caritas, ¿algo dolió?, me gusta / no me gusta, semáforo y progresión (reps → bajar lento → pausas → una pierna/brazo, sin subir peso con la kettlebell de 8 kg).
- **Progreso**: minutos semanales hacia 150, racha semanal, criterios para subir de nivel, prueba mensual, historial y respaldo.
- Offline con service worker y aviso "Lista para usar sin internet".

Voz: audios pregrabados con Piper y la voz "Daniela" (es-AR), entrenada con OpenSLR 61 (CC BY-SA 4.0). Están en `audio/`; para regenerarlos se usa la lista de frases de `data.js`.
Ilustraciones: personaje propio en `img/` (1 o 2 cuadros por ejercicio, se animan con transiciones). Manifiesto en `IMG` dentro de `data.js`.
Menú: reto por días por nivel, racha semanal con 2 comodines al mes, "la vez pasada" y transiciones entre pantallas (View Transitions).

## Publicar
Publicada en la organización Ejerzita (repo ejerzita.github.io).

Editá ejercicios y sesiones en `data.js`. Al cambiar archivos, subí la versión en `sw.js`.
