import { SchoolIsometricMap } from '../school/isometric/SchoolIsometricMap';

/**
 * Phase 06.6 — FPT School Huế Authoritative 2.5D Hand-Painted Isometric Library (`/student/library`).
 * Exact floorplan lock: 4 vertical Reading Tables along the left window wall, vertical Bookshelves 4 & 3,
 * horizontal Bookshelves 2 & 1, curved white & orange INFORMATION Desk + Librarian in the lower-right,
 * solid Upper Glass Partition separating F-STAR CORNER, and automatic Right Library Glass Entrance.
 */
export function LibraryScene() {
  return <SchoolIsometricMap initialArea="library" />;
}
