import type { Direction } from '../types';
import { L } from './kit';
import { build } from './build';
import { tin } from './tin';
import { zoom } from './zoom';

export const lumen: Direction = {
  id: 'lumen',
  letter: 'A',
  name: 'Lumen',
  idea: 'The world is dark and everything that matters is a light source.',
  palette: [
    { name: 'night', hex: L.bg0 },
    { name: 'indigo', hex: L.body },
    { name: 'structure', hex: L.hi },
    { name: 'violet light', hex: L.violet },
    { name: 'cyan light', hex: L.cyan },
    { name: 'amber light', hex: L.amber },
    { name: 'laser rose', hex: L.rose },
    { name: 'white-hot', hex: L.hot },
  ],
  type: { words: 'Sora', labels: 'JetBrains Mono, spaced caps' },
  paint: { '1.3': zoom, '4.5': tin, '5.3': build },
};
