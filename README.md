# lista-series

Lista de series disponibles en España, en `lista.json`. Se revisa todos los días.

La disponibilidad puede tener errores o quedarse desfasada: compruébala en cada plataforma.

## Formato
`actualizada` (AAAA-MM-DD) y `series`, cada una con:

- `nueva` (opcional): AAAA-MM-DD del estreno de la última temporada nueva. Hace que la serie vuelva a salir a quien ya la votó; ponerla solo cuando la temporada ya esté disponible.
- `tipo` (opcional): `pelicula` o `documental`; sin él es una serie.
- `img` (opcional): URL https del cartel (TVmaze, campo `image.medium`).
- `id`: no cambiar nunca (los votos se guardan con él).
- `title`, `plats` (`Netflix`, `Prime Video`, `Movistar Plus+`), `g` (géneros), `pais`, `fecha` (estreno original; `AAAA-01-01` si solo se sabe el año), `sin` (sinopsis breve propia).

## Web
`index.html`, `app.js`, `style.css` y `fonts/` son la app. La actualización diaria solo toca `lista.json`.
