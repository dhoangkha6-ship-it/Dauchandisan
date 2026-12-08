import type { CharacterConfigModel } from '../../../../features/character';
import { ReusableIsometricStationScene } from '../../../shared/engine/ReusableIsometricStationScene';
import { HUE05_STATION_SPEC } from '../station.data';

export function Hue05StationScene({ playerConfig }: { playerConfig: CharacterConfigModel }) {
  return <ReusableIsometricStationScene spec={HUE05_STATION_SPEC} playerConfig={playerConfig} />;
}