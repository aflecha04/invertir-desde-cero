# Invertir desde cero · Flecha

Guía interactiva y gratuita para empezar a invertir desde cero: inflación, interés compuesto, comisiones, fondos indexados y un plan de acción en 3 pasos.

Contenido educativo, no asesoramiento financiero.

Web: https://invertir-desde-cero.vercel.app

Creado por Alejandro Flecha.

## Cómo está hecha

Es una web estática: no hay servidor, base de datos ni paso de compilación. Lo que hay en la carpeta es lo que se publica.

| Archivo | Qué es |
|---|---|
| `index.html` + `index.js` | Portada, con la calculadora de interés compuesto. |
| `aprende.html` + `aprende.js` | La guía: seis capítulos, gráficos, calculadoras y cuestionario. |
| `flecha.css` | Marca Flecha, común a todas las páginas: letras, colores, logo y deslizadores. |
| `404.html` | Página de «no encontrada». |
| `fonts/` | Figtree e Instrument Sans, servidas desde la propia web. |
| `vendor/` | Chart.js (gráficos de la guía). El nombre del archivo lleva la versión. |
| `vercel.json` | Cabeceras de seguridad, caché y redirecciones. |
| `robots.txt`, `sitemap.xml` | Para los buscadores. |
| `favicon.*`, `apple-touch-icon.png`, `og-image.jpg` | Icono y vista previa al compartir el enlace. |

Los estilos propios de cada página van en su `<style>`, después de `flecha.css`. En `aprende.html`, el bloque `tw-compiled` son las utilidades de Tailwind ya compiladas (solo las que se usan): si hace falta una clase nueva que no esté ahí, se añade a mano al `<style>` de la página.

## Reglas

- Marca: verde `#2F4F3A`, terracota `#C2593F`, tinta y grises. Nunca azul ni dorado. Sin sombras ni degradados; líneas de 1 px; botón principal negro con esquinas de 4 px.
- Letra Figtree en todo; Instrument Sans solo en el nombre «Invertir desde cero».
- Cifras: miles con espacio fino (36 000 €) y cuatro cifras sin separador (1000 €).
- No se cargan scripts, letras ni estilos de otros dominios (lo impide la cabecera de seguridad de `vercel.json`). Tampoco scripts escritos dentro del HTML: todo el JavaScript va en archivos `.js`.
- `vendor/` y `fonts/` se guardan un año en el navegador: si cambia un archivo de ahí, hay que cambiarle el nombre (por ejemplo, la versión) y actualizar la referencia.

## Probar y publicar

- Probar en local: `python3 -m http.server 8000` en esta carpeta y abrir `http://localhost:8000/index.html`.
- Publicar: cada cambio que llega a la rama `main` se publica solo en Vercel (proyecto `invertir-desde-cero`).
