// Round 10, the sketch lane: the HUD page's viewer.
import { STATES } from '../hud';
import { mountViewer } from '../viewer';

const order = ['quiet', 'pass', 'duel', 'lantern', 'setpiece', 'combo', 'bank', 'near'];
mountViewer(document.getElementById('viewer')!, [
  {
    name: 'A first ride (run 1)',
    items: order.slice(0, 5).map((id) => ({ id, label: STATES[id].label, says: STATES[id].says, url: `../screen.html?page=hud&s=${id}` })),
  },
  {
    name: 'Fifty runs in (run 50)',
    items: order.slice(5).map((id) => ({ id, label: STATES[id].label, says: STATES[id].says, url: `../screen.html?page=hud&s=${id}` })),
  },
]);
