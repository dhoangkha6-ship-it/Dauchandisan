import type { CharacterConfigModel } from '../../../../features/character';
import { ReusableIsometricStationScene } from '../../../shared/engine/ReusableIsometricStationScene';
import { HUE07_STATION_SPEC } from '../station.data';

export function Hue07StationScene({ playerConfig }: { playerConfig: CharacterConfigModel }) {
  return <ReusableIsometricStationScene spec={HUE07_STATION_SPEC} playerConfig={playerConfig} />;
}