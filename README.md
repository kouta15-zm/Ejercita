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

Voz: por ahora la del navegador (Web Speech API, prefiere es-AR). Los audios de Piper y los videos propios van en una fase siguiente; el círculo del centro es el espacio reservado para el video.

## Publicar
Settings → Pages → Deploy from a branch → `main` / root. (En repos privados, GitHub Pages requiere plan Pro.)

Editá ejercicios y sesiones en `data.js`. Al cambiar archivos, subí la versión en `sw.js`.
