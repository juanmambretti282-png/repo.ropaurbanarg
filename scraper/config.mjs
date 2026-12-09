// Ajustes del robot. Si las corridas tardan mucho, bajá los máximos.
export const CONFIG = {
  // Cuántas marcas se leen al mismo tiempo (cada marca es un sitio distinto).
  marcasEnParalelo: 8,
  // Tiempo máximo para una marca entera, en segundos. Si se pasa, se conserva lo de la corrida anterior.
  segundosPorMarca: 240,
  // Tiempo máximo de toda la corrida, en minutos. Las marcas que no entran conservan sus datos anteriores.
  minutosPorCorrida: 25,
  // Pausa mínima entre dos pedidos al mismo sitio, en milisegundos (para no cargar las tiendas).
  pausaEntrePedidosMs: 800,
  // Tiempo de espera de cada pedido, en milisegundos.
  timeoutPedidoMs: 25000,
  // Máximo de productos que se guardan por marca (se priorizan los más nuevos).
  maxProductosPorMarca: 600,
  // Páginas de listado de Tiendanube que se recorren como máximo por marca.
  maxPaginasListado: 40,
  // Para tiendas sin catálogo legible: cuántas páginas de producto se abren por corrida y por marca.
  // Las URLs nuevas van primero, así un drop se detecta en la corrida siguiente.
  maxPaginasProductoPorCorrida: 60,
  // Productos que aparecen de golpe en una sola corrida: si son más que este mínimo y que esta parte de lo
  // que ya se conocía, se toman como catálogo que antes no se leía (no como drop).
  minimoPuestaAlDia: 30,
  parteSospechosa: 0.5,
  // Si una marca falla, se siguen mostrando sus productos anteriores durante estos días.
  diasDeGracia: 4,
  // Un producto se considera "nuevo" durante estos días desde que apareció.
  diasProductoNuevo: 7,
  // Las entradas del historial que no se ven hace más de estos días se borran.
  diasHistorial: 120,
};
