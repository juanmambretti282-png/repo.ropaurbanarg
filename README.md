# Vidriera

Página que junta los productos de más de 100 marcas argentinas de ropa y los compara en un solo lugar.
Tiene un buscador por prenda ("buzo canguro negro", "jean baggy", "saco de lino"), avisa cuando una marca
está por lanzar un drop, arma un ranking de las tiendas con los descuentos más llamativos y deja elegir
de qué marcas ver productos.

La página es un proyecto **Next.js** que se publica en **Vercel**. Los datos los junta un robot que corre
en **GitHub Actions** 4 veces por día, sin base de datos ni claves.

---

## Qué hay en esta carpeta

La web está en `app/` (las páginas, dentro de `app/v/[sel]/`; ver "Velocidad" más abajo), `components/` (las piezas que se repiten) y `lib/` (el buscador, los
cálculos de drops y descuentos y el vocabulario de prendas). El robot está en `scraper/`: reconoce sola la
plataforma de cada tienda (Tiendanube, Shopify, VTEX, WooCommerce u otra) y lee su catálogo. Los datos
viven en `data/`: `marcas.json` es la lista de marcas que podés editar, `drops-manuales.json` es para
cargar drops a mano, y `productos.json`, `resumen.json` e `historial.json` los escribe el robot (no hace
falta tocarlos). El robot corre según `.github/workflows/actualizar-datos.yml`. En `tests/` están las
pruebas automáticas y en `DESIGN.md` el sistema de diseño (colores, tipografías, espaciados).

---

## Cómo subirlo (una sola vez)

### Paso 1 · Subir la carpeta a GitHub

Creá un repositorio nuevo en GitHub **sin** README ni .gitignore (o usá el que ya tenés vinculado a
Vercel, vacío). Te recomiendo que sea **público**: así GitHub Actions es gratis sin límite de minutos.
Si lo hacés privado también funciona, pero el plan gratis trae 2.000 minutos por mes: con 4 corridas por
día alcanza si cada una tarda menos de 16 minutos. Después de la primera corrida fijate cuánto tardó en
la pestaña Actions y, si hace falta, sacá un horario del workflow (ver más abajo).

Subilo con git desde una terminal, parado dentro de esta carpeta:

```bash
git init
git add .
git commit -m "Primera versión de Vidriera"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/TU_REPO.git
git push -u origin main
```

Ojo si lo subís arrastrando archivos en la web de GitHub: la carpeta `.github` está oculta y suele
quedar afuera. En ese caso creala a mano con "Add file → Create new file", poniendo como nombre
`.github/workflows/actualizar-datos.yml` y pegando el contenido de ese archivo.

### Paso 2 · Darle permiso al robot para guardar los datos

En el repositorio andá a **Settings → Actions → General**, bajá hasta **Workflow permissions**, elegí
**Read and write permissions** y tocá **Save**. Sin esto el robot lee las tiendas pero no puede guardar
lo que encontró.

### Paso 3 · Correr el robot por primera vez

Andá a la pestaña **Actions**. Si GitHub pregunta, habilitá los workflows. Elegí **Actualizar datos** a
la izquierda y tocá **Run workflow**. Tarda entre 10 y 30 minutos. Cuando termina, entrá a la corrida y
vas a ver una tabla con cada marca: cuántos productos leyó o por qué falló. El robot guarda los datos con
un commit en el repo.

### Paso 4 · Publicar en Vercel

Si el repo ya está vinculado a Vercel, no hay nada más que hacer: cada commit (también los del robot)
publica una versión nueva. Si no, en vercel.com tocá **Add New → Project**, importá el repositorio y
tocá **Deploy**. Vercel reconoce Next.js solo y no hace falta configurar variables de entorno.

Un detalle del plan gratuito de Vercel: sólo publica commits hechos por el dueño de la cuenta. Por eso el
robot firma sus commits con tu usuario de GitHub (con tu correo privado `@users.noreply.github.com`).
Para que funcione, tu cuenta de Vercel tiene que estar conectada a esa misma cuenta de GitHub.

---

## Cómo se mantiene actualizado

El robot corre todos los días a las 9:15, 14:15, 20:15 y 1:15 (hora argentina). GitHub a veces los
demora entre 5 y 30 minutos. Cada vez que termina, hace un commit con los datos nuevos y Vercel publica
la página en un minuto. Si querés cambiar los horarios, editá la línea `cron` del workflow (está en hora
UTC, 3 horas más que Argentina) y el texto `horarios` de `lib/sitio.mjs`.

Los productos nuevos se detectan comparando una lectura con la anterior. En la primera lectura todavía no
hay con qué comparar, así que "Acaba de salir" y "Lo último que entró" se empiezan a llenar desde la
segunda (salvo en las tiendas Shopify y VTEX, que publican la fecha de cada producto).

Para no anunciar drops que no existieron, hay dos excepciones. Si en una sola lectura aparecen de golpe más
de 30 productos y más de la mitad de los que ya se conocían de esa marca, se toman como catálogo que el robot
antes no llegaba a leer (queda anotado en el estado de la tienda). Y en las tiendas que se leen página por
página (el lector genérico), sólo cuenta como nuevo lo que no figuraba en el mapa del sitio de la lectura
anterior. Los dos números se cambian en `scraper/config.mjs` (`minimoPuestaAlDia` y `parteSospechosa`).

El mail de contacto para las marcas que aparece al pie de cada página está en `contacto`, en `lib/sitio.mjs`.

Si una tienda falla una vez, la página sigue mostrando sus productos de la lectura anterior durante 4
días. Todo eso se ve en la página **Marcas**, en la tabla "Estado de cada tienda".

### Velocidad

Las páginas se arman al publicar y Vercel las guarda en su red, así que llegan sin pasar por el servidor.
Cada hora se rehacen para que los plazos ("nuevo esta semana", drops que ya pasaron) no queden atrasados, y
los textos como "hace 3 h" los calcula el navegador. La búsqueda con filtros se arma en el momento, en São
Paulo (`regions` en `vercel.json`), que es la región de Vercel más cercana a la Argentina.

Las marcas que cada persona oculta se guardan en la cookie `vidriera_sel` con un código corto.
`next.config.mjs` lee esa cookie y sirve la versión que corresponde de cada página (`/v/<código>/...` por
dentro; la dirección que se ve no cambia). Quien no ocultó nada recibe `/v/todas`, que es la que se arma al
publicar; las otras combinaciones se arman la primera vez que alguien las pide y después también quedan
guardadas. El código está explicado en `lib/seleccion.mjs`.

---

## Cómo se busca

El buscador entiende la prenda ("jean", "buzo canguro", "riñonera") y se puede afinar con chips: corte
(oversize, boxy, baggy, wide leg, recto, slim, cargo, cropped y más), para quién (hombre, mujer, unisex,
niños), talle con stock, rango de precio, tela y color. Los cortes, telas y colores salen del nombre de
cada producto; los talles y para quién salen de lo que publica cada tienda (variantes y categorías), así
que aparecen a partir de la primera pasada del robot con esta versión. Los productos que no son ropa
(perfumes, cuchillos, mates) se descartan.

---

## Cargar un drop a mano

Muchas marcas anuncian sus drops sólo en Instagram, que no se puede leer automáticamente. Para sumarlos,
abrí `data/drops-manuales.json` en GitHub, tocá el lápiz y agregá uno así:

```json
[
  {
    "marca": "bullbenny",
    "titulo": "Drop de verano",
    "fecha": "2026-12-20T20:00:00-03:00",
    "fuente": "https://www.instagram.com/p/XXXXXXXX/",
    "nota": "Remeras y bermudas. Sale por la web."
  }
]
```

`marca` es el identificador de la marca (está en `data/marcas.json` y en la dirección de su ficha, por
ejemplo `/marcas/bullbenny`). La fecha va con `-03:00` al final, que es la hora argentina. Doce horas
después de la fecha, el aviso desaparece solo. Al guardar, Vercel publica el cambio en un minuto.

---

## Agregar, sacar o corregir marcas

Todo está en `data/marcas.json`. Cada marca tiene `slug` (identificador sin espacios ni acentos),
`nombre`, `segmento` (`urbano` o `clasico`), `url` (la tienda online, o `null` si vende sólo por
Instagram) e `instagram` (opcional). Si el robot se equivoca de plataforma con alguna tienda, podés
forzarla agregando `"plataforma": "tiendanube"` (o `shopify`, `vtex`, `woocommerce`).

Agregá las marcas nuevas al final de la lista: el orden se usa para guardar qué marcas ocultó cada persona.
Si sacás o reordenás una, a quien había ocultado marcas se le puede correr la selección y tendrá que
elegirlas de nuevo en **Marcas**.

A Danthon y Valley les falta el usuario de Instagram: si lo sabés, agregalo en el campo `instagram`.

---

## Cambiar el nombre o los colores

El nombre "Vidriera" y los textos generales están en `lib/sitio.mjs`. Los colores y tipografías están
explicados en `DESIGN.md` y definidos como variables al principio de `app/globals.css`. La imagen que
aparece al compartir el link es `public/og.png`.

---

## Probarlo en tu compu

Necesitás Node.js 20 o más nuevo.

```bash
npm install
npm test                                  # pruebas del robot y del buscador
npm run actualizar                        # lee todas las tiendas (tarda)
node scraper/actualizar.mjs bullbenny vcp # o sólo algunas marcas
npm run dev                               # abre la página en http://localhost:3000
```

Los ajustes del robot (cuántas marcas lee a la vez, pausas entre pedidos, máximo de productos por
marca) están comentados en `scraper/config.mjs`.

---

## Límites que conviene saber

Las marcas que venden sólo por Instagram (Deserve Urban, Danthon, Lumier y Valley) figuran sin
productos. Algunas tiendas no permiten robots en su `robots.txt` o bloquean los pedidos que vienen de
servidores; el robot respeta esas reglas y la marca aparece como "No se pudo leer" o "No permite robots".
Las fotos se muestran desde la tienda de cada marca, así que si una tienda cambia o borra una foto, se ve
la inicial de la marca hasta la próxima lectura.

El robot se identifica como `VidrieraBot`, respeta el `robots.txt` de cada sitio y espacia los pedidos
para no cargar las tiendas. Si alguna marca te pide que no la incluyas, sacala de `data/marcas.json`.
