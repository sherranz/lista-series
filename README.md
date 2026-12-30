# lista-series

Lista de series disponibles en España, en `lista.json`. Se revisa todos los días.

La disponibilidad puede tener errores o quedarse desfasada: compruébala en cada plataforma.

## Formato
`actualizada` (AAAA-MM-DD) y `series`, cada una con:

- `nueva` (opcional): AAAA-MM-DD del estreno de la última temporada nueva. Hace que la serie vuelva a salir a quien ya la votó; ponerla solo cuando la temporada ya esté disponible.
- `tipo` (opcional): `pelicula` o `documental`; sin él es una serie.
- `img` (opcional): URL https del cartel (TMDB, TVmaze o Wikipedia).
- `urls` (opcional): ficha directa por plataforma, p. ej. `{"Netflix": "https://www.netflix.com/title/…"}`. Solo URLs que hayan salido en una búsqueda; dominios `www.netflix.com`, `www.primevideo.com` o `www.movistarplus.es`.
- `proxima` (opcional): AAAA-MM-DD de una temporada anunciada. Los títulos sin estrenar se ponen con su `fecha` futura.
- `id`: no cambiar nunca (los votos se guardan con él).
- `title`, `plats` (`Netflix`, `Prime Video`, `Movistar Plus+`), `g` (géneros), `pais`, `fecha` (estreno original; `AAAA-01-01` si solo se sabe el año), `sin` (sinopsis breve; las de ids `tmdb-…` vienen de TMDB).

## Web
`index.html`, `app.js`, `style.css` y `fonts/` son la app. La actualización diaria solo toca `lista.json`.

El 2026-12-30 se hizo una carga única desde TMDB (disponibilidad: JustWatch). El fichero es grande: trátalo con scripts, sin leerlo entero.
