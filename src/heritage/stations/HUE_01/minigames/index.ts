import type { MinigameModule } from '../../../shared/types/heritageGameplay.types';
import type { Hue01MissionId } from '../station.config';
import { createH01M01ExcavationMinigame } from './H01_M01/ExcavationMinigame';
import { createH01M02ClassificationMinigame } from './H01_M02/ClassificationMinigame';
import { createH01M03RestorationMinigame } from './H01_M03/RestorationMinigame';
import { createH01M04TimelineMinigame } from './H01_M04/TimelineMinigame';
import { createH01M05ChamArchitectureMinigame } from './H01_M05/ChamArchitectureMinigame';

/**
 * Lazy per-mission factory for Station 01's 5 independent Canvas minigames (§14 & §32).
 * Each game is instantiated on demand and completely disposed on close via `destroy()`.
 */
export function createHue01Minigame(missionId: Hue01MissionId): MinigameModule {
  switch (missionId) {
    case 'H01_M01':
      return createH01M01ExcavationMinigame();
    case 'H01_M02':
      return createH01M02ClassificationMinigame();
    case 'H01_M03':
      return createH01M03RestorationMinigame();
    case 'H01_M04':
      return createH01M04TimelineMinigame();
    case 'H01_M05':
      return createH01M05ChamArchitectureMinigame();
  }
}
