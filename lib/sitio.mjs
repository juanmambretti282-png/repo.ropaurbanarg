// Nombre y textos generales del sitio. Cambiá el nombre acá y se actualiza en toda la página.
export const SITIO = {
  nombre: 'Vidriera',
  bajada: 'Ropa de marcas argentinas en un solo buscador',
  descripcion: (marcas) =>
    `Buscá una prenda y compará precios, rebajas y drops de ${marcas} marcas argentinas de streetwear y ropa clásica, con datos de la tienda oficial de cada una.`,
  // Horarios de actualización (hora argentina). Tienen que coincidir con .github/workflows/actualizar-datos.yml
  horarios: '9:15, 14:15, 20:15 y 1:15',
  vecesPorDia: 4,
  // Mail para que las marcas pidan correcciones o que no se muestren sus productos.
  contacto: 'juan.mambretti282@gmail.com',
};

// Búsquedas de ejemplo (prenda + corte) que se muestran en la portada y cuando una búsqueda no encuentra nada.
export const BUSQUEDAS_FRECUENTES = [
  ['jean baggy', '/buscar?cat=jean&corte=baggy'],
  ['remera boxy', '/buscar?cat=remera&corte=boxy'],
  ['remera oversize', '/buscar?cat=remera&corte=oversize'],
  ['pantalón wide leg', '/buscar?cat=pantalon&corte=wideleg'],
  ['buzo canguro', '/buscar?q=buzo+canguro'],
  ['camisa de lino', '/buscar?cat=camisa&tela=lino'],
  ['cargo', '/buscar?cat=pantalon&corte=cargo'],
  ['campera puffer', '/buscar?q=campera+puffer'],
];
