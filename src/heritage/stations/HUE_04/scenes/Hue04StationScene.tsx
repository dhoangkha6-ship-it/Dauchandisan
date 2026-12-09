import type { CharacterConfigModel } from '../../../../features/character';
import { ReusableIsometricStationScene } from '../../../shared/engine/ReusableIsometricStationScene';
import { HUE04_STATION_SPEC } from '../station.data';

export function Hue04StationScene({ playerConfig }: { playerConfig: CharacterConfigModel }) {
  return <ReusableIsometricStationScene spec={HUE04_STATION_SPEC} playerConfig={playerConfig} />;
}