/** The decoded link if it is a SAHPRA patient leaflet address, otherwise null. */
export function leafletAddress(encoded) {
  try {
    const url = new URL(decodeURIComponent(encoded));
    const ok = url.protocol === 'https:' && (url.hostname === 'pi-pil-repository.sahpra.org.za'
      || (url.hostname === 'medsinfoportal.sahpra.org.za' && url.pathname.startsWith('/pil/'))
      || (url.hostname === 'www.sahpra.org.za' && url.pathname.startsWith('/wp-content/uploads/')));
    return ok ? url.href : null;
  } catch {
    return null;
  }
}
