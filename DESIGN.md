# Vidriera · sistema de diseño

Dirección: **pizarra de precios de un local de barrio, en versión digital**. Fondo papel, tinta
negra, números en monoespaciada y un solo color de acento para lo que importa al comparar:
la rebaja. Las fotos de las marcas son el color de la página; la interfaz no compite con ellas.
Esquinas rectas y filetes de 1 px en lugar de sombras, como una vidriera con etiquetas.

Esta dirección no se armó a partir de sitios de referencia (no había una biblioteca de diseño
conectada). Sale del público (gente que compra streetwear y ropa clásica argentina, mayormente
desde el celular) y de la tarea (comparar precios rápido).

## Color

Todos los colores son variables CSS en `app/globals.css`. Ninguna página usa valores sueltos.

| Token | Claro | Oscuro | Uso |
|---|---|---|---|
| `--papel` | `#F3F1EC` | `#121211` | Fondo de la página |
| `--superficie` | `#FFFFFF` | `#1B1B19` | Tarjetas, campos, tablas |
| `--hueco` | `#E7E3DA` | `#262522` | Fondo de fotos mientras cargan, chips |
| `--tinta` | `#141414` | `#EEECE6` | Texto, botones primarios, bordes fuertes |
| `--tinta-suave` | `#5E5B55` | `#A8A49C` | Texto secundario, metadatos |
| `--linea` | `#D9D5CC` | `#33322E` | Filetes y bordes |
| `--acento` | `#C8331A` | `#FF6B4A` | Sólo rebajas: % de descuento, precio rebajado, ranking de ofertas |
| `--sobre-acento` | `#FFFFFF` | `#121211` | Texto sobre el acento |
| `--ok` | `#1E7B47` | `#5BC98C` | Tienda leída bien |
| `--aviso` | `#9A5B00` | `#E8B04A` | Tienda con datos de la corrida anterior |
| `--error` | `#B42318` | `#FF8A7A` | Tienda que no se pudo leer |

Contraste verificado (WCAG): en claro, texto 16,3:1 sobre papel, `--tinta-suave` 6:1, `--acento` 4,7:1
sobre papel y 5,3:1 sobre blanco (también con texto blanco encima). En oscuro, texto 15,9:1,
`--tinta-suave` 7,5:1 y `--acento` 6,7:1. Los colores de estado superan 5:1 en ambos. El modo oscuro sigue la
preferencia del sistema (`prefers-color-scheme`).

## Tipografía

- **Archivo Variable** (texto y títulos). Los títulos usan el ancho expandido (`font-stretch: 125%`)
  y peso 800; el texto, ancho normal y peso 400. Una sola familia con dos voces.
- **IBM Plex Mono** 500 para precios, porcentajes, contadores y horas: los números se alinean
  y se leen como etiqueta de precio.

| Token | Tamaño / interlineado | Uso |
|---|---|---|
| `--t-xs` | 13px / 1.4 | Metadatos, etiquetas |
| `--t-s` | 15px / 1.45 | Texto de tarjetas, tablas |
| `--t-m` | 17px / 1.55 | Texto de párrafo |
| `--t-l` | 20px / 1.45 | Bajadas |
| `--t-xl` | 26px / 1.15 | Títulos de bloque (h3) |
| `--t-2xl` | clamp(30px, 4vw, 40px) / 1.05 | Títulos de sección (h2) |
| `--t-3xl` | clamp(40px, 7.5vw, 84px) / 0.95 | Título principal (h1) |

Párrafos con un ancho máximo de 64 caracteres.

## Espaciado

Escala de 4 px: `--e-1` 4 · `--e-2` 8 · `--e-3` 12 · `--e-4` 16 · `--e-5` 24 · `--e-6` 32 ·
`--e-7` 48 · `--e-8` 64 · `--e-9` 96.
Secciones separadas por `--e-9` en escritorio y `--e-8` en celular. Contenido a 1280 px de ancho
máximo, con márgenes laterales de 16 px (celular) a 32 px (escritorio).

## Forma y profundidad

- Radio 0 en tarjetas, fotos, tablas, botones y campos. Radio completo (`999px`) sólo en chips.
- Sin sombras. La profundidad se marca con filetes de 1 px (`--linea`) o 2 px (`--tinta`) en lo
  destacado.

## Componentes

- **Botón primario**: fondo `--tinta`, texto `--papel`, 48 px de alto. Hover: subrayado del texto.
  Foco: contorno de 3 px `--acento` separado 2 px. Deshabilitado: 40 % de opacidad.
- **Botón secundario**: borde 2 px `--tinta`, fondo transparente.
- **Botón discreto / link**: texto subrayado con `text-underline-offset: 3px`.
- **Campo**: fondo `--superficie`, borde 2 px `--tinta`, 48 px (56 px el buscador principal).
- **Chip**: borde 1 px `--linea`, radio completo, 36 px de alto (44 px de área táctil).
- **Tarjeta de producto**: foto 4:5 sobre `--hueco`, marca en versalitas `--t-xs`, nombre en 2
  líneas, precio en mono. La rebaja va en un sello `--acento` arriba a la izquierda de la foto.
- **Fila de ranking**: número grande en mono, nombre de la marca, cifras alineadas a la derecha.
- **Mosaico de portada**: 6 fotos de productos recién llegados (una por marca), la primera en doble
  tamaño, con una franja `--tinta` abajo que dice marca y precio. Es lo primero que se ve: ropa.
- **Banda oscura**: sección a todo el ancho que invierte los tokens (papel ↔ tinta) y usa el acento en el
  filete superior y en las horas de los drops. Se usa sólo para Drops, para cortar la monotonía de secciones claras.
- **Chips de filtro (facetas)**: corte, para quién, talle, precio, tela y color. Cada chip muestra la
  cantidad de resultados; el elegido se pinta `--tinta` con una × para quitarlo. En el celular, la fila de
  cortes se desplaza de costado y el resto queda plegado detrás del botón "Filtrar".
- **Navegación**: barra superior con la marca a la izquierda y 4 links; en el celular los links
  pasan a una fila desplazable debajo.
- **Pie**: texto chico, de dónde salen los datos y cuándo se actualizaron.

## Imágenes e íconos

- Las únicas fotos son las de los productos, tomadas de la tienda de cada marca y enlazadas a
  ella. Si una foto no carga, queda el fondo `--hueco` con la inicial de la marca.
- Íconos SVG propios, trazo de 1,75 px, línea recta, en `currentColor`. Nada de emojis.
- Movimiento: ninguno salvo el foco y el hover; se respeta `prefers-reduced-motion`.
