import { createGameRegistry } from '@/game-engine/registry';
import { codigoBiblicoModule } from './codigo-biblico';
import { milRazonesModule } from './mil-razones';
import { triviaBiblicaModule } from './trivia';
import { verdaderoFalsoModule } from './verdadero-falso';

export const gameRegistry = createGameRegistry([
  milRazonesModule,
  triviaBiblicaModule,
  codigoBiblicoModule,
  verdaderoFalsoModule,
]);
