# lista-series

Lista de series disponibles en España, en `lista.json`. Se revisa una vez por semana.

La disponibilidad puede tener errores o quedarse desfasada: compruébala en cada plataforma.

## Formato
`actualizada` (AAAA-MM-DD) y `series`, cada una con:

- `id`: no cambiar nunca (los votos se guardan con él).
- `title`, `plats` (`Netflix`, `Prime Video`, `Movistar Plus+`), `g` (géneros), `pais`, `fecha` (estreno original; `AAAA-01-01` si solo se sabe el año), `sin` (sinopsis breve propia).

## Web
`index.html`, `app.js`, `style.css` y `fonts/` son la app. La actualización semanal solo toca `lista.json`.
