import type { Direction } from '../types';
import { bank } from './bank';
import { build } from './build';
import { drive } from './drive';
import { D } from './kit';
import { tin, tinLight } from './tin';
import { zoom } from './zoom';

export const diorama: Direction = {
  id: 'diorama',
  letter: 'C',
  name: 'Diorama',
  skin: 'diorama',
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
  paint: { '1.3': zoom, '4.5': tin, '5.3': build, drive, bank },
};

/** Not a third style: Diorama's 4.5 again, borrowing real light for the plasma. */
export const dioramaLight: Direction = {
  ...diorama,
  id: 'diorama-light',
  letter: 'C+',
  name: 'Diorama + light',
  idea: 'The same models, but the plasma is real light: the room goes dark and the model is lit by it.',
  paint: { '4.5': tinLight },
};
