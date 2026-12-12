import type { Direction } from '../types';
import { build } from './build';
import { D } from './kit';
import { tin } from './tin';
import { zoom } from './zoom';

export const diorama: Direction = {
  id: 'diorama',
  letter: 'C',
  name: 'Diorama',
  idea: 'Everything is a small soft model on a tabletop, seen from one fixed angle.',
  palette: [
    { name: 'backdrop', hex: D.bgA },
    { name: 'cream', hex: D.cream },
    { name: 'coral', hex: D.coral },
    { name: 'mint', hex: D.mint },
    { name: 'butter', hex: D.butter },
    { name: 'indigo', hex: D.indigo },
  ],
  type: { words: 'Nunito', labels: 'Nunito ExtraBold' },
  paint: { '1.3': zoom, '4.5': tin, '5.3': build },
};
