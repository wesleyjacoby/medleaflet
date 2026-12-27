// A waiting screen for the slow leaflet server. The address travels after "#", so it is never sent to our host.
import { leafletAddress } from './leaflet-address.js';

const link = leafletAddress(location.hash.slice(1));
const direct = document.getElementById('direct');
if (link) {
  direct.href = link;
  // Let the spinner paint first. replace() keeps this page out of the back history.
  requestAnimationFrame(() => setTimeout(() => location.replace(link), 50));
} else {
  document.getElementById('message').textContent = 'That is not a leaflet link.';
  document.querySelector('.spinner').remove();
  direct.href = './';
  direct.textContent = 'Back to search';
}
