import { SchoolIsometricMap } from '../isometric/SchoolIsometricMap';

/**
 * Phase 06.6 — FPT School Huế Authoritative 2.5D Hand-Painted Isometric Game Map (`/student/school`).
 * Reconstructs the official floorplan without mirroring: Main Entrance (lower-right), Main Lobby (right),
 * Nov 20 Floral Stage (upper-right), F-STAR CORNER (upper-left outside Library), and Sunlit Library
 * directly to the left of Main Lobby via the automatic Library Glass Entrance (zero Hallway #5).
 */
export function SchoolScene() {
  return <SchoolIsometricMap initialArea="entrance" />;
}
