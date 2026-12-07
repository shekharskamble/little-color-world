import type { Lang } from '../language';

import { de } from './de';
import { en, type Strings } from './en';
import { enGB } from './enGB';
import { es } from './es';
import { fr } from './fr';
import { ja } from './ja';
import { ko } from './ko';
import { ptBR } from './ptBR';
import { zhHant } from './zhHant';

export type { Strings };

export const STRINGS: Record<Lang, Strings> = { en, 'en-GB': enGB, es, de, fr, 'pt-BR': ptBR, ja, ko, 'zh-Hant': zhHant };
