// Reconoce la plataforma de e-commerce mirando el HTML de la portada.
export function detectarPlataforma(html, headers) {
  const h = String(html || '').slice(0, 600000).toLowerCase();
  const hdr = (n) => (headers?.get ? headers.get(n) : null);
  if (hdr('x-shopid') || hdr('x-shopify-stage') || h.includes('cdn.shopify.com') || h.includes('shopify.theme') || h.includes('myshopify.com')) return 'shopify';
  if (h.includes('mitiendanube.com') || h.includes('tiendanube') || h.includes('nuvemshop') || h.includes('ls.store =') || h.includes('ls.store=')) return 'tiendanube';
  if (hdr('x-vtex-cache-status') || h.includes('vteximg.com.br') || h.includes('vtexassets.com') || h.includes('vtex.render-runtime') || h.includes('vtex-')) return 'vtex';
  if (h.includes('woocommerce') || h.includes('wc-block') || h.includes('wc-cart')) return 'woocommerce';
  if (h.includes('empretienda')) return 'empretienda';
  if (h.includes('data-mage-init') || h.includes('mage/cookies') || h.includes('magento_') || h.includes('"magento') || h.includes('/static/version')) return 'magento';
  if (h.includes('wixstatic.com') || h.includes('wix-')) return 'wix';
  if (h.includes('/wp-content/')) return 'wordpress';
  if (h.includes('prestashop')) return 'prestashop';
  return 'otra';
}

/** true si la "portada" es en realidad una página de verificación anti-robots (Cloudflare, Akamai, etc.). */
export function esPaginaDeBloqueo(html) {
  const h = String(html || '').slice(0, 20000).toLowerCase();
  return (
    /<title>\s*(just a moment|attention required|access denied|pardon our interruption|verificando|un momento)/.test(h) ||
    h.includes('cf-browser-verification') ||
    h.includes('cf_chl_opt') ||
    h.includes('_incapsula_resource') ||
    h.includes('px-captcha')
  );
}
