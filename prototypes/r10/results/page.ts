// Round 10, the sketch lane: the results page's viewer.
import { RUNS } from '../results';
import { mountViewer } from '../viewer';

mountViewer(document.getElementById('viewer')!, [
  {
    name: 'The first view',
    items: ['first', 'fifth', 'fiftieth'].map((id) => ({ id, label: RUNS[id].label, says: RUNS[id].says, url: `../screen.html?page=results&s=${id}` })),
  },
  {
    name: 'Details',
    items: [
      { id: 'first-d', label: 'A first finish: Details', says: 'The race, and what it paid as a sum and one line.', url: '../screen.html?page=results&s=first&details' },
      { id: 'fiftieth-d', label: 'Run 50: Details', says: 'The race, what it paid, and keeping the run.', url: '../screen.html?page=results&s=fiftieth&details' },
    ],
  },
]);
