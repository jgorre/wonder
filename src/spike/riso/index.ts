import type { Direction } from '../types';
import { R } from './kit';
import { build } from './build';
import { tin } from './tin';
import { zoom } from './zoom';

export const riso: Direction = {
  id: 'riso',
  letter: 'B',
  name: 'Riso',
  idea: 'Every frame is a printed page: three spot inks on paper, shaded with halftone.',
  palette: [
    { name: 'paper', hex: R.paper },
    { name: 'blue ink', hex: R.blue },
    { name: 'red ink', hex: R.red },
    { name: 'yellow ink', hex: R.yellow },
    { name: 'blue over red', hex: '#3A1B52' },
    { name: 'red over yellow', hex: '#FF5310' },
  ],
  type: { words: 'Fraunces', labels: 'Fraunces italic' },
  paint: { '1.3': zoom, '4.5': tin, '5.3': build },
};
