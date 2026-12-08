import type { CharacterConfigModel } from '../../../../features/character';
import { ReusableIsometricStationScene } from '../../../shared/engine/ReusableIsometricStationScene';
import { HUE06_STATION_SPEC } from '../station.data';

export function Hue06StationScene({ playerConfig }: { playerConfig: CharacterConfigModel }) {
  return <ReusableIsometricStationScene spec={HUE06_STATION_SPEC} playerConfig={playerConfig} />;
}