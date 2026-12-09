// Reconoce la plataforma de e-commerce mirando el HTML de la portada.
export function detectarPlataforma(html, headers) {
  const h = String(html || '').slice(0, 600000).toLowerCase();
  const hdr = (n) => (headers?.get ? headers.get(n) : null);
  if (hdr('x-shopid') || hdr('x-shopify-stage') || h.includes('cdn.shopify.com') || h.includes('shopify.theme') || h.includes('myshopify.com')) return 'shopify';
  if (h.includes('mitiendanube.com') || h.includes('tiendanube') || h.includes('nuvemshop') || h.includes('ls.store =') || h.includes('ls.store=')) return 'tiendanube';
  if (hdr('x-vtex-cache-status') || h.includes('vteximg.com.br') || h.includes('vtexassets.com') || h.includes('vtex.render-runtime') || h.includes('vtex-')) return 'vtex';
  if (h.includes('woocommerce') || h.includes('wc-block') || h.includes('wc-cart')) return 'woocommerce';
  if (h.includes('empretienda')) return 'empretienda';
  if (h.includes('wixstatic.com') || h.includes('wix-')) return 'wix';
  if (h.includes('/wp-content/')) return 'wordpress';
  if (h.includes('magento') || h.includes('mage/')) return 'magento';
  if (h.includes('prestashop')) return 'prestashop';
  return 'otra';
}
