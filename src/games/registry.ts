import { createGameRegistry } from '@/game-engine/registry';
import { codigoBiblicoModule } from './codigo-biblico';
import { triviaBiblicaModule } from './trivia';
import { verdaderoFalsoModule } from './verdadero-falso';

export const gameRegistry = createGameRegistry([
  triviaBiblicaModule,
  codigoBiblicoModule,
  verdaderoFalsoModule,
]);
