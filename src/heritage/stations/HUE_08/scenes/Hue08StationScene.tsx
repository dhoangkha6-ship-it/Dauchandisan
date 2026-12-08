import type { CharacterConfigModel } from '../../../../features/character';
import { ReusableIsometricStationScene } from '../../../shared/engine/ReusableIsometricStationScene';
import { HUE08_STATION_SPEC } from '../station.data';

export function Hue08StationScene({ playerConfig }: { playerConfig: CharacterConfigModel }) {
  return <ReusableIsometricStationScene spec={HUE08_STATION_SPEC} playerConfig={playerConfig} />;
}