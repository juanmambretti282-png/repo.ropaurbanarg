# Vidriera · sistema de diseño (v2)

Dirección: **la vitrina de una tienda de ropa, no un tablero**. Fondo blanco, texto negro y grises;
el color lo ponen las fotos de los productos. La interfaz se corre del medio: sin cajas, sin sombras,
sin mayúsculas forzadas. La jerarquía sale del tamaño y del peso de la letra y del espacio en blanco.

El único gesto fuerte es el **buscador de la portada**: un campo ancho donde lo que escribís aparece en
letra grande, porque buscar una prenda en todas las marcas es para lo que existe el sitio. Todo lo
demás queda en voz baja. El rojo aparece sólo en precios rebajados.

Esta dirección no se armó a partir de sitios de referencia (no hay una biblioteca de diseño
conectada). Sale del rubro (las tiendas de ropa muestran el producto sobre blanco y dejan que la foto
mande), del público (gente que compra desde el celular) y de la tarea (comparar rápido).

## Color

Todos los colores son variables CSS en `app/globals.css`. Ninguna página usa valores sueltos.

| Token | Claro | Oscuro | Uso |
|---|---|---|---|
| `--fondo` | `#FFFFFF` | `#141414` | Fondo de la página |
| `--superficie` | `#FFFFFF` | `#1C1C1C` | Campos, chips, sellos sobre fotos |
| `--banda` | `#F5F5F4` | `#1C1C1C` | Bloque de Drops, código |
| `--foto` | `#F2F2F0` | `#F2F2F0` | Fondo de todas las fotos de producto, también en modo oscuro |
| `--tinta` | `#000000` | `#F2F2F2` | Texto, botón primario, foco, chip elegido |
| `--gris` | `#666666` | `#A3A3A3` | Texto secundario: marca en la tarjeta, bajadas, metadatos |
| `--linea` | `#E6E6E6` | `#2C2C2C` | Separadores entre filas de una lista |
| `--borde` | `#8A8A8A` | `#6B6B6B` | Borde de campos y botones secundarios (3:1 o más) |
| `--borde-suave` | `#D9D9D9` | `#3A3A3A` | Borde de chips |
| `--rebaja` | `#C01818` | `#FF7A6E` | Sólo rebajas: precio rebajado, % de descuento |
| `--ok` | `#1A7F45` | `#5BC98C` | Tienda leída bien |
| `--aviso` | `#8A5A00` | `#E8B04A` | Tienda con datos de la lectura anterior |
| `--error` | `#B42318` | `#FF8A7A` | Tienda que no se pudo leer |

Contraste verificado (WCAG): en claro, texto 21:1, `--gris` 5,7:1 sobre blanco y 5,3:1 sobre
`--banda`, `--rebaja` 6,2:1. En oscuro, texto 16,5:1, `--gris` 7,3:1, `--rebaja` 7,3:1. Los colores
de estado superan 4,5:1 en ambos modos. El modo oscuro sigue la preferencia del sistema.

## Tipografía

Una sola familia: **Host Grotesk** (variable, 300 a 800). Es una grotesca de rasgos limpios con algo
de carácter en la `a` y en las comas; se lee bien a 13 px en las tarjetas y aguanta tamaños grandes
en los títulos. Pesos en uso: 400 para texto, 500 para títulos y énfasis, 600 sólo en el logo.
Los números usan cifras tabulares (`font-variant-numeric: tabular-nums`) para que los precios se
alineen; no hay tipografía monoespaciada salvo en bloques de código.

| Token | Tamaño / interlineado | Uso |
|---|---|---|
| `--t-xs` | 13px / 1.4 | Marca en la tarjeta, metadatos, contadores |
| `--t-s` | 14px / 1.45 | Nombre y precio en tarjetas, chips, tablas |
| `--t-m` | 16px / 1.55 | Texto de párrafo |
| `--t-l` | 18px / 1.5 | Bajadas, h3 |
| `--t-xl` | 22px / 1.25 | Títulos de bloque |
| `--t-2xl` | clamp(26px, 3vw, 34px) / 1.1 | Títulos de sección (h2) |
| `--t-3xl` | clamp(40px, 6.4vw, 80px) / 1 | Título principal (h1) |

Títulos con interletrado negativo (−0,035 em en h1, −0,02 em en h2). Párrafos de 64 caracteres como
máximo. Todo en minúsculas de oración: no hay etiquetas en mayúsculas.

## Espaciado

Escala de 4 px: `--e-1` 4, `--e-2` 8, `--e-3` 12, `--e-4` 16, `--e-5` 24, `--e-6` 32, `--e-7` 48,
`--e-8` 64, `--e-9` 96, `--e-10` 128.
Secciones separadas por 72 px en celular y 120 px en escritorio (`--seccion`). Contenido a 1320 px
de ancho máximo, con márgenes laterales de 16 px (celular), 24 px (tablet) y 40 px (escritorio).

## Forma y profundidad

- Fotos: esquinas rectas, como en cualquier tienda.
- Campos y botones: radio 6 px (`--r-control`). El buscador de la portada, 10 px.
- Chips de filtro y selector de vista: radio completo, para que se distingan de los botones.
- Sellos sobre las fotos ("Nuevo", "Sin stock"): radio 3 px.
- Sin sombras. Los separadores de 1 px (`--linea`) aparecen sólo entre filas de una lista (drops,
  ranking, tablas, marcas); entre secciones separa el espacio en blanco.

## Componentes

- **Botón primario**: fondo `--tinta`, texto `--fondo`, 44 px de alto, peso 500. Hover: fondo un
  poco más claro. Deshabilitado: 40 % de opacidad.
- **Botón secundario**: borde 1 px `--borde`, fondo transparente. Hover: borde `--tinta`.
- **Link**: subrayado fino con `text-underline-offset: 4px`; al pasar, el subrayado se engrosa.
- **Foco**: contorno de 2 px `--tinta` separado 2 px, en todo lo que se puede enfocar.
- **Buscador**: campo con el botón negro adentro. En la portada mide 72 px de alto y el texto va
  a 24-26 px: es el elemento protagonista. Con el foco, el borde pasa a 2 px `--tinta` (sin contorno
  separado, para que no quede una doble línea).
- **Sin resultados**: dice qué no se encontró, ofrece ver toda la prenda que se entendió de la
  búsqueda, sacar filtros o elegir marcas, y muestra búsquedas que sí dan resultados.
- **Chip**: borde 1 px `--borde-suave`, 36 a 40 px de alto. Muestra la cantidad en gris; el elegido
  se pinta `--tinta` con una × para quitarlo.
- **Tarjeta de producto**: sin caja. Foto 4:5 sobre `--foto`; debajo, marca en gris, nombre en 2
  líneas y precio. Si está rebajado: precio en `--rebaja`, el % en rojo y el anterior tachado en gris.
  Los sellos "Nuevo", "Outlet", "Preventa" y "Sin stock" van arriba a la izquierda de la foto.
- **Nombres de producto**: se muestran parejos aunque cada tienda los escriba distinto: los que vienen
  todo en mayúsculas pasan a "Remera Oversize Bross", "OUTLET ·" pasa a ser un sello y se sacan los
  corchetes. El buscador sigue usando el nombre original. En la portada, drops y ranking se muestra una
  sola variante por nombre.
- **Vitrina de portada**: 6 productos recién llegados de marcas distintas, en una fila (4 en el
  celular), con marca, nombre (una línea) y precio debajo de cada foto.
- **Ícono de la marca**: el que publica la propia web de la marca (lo guarda el robot), a 18-22 px junto
  al nombre en drops, ranking y resultados, y a 44 px en la página de la marca. Si no hay, no se muestra
  nada en su lugar.
- **Drops**: bloque a todo el ancho sobre `--banda`, en dos columnas: "Se viene" (lista con fecha,
  hora y cuenta regresiva) y "Acaba de salir" (filas de productos por marca).
- **Ranking de descuentos**: filas con el puesto, el nombre de la marca, las cifras y 4 fotos de
  sus rebajas más grandes. El número de puesto es información (es un orden), por eso se muestra.
- **Navegación**: logo a la izquierda, 4 links en gris (el actual en negro y subrayado) y el selector
  de marcas a la derecha. En el celular los links pasan a una fila debajo.
- **Pie**: texto chico en gris: de dónde salen los datos y cuándo se actualizaron.

## Imágenes e íconos

- Las únicas fotos son las de los productos, tomadas de la tienda de cada marca y enlazadas a
  ella. Van todas sobre el mismo fondo claro (`--foto`) con el blanco de la foto fundido
  (`mix-blend-mode: multiply`), así fotos de tiendas distintas se ven como un solo catálogo. Mientras
  cargan se ve el fondo liso; si una foto no carga, aparece la inicial de la marca.
- Las fotos se piden en el ancho justo (320, 480 o 640 px con `srcset`) cuando la tienda lo permite
  (Shopify, Tiendanube, VTEX y WordPress con Jetpack).
- Íconos SVG propios, trazo de 1,5 px, en `currentColor`. Sólo para buscar, salir a otra tienda y
  elegir marcas. Nada de emojis ni flechas decorativas.
- Movimiento: el foco, el hover y dos transiciones entre vistas que siguen una acción: el logo y el nombre de una marca viajan a la cabecera de su página, y en Buscar las tarjetas se reacomodan al cambiar un filtro (320 ms, `--vt-curva`). Todo lo demás cambia en el acto. Se respeta `prefers-reduced-motion`; los detalles están en "Transiciones entre páginas" de `globals.css`.
