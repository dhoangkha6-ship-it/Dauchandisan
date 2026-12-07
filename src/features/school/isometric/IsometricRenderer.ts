import isoBookshelfAtlasUrl from '../../../assets/images/iso_bookshelf_spines_atlas_1796550514451.jpg';
import isoFstarMuralUrl from '../../../assets/images/iso_fstar_corner_mural_1796550511649.jpg';
import isoNov20FloralUrl from '../../../assets/images/iso_nov20_floral_backdrop_1796550515045.jpg';
import isoLobbyTileUrl from '../../../assets/images/iso_sunlit_lobby_tile_1796550515835.jpg';
import {
  FLOORPLAN_FURNITURE,
  FLOORPLAN_V2,
  isFurnitureOccludingCharacter,
  type FloorFurnitureItem,
  type NearbyFloorInteraction,
} from './FloorPlanNavigation';
import {
  computeIsoDepthKey,
  worldToScreen,
  type FloorPoint,
  type IsoCameraState,
  type ScreenPoint,
} from './IsometricProjection';
import type { Cardinal8, IsoActorAnimState, LivingIsoNpc } from './LivingNpcSystem';

export interface IsoPlayerRenderState {
  pos: FloorPoint;
  facing: Cardinal8;
  animState: IsoActorAnimState;
  animPhase: number;
  isBlinking: boolean;
  displayName: string;
  gender: 'MALE' | 'FEMALE';
  skinColor: string;
  hairColor: string;
  shirtColor: string;
  pantsColor: string;
  hasBackpack: boolean;
  hasCamera: boolean;
  hasGlasses: boolean;
  holdingPassport: boolean;
}

export interface IsoRenderFrameState {
  camera: IsoCameraState;
  player: IsoPlayerRenderState;
  robotPos: FloorPoint;
  npcs: readonly LivingIsoNpc[];
  mainDoorOpen: number;
  libraryDoorOpen: number;
  passportIssued: boolean;
  passportHandoffProgress: number | null;
  clickRipple: { pos: FloorPoint; age: number } | null;
  nearby: NearbyFloorInteraction | null;
  elapsedSec: number;
}

interface LoadedArtPack {
  fstar: HTMLImageElement | null;
  nov20: HTMLImageElement | null;
  bookshelf: HTMLImageElement | null;
  lobbyTile: HTMLImageElement | null;
}

interface DrawableItem {
  depth: number;
  draw: (ctx: CanvasRenderingContext2D) => void;
}

/**
 * High-DPI 2.5D Hand-Painted Isometric Game Map Renderer (Phase 06.6).
 * Strictly aligns ALL painted art, furniture, glass walls, shadows, characters, and occlusion
 * with the single authoritative `library-floorplan.v2.json` coordinate system.
 */
export class IsometricRenderer {
  private readonly art: LoadedArtPack = {
    fstar: null,
    nov20: null,
    bookshelf: null,
    lobbyTile: null,
  };

  private lobbyTileSmall: HTMLCanvasElement | null = null;
  private lobbyPatternCache: CanvasPattern | null = null;

  constructor() {
    this.loadImage(isoFstarMuralUrl, (img) => {
      this.art.fstar = img;
    });
    this.loadImage(isoNov20FloralUrl, (img) => {
      this.art.nov20 = img;
    });
    this.loadImage(isoBookshelfAtlasUrl, (img) => {
      this.art.bookshelf = img;
    });
    this.loadImage(isoLobbyTileUrl, (img) => {
      this.art.lobbyTile = img;
      if (typeof document !== 'undefined') {
        const off = document.createElement('canvas');
        off.width = 192;
        off.height = 192;
        const octx = off.getContext('2d');
        if (octx) {
          octx.drawImage(img, 0, 0, 192, 192);
          this.lobbyTileSmall = off;
          this.lobbyPatternCache = null;
        }
      }
    });
  }

  private loadImage(src: string, onReady: (img: HTMLImageElement) => void) {
    if (typeof Image === 'undefined') return;
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => onReady(img);
    img.src = src;
  }

  public render(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    state: IsoRenderFrameState,
  ): void {
    const cam = state.camera;
    const w2s = (x: number, y: number, z = 0): ScreenPoint =>
      worldToScreen(x, y, z, cam, width, height);
    const responsiveScale = Math.max(0.68, Math.min(1.22, width / 1380));
    const unitPx = 14.2 * cam.zoom * responsiveScale;

    // -------------------------------------------------------------------------
    // LAYER 00: Sunlit Warm Morning Sky & Exterior Garden Ground Canvas
    // -------------------------------------------------------------------------
    const bgGrad = ctx.createLinearGradient(0, 0, width, height);
    bgGrad.addColorStop(0, '#e5f2e6');
    bgGrad.addColorStop(0.5, '#f2eee0');
    bgGrad.addColorStop(1, '#e7decb');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Subtle sunlit garden foliage halo around the building exterior
    this.drawExteriorCampusGround(ctx, w2s);

    // -------------------------------------------------------------------------
    // LAYER 01: Hand-Painted Floor Surfaces (Main Lobby, Library, F-STAR, Entrance Steps)
    // -------------------------------------------------------------------------
    this.drawGroundLayers(ctx, w2s, state.elapsedSec);

    // Soft click-to-move ground destination ripple
    if (state.clickRipple && state.clickRipple.age < 0.75) {
      const t = state.clickRipple.age / 0.75;
      const p = w2s(state.clickRipple.pos.x, state.clickRipple.pos.y, 0.05);
      ctx.save();
      ctx.strokeStyle = `rgba(217, 119, 6, ${(1 - t) * 0.85})`;
      ctx.lineWidth = Math.max(1.8, unitPx * 0.14);
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, unitPx * (0.7 + t * 1.4), unitPx * (0.42 + t * 0.85), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // -------------------------------------------------------------------------
    // LAYER 02 (Back Architectural Shell): North, West (Sunlit Library Windows), East Cutaway Walls
    // -------------------------------------------------------------------------
    this.drawBackArchitecturalWalls(ctx, w2s, unitPx);

    // -------------------------------------------------------------------------
    // LAYERS 03–07: Unified Ground-Anchor Isometric Depth-Sorted Draw Queue
    // (Furniture, Glass Partitions, Sliding Doors, Decorative Props, Player, Living NPCs, Robot DẤU)
    // -------------------------------------------------------------------------
    const drawables: DrawableItem[] = [];

    // 1. Solid Upper Glass Partition separating Library (Y>=38) from F-STAR CORNER (Y<=23)
    drawables.push({
      depth: computeIsoDepthKey(19.5, 36.5),
      draw: (c) => this.drawUpperGlassPartition(c, w2s, unitPx),
    });

    // 2. Right Library Glass Wall segments + Interactive Sliding Double Glass Door (X = 39)
    drawables.push({
      depth: computeIsoDepthKey(39, 46.5),
      draw: (c) => this.drawRightLibraryGlassSegment(c, w2s, 38.2, 55.5, unitPx),
    });
    drawables.push({
      depth: computeIsoDepthKey(39, 70.5),
      draw: (c) => this.drawLibrarySlidingGlassDoor(c, w2s, state.libraryDoorOpen, unitPx),
    });
    drawables.push({
      depth: computeIsoDepthKey(39, 93.0),
      draw: (c) => this.drawRightLibraryGlassSegment(c, w2s, 85.5, 99.6, unitPx),
    });

    // 3. South Entrance Facade Wall + Interactive Main Glass Entrance Door + "Welcome to FPT SCHOOLS"
    drawables.push({
      depth: computeIsoDepthKey(31, 99.8),
      draw: (c) => this.drawCutawaySouthWall(c, w2s, 0.5, 62.8, unitPx),
    });
    drawables.push({
      depth: computeIsoDepthKey(70, 100.0),
      draw: (c) => this.drawMainEntranceDoorAndWelcomeArch(c, w2s, state.mainDoorOpen, unitPx),
    });
    drawables.push({
      depth: computeIsoDepthKey(89, 99.8),
      draw: (c) => this.drawCutawaySouthWall(c, w2s, 77.2, 99.2, unitPx),
    });

    // 4. Exterior Entrance Planters flanking the Welcome steps
    drawables.push({
      depth: computeIsoDepthKey(58, 106),
      draw: (c) => this.drawPlanterBox(c, w2s, 55, 103.8, 6.2, 4.2, unitPx),
    });
    drawables.push({
      depth: computeIsoDepthKey(82.5, 106),
      draw: (c) => this.drawPlanterBox(c, w2s, 79.2, 103.8, 6.2, 4.2, unitPx),
    });

    // 5. All Authoritative Floor Plan Furniture (Tables 1-4, Bookshelves 4-3-2-1, Librarian Desk, 20/11, F-STAR, Piano)
    for (const item of FLOORPLAN_FURNITURE) {
      const occludingPlayer = isFurnitureOccludingCharacter(state.player.pos, item);
      // Anchor depth near the front-center edge of the footprint; for LIBRARIAN_DESK anchor to its north counter wing so Librarian behind it stays 100% visible!
      const anchorX = item.rect.x + item.rect.w * 0.52;
      const anchorY =
        item.id === 'LIBRARIAN_DESK'
          ? item.rect.y + 3.2
          : item.rect.y + item.rect.h * 0.86;
      drawables.push({
        depth: computeIsoDepthKey(anchorX, anchorY),
        draw: (c) => {
          c.save();
          if (occludingPlayer) {
            c.globalAlpha = 0.78;
          }
          this.drawFurnitureItem(c, w2s, item, unitPx, state.passportIssued, state.elapsedSec);
          c.restore();
        },
      });
    }

    // 6. Decorative potted indoor greenery in open corners (non-blocking)
    const indoorPlants: Array<[number, number, number]> = [
      [44.0, 41.5, 1.05],
      [94.5, 14.5, 1.2],
      [45.5, 14.5, 1.1],
      [14.2, 95.5, 0.95],
      [43.5, 93.5, 1.0],
    ];
    for (const [px, py, sc] of indoorPlants) {
      drawables.push({
        depth: computeIsoDepthKey(px, py),
        draw: (c) => this.drawPottedPlant(c, w2s, px, py, sc, unitPx),
      });
    }

    // 7. All Independent Living NPCs (Teacher, Librarian, 12 Students)
    for (const npc of state.npcs) {
      // Librarian stands behind the curved desk (clearly visible above counter); seated readers sit crisply above their reading tables
      const depthBias =
        npc.behavior === 'SIT_READ' ? 4.8 : npc.role === 'LIBRARIAN' ? 1.8 : 0;
      drawables.push({
        depth: computeIsoDepthKey(npc.pos.x, npc.pos.y, depthBias),
        draw: (c) => this.drawIsoCharacter(c, w2s, {
          pos: npc.pos,
          facing: npc.facing,
          animState: npc.animState,
          animPhase: npc.animPhase,
          isBlinking: npc.isBlinking,
          displayName: npc.role === 'STUDENT' ? '' : npc.name,
          gender: npc.gender,
          skinColor: npc.skinColor,
          hairColor: npc.hairColor,
          shirtColor: npc.shirtColor,
          pantsColor: npc.pantsColor,
          hasBackpack: npc.role === 'STUDENT' && npc.behavior === 'PATROL',
          hasCamera: false,
          hasGlasses: npc.hasGlasses,
          holdingPassport: false,
          isAdult: npc.role === 'TEACHER' || npc.role === 'LIBRARIAN',
          isPlayer: false,
        }, unitPx),
      });
    }

    // 8. Official Player Character
    drawables.push({
      depth: computeIsoDepthKey(state.player.pos.x, state.player.pos.y, 0.12),
      draw: (c) =>
        this.drawIsoCharacter(
          c,
          w2s,
          {
            ...state.player,
            isAdult: false,
            isPlayer: true,
          },
          unitPx,
        ),
    });

    // 9. Floating Companion Robot DẤU
    drawables.push({
      depth: computeIsoDepthKey(state.robotPos.x, state.robotPos.y, 0.25),
      draw: (c) => this.drawRobotDau(c, w2s, state.robotPos, state.elapsedSec, unitPx),
    });

    // Sort strictly back-to-front using orthographic Painter's Algorithm
    drawables.sort((a, b) => a.depth - b.depth);
    for (const item of drawables) {
      item.draw(ctx);
    }

    // 10. Physical Flying Golden Passport Handoff Arc (Librarian -> Player)
    if (state.passportHandoffProgress !== null) {
      this.drawFlyingPassportArc(
        ctx,
        w2s,
        { x: 26.2, y: 86.5 },
        state.player.pos,
        state.passportHandoffProgress,
        unitPx,
      );
    }

    // 11. Subtle Open-Roof Cutaway Ceiling Accents (Lobby Red/White/Grey Slats & Library Ring Lights)
    // Kept translucent along upper cutaway frame so they NEVER hide the floorplan or characters (§09)
    this.drawCutawayCeilingAccents(ctx, w2s, unitPx);

    // 12. Subtle In-World Proximity Highlight Ring on Active Interactive Target
    if (state.nearby) {
      const anchor = FLOORPLAN_V2.interactionAnchors.find((a) => a.id === state.nearby?.id);
      if (anchor) {
        const p = w2s(anchor.pos.x, anchor.pos.y, 0.1);
        const pulse = 0.85 + Math.sin(state.elapsedSec * 4) * 0.15;
        ctx.save();
        ctx.strokeStyle = 'rgba(229, 162, 55, 0.9)';
        ctx.lineWidth = Math.max(2, unitPx * 0.14);
        ctx.setLineDash([unitPx * 0.32, unitPx * 0.22]);
        ctx.beginPath();
        ctx.ellipse(
          p.x,
          p.y,
          unitPx * 1.45 * pulse,
          unitPx * 0.85 * pulse,
          0,
          0,
          Math.PI * 2,
        );
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  // ===========================================================================
  // GROUND & FLOOR LAYERS
  // ===========================================================================

  private drawExteriorCampusGround(
    ctx: CanvasRenderingContext2D,
    w2s: (x: number, y: number, z?: number) => ScreenPoint,
  ) {
    // Soft exterior plinth shadow under the entire architectural dollhouse cutaway
    this.fillQuad(ctx, w2s, -3, 7, 103, 104, 0, 'rgba(72, 61, 43, 0.14)');

    // Sunlit stone entrance courtyard plaza south of Main Entrance (Y ∈ [100..118])
    this.fillQuad(ctx, w2s, 46, 100, 94, 118, 0, '#e8e0cf');
    // Subtle lawn strips flanking courtyard
    this.fillQuad(ctx, w2s, -2, 100, 46, 118, 0, '#c6dca8');
    this.fillQuad(ctx, w2s, 94, 100, 106, 118, 0, '#c6dca8');

    // Paved stone tiles on courtyard walkway
    ctx.save();
    ctx.strokeStyle = 'rgba(130, 118, 96, 0.24)';
    ctx.lineWidth = 1;
    for (let x = 50; x <= 90; x += 5) {
      const a = w2s(x, 100, 0);
      const b = w2s(x, 118, 0);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    for (let y = 104; y <= 116; y += 4) {
      const a = w2s(46, y, 0);
      const b = w2s(94, y, 0);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.restore();

    // Colorful iconic 5-Value entrance steps leading into Main Door (X ∈ [62..78], Y ∈ [100..104.5])
    const stepColors = ['#ef5350', '#fb8c00', '#fdd835', '#43a047', '#1e88e5'];
    for (let i = 0; i < stepColors.length; i++) {
      const y0 = 100.2 + i * 0.82;
      this.fillQuad(ctx, w2s, 62.6, y0, 77.4, y0 + 0.78, 0.08, stepColors[i]);
    }
  }

  private drawGroundLayers(
    ctx: CanvasRenderingContext2D,
    w2s: (x: number, y: number, z?: number) => ScreenPoint,
    elapsedSec: number,
  ) {
    // 1. MAIN LOBBY FLOOR (X ∈ [39..99], Y ∈ [9.5..100]) + F-STAR UPPER HALLWAY (X ∈ [18..39], Y ∈ [10..31])
    this.fillQuad(ctx, w2s, 39, 9.5, 99, 100, 0, '#eae7e1');
    this.fillQuad(ctx, w2s, 17.5, 9.8, 39.5, 31.2, 0, '#edeae2');

    // Overlay hand-painted lobby tile texture affine-mapped across Main Lobby
    if (this.art.lobbyTile) {
      ctx.save();
      this.traceQuadPath(ctx, w2s, 39, 9.5, 99, 100, 0);
      ctx.clip();
      this.drawAffineTileGrid(ctx, this.art.lobbyTile, w2s, 39, 9.5, 99, 100, 15, 0.72);
      ctx.restore();

      ctx.save();
      this.traceQuadPath(ctx, w2s, 17.5, 9.8, 39.5, 31.2, 0);
      ctx.clip();
      this.drawAffineTileGrid(ctx, this.art.lobbyTile, w2s, 17.5, 9.8, 39.5, 31.2, 14, 0.65);
      ctx.restore();
    } else {
      this.drawPaintedTileGrid(ctx, w2s, 39, 10, 99, 100, 5, 'rgba(120, 126, 134, 0.22)');
    }

    // Iconic FPT School Huế Giant Floor Chessboard in open Main Lobby (X ∈ [54..74], Y ∈ [50..70])
    const boardCols = 6;
    const boardRows = 6;
    const cellW = 20 / boardCols;
    const cellH = 20 / boardRows;
    for (let r = 0; r < boardRows; r++) {
      for (let c = 0; c < boardCols; c++) {
        const isDark = (r + c) % 2 === 0;
        const bx = 54 + c * cellW;
        const by = 50 + r * cellH;
        this.fillQuad(
          ctx,
          w2s,
          bx,
          by,
          bx + cellW,
          by + cellH,
          0.02,
          isDark ? 'rgba(60, 68, 78, 0.32)' : 'rgba(255, 253, 248, 0.56)',
        );
      }
    }
    this.strokeQuad(ctx, w2s, 54, 50, 74, 70, 0.03, 'rgba(92, 98, 106, 0.38)', 1.5);

    // Subtle welcome carpet strip leading from Main Entrance toward Lobby & Library Door
    this.fillQuad(ctx, w2s, 66.5, 94.5, 73.5, 99.6, 0.03, 'rgba(242, 111, 29, 0.24)');

    // 2. LIBRARY WARM SUNLIT CREAM FLOOR (X ∈ [0.8..39], Y ∈ [38..100])
    this.fillQuad(ctx, w2s, 0.8, 38, 39.2, 99.5, 0, '#f7f1e3');
    if (this.art.lobbyTile) {
      ctx.save();
      this.traceQuadPath(ctx, w2s, 0.8, 38, 39.2, 99.5, 0);
      ctx.clip();
      this.drawAffineTileGrid(ctx, this.art.lobbyTile, w2s, 0.8, 38, 39.2, 99.5, 13, 0.24);
      ctx.restore();
    }
    this.drawPaintedTileGrid(ctx, w2s, 1, 38, 39, 99.5, 4.75, 'rgba(182, 164, 134, 0.26)');

    // Warm golden morning sunlight patches cast diagonally through the West Library windows
    const sunDrift = Math.sin(elapsedSec * 0.35) * 0.4;
    for (const wy of [44, 60, 76, 90]) {
      this.fillQuad(
        ctx,
        w2s,
        3.5 + sunDrift,
        wy - 2.2,
        18.5 + sunDrift,
        wy + 4.8,
        0.02,
        'rgba(255, 238, 186, 0.25)',
      );
    }

    // Soft cozy reading rug under Librarian Desk & central discovery path
    this.fillQuad(ctx, w2s, 18.2, 66.2, 35.5, 77.5, 0.02, 'rgba(242, 178, 92, 0.14)');
    this.strokeQuad(ctx, w2s, 18.2, 66.2, 35.5, 77.5, 0.03, 'rgba(229, 162, 55, 0.28)', 1.2);

    // Subtle floor threshold inlay marking Library Glass Entrance (X = 39, Y ∈ [56.5..84.5])
    this.fillQuad(ctx, w2s, 37.8, 56.5, 40.4, 84.5, 0.04, 'rgba(229, 162, 55, 0.22)');
  }

  private drawAffineTileGrid(
    ctx: CanvasRenderingContext2D,
    img: HTMLImageElement,
    w2s: (x: number, y: number, z?: number) => ScreenPoint,
    minX: number,
    minY: number,
    maxX: number,
    maxY: number,
    tileUnits: number,
    alpha: number,
  ) {
    const source: CanvasImageSource = this.lobbyTileSmall ?? img;
    const tileW = this.lobbyTileSmall ? this.lobbyTileSmall.width : img.width;
    const tileH = this.lobbyTileSmall ? this.lobbyTileSmall.height : img.height;
    if (!tileW || !tileH) return;

    if (!this.lobbyPatternCache) {
      this.lobbyPatternCache = ctx.createPattern(source, 'repeat');
    }
    if (!this.lobbyPatternCache) return;

    const p0 = w2s(minX, minY, 0);
    const px = w2s(minX + tileUnits, minY, 0);
    const py = w2s(minX, minY + tileUnits, 0);
    const c1 = w2s(maxX, minY, 0);
    const c2 = w2s(maxX, maxY, 0);
    const c3 = w2s(minX, maxY, 0);

    const a = (px.x - p0.x) / tileW;
    const b = (px.y - p0.y) / tileW;
    const c = (py.x - p0.x) / tileH;
    const d = (py.y - p0.y) / tileH;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(c1.x, c1.y);
    ctx.lineTo(c2.x, c2.y);
    ctx.lineTo(c3.x, c3.y);
    ctx.closePath();
    ctx.clip();

    ctx.transform(a, b, c, d, p0.x, p0.y);
    const spanW = ((maxX - minX) / tileUnits) * tileW;
    const spanH = ((maxY - minY) / tileUnits) * tileH;
    ctx.fillStyle = this.lobbyPatternCache;
    ctx.fillRect(0, 0, spanW, spanH);
    ctx.restore();
  }

  private drawPaintedTileGrid(
    ctx: CanvasRenderingContext2D,
    w2s: (x: number, y: number, z?: number) => ScreenPoint,
    minX: number,
    minY: number,
    maxX: number,
    maxY: number,
    step: number,
    strokeStyle: string,
  ) {
    ctx.save();
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = minX; x <= maxX; x += step) {
      const a = w2s(x, minY, 0);
      const b = w2s(x, maxY, 0);
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
    }
    for (let y = minY; y <= maxY; y += step) {
      const a = w2s(minX, y, 0);
      const b = w2s(maxX, y, 0);
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
    }
    ctx.stroke();
    ctx.restore();
  }

  // ===========================================================================
  // ARCHITECTURAL SHELL & GLASS PARTITIONS
  // ===========================================================================

  private drawBackArchitecturalWalls(
    ctx: CanvasRenderingContext2D,
    w2s: (x: number, y: number, z?: number) => ScreenPoint,
    unitPx: number,
  ) {
    const wallH = 12.2;

    // 1. North Back Wall behind F-STAR CORNER & Main Lobby (X ∈ [17.5..99.5], Y = 9.5)
    this.drawIsoBox(ctx, w2s, 17.5, 8.2, 82.0, 1.6, wallH, {
      top: '#f4efe4',
      front: '#fbf8f2',
      side: '#e7dfd0',
      stroke: '#c8bca6',
    });
    // Sky-blue wainscot stripe matching real FPT School Huế hallway walls
    this.drawWallFaceQuad(ctx, w2s, 17.6, 9.85, 99.2, 9.85, 0.2, 3.2, '#53a6dc');

    // 2. West Wing Wall enclosing F-STAR CORNER left side (X = 17.5, Y ∈ [9.5..31])
    this.drawIsoBox(ctx, w2s, 16.0, 9.5, 1.6, 21.8, wallH, {
      top: '#f4efe4',
      front: '#ece4d6',
      side: '#f8f4ec',
      stroke: '#c8bca6',
    });
    // Framed student activity photo prints along F-STAR left wall
    for (const fy of [14.5, 22.5]) {
      this.drawWallFaceQuad(ctx, w2s, 17.68, fy, 17.68, fy + 5.2, 4.2, 8.4, '#262d38');
      this.drawWallFaceQuad(ctx, w2s, 17.72, fy + 0.4, 17.72, fy + 4.8, 4.6, 8.0, '#fff3dc');
      this.drawWallFaceQuad(ctx, w2s, 17.74, fy + 0.7, 17.74, fy + 4.5, 5.8, 7.6, '#70b4e8');
    }

    // 3. West Library Wall with Sunlit Windows & Sky-Blue Roller Blinds (X = 0.6, Y ∈ [37.5..100])
    this.drawIsoBox(ctx, w2s, -0.5, 37.5, 1.5, 62.5, 11.4, {
      top: '#f3ede0',
      front: '#e6ded0',
      side: '#faf5ea',
      stroke: '#c8bca6',
    });
    // 4 tall sunlit windows paired with Tables 1–4 + iconic FPT sky-blue roller blinds!
    for (const wy of [41.5, 56.5, 71.5, 86.0]) {
      this.drawWallFaceQuad(ctx, w2s, 1.08, wy, 1.08, wy + 10.2, 2.8, 10.0, '#d8f1ff');
      // Soft green trees glimpsed outside sunlit window
      this.drawWallFaceQuad(ctx, w2s, 1.1, wy + 0.4, 1.1, wy + 9.8, 2.9, 5.5, '#b6dfa2');
      // Sky-blue roller blind rolled partly down at top of window
      this.drawWallFaceQuad(ctx, w2s, 1.12, wy, 1.12, wy + 10.2, 7.8, 10.0, '#6bb1e0');
      // Window sill
      this.drawWallFaceQuad(ctx, w2s, 1.12, wy - 0.2, 1.12, wy + 10.4, 2.4, 2.85, '#f2e8d8');
    }

    // 4. East Lobby Cutaway Wall (X = 99.0, Y ∈ [9.5..100], lower cutaway so Piano & Lobby stay open)
    this.drawIsoBox(ctx, w2s, 98.6, 9.5, 1.5, 90.5, 7.8, {
      top: '#f2ece0',
      front: '#e3dacb',
      side: '#ebe3d5',
      stroke: '#c4b8a2',
    });

    // Subtle interior wall contact ambient occlusion
    this.fillQuad(ctx, w2s, 17.5, 9.8, 98.8, 11.4, 0.01, 'rgba(62, 54, 42, 0.10)');
    this.fillQuad(ctx, w2s, 1.0, 38.0, 2.5, 99.4, 0.01, 'rgba(62, 54, 42, 0.09)');
    void unitPx;
  }

  private drawUpperGlassPartition(
    ctx: CanvasRenderingContext2D,
    w2s: (x: number, y: number, z?: number) => ScreenPoint,
    unitPx: number,
  ) {
    // Zone G: Solid Transparent Upper Glass Partition (X ∈ [0.8..39.2], Y = 34.5)
    // Separates Library from F-STAR CORNER — impassable collider!
    const h = 9.4;
    const y = 34.8;

    // Floor metallic track + subtle glass shadow
    this.fillQuad(ctx, w2s, 0.8, 33.8, 39.4, 36.2, 0.03, 'rgba(72, 92, 112, 0.16)');
    this.drawIsoBox(ctx, w2s, 0.8, y - 0.5, 38.6, 1.0, 0.65, {
      top: '#95a5b6',
      front: '#7b8c9e',
      side: '#647587',
      stroke: '#526273',
    });

    // Transparent glass panes with painterly reflections
    this.drawWallFaceQuad(ctx, w2s, 1.0, y, 39.2, y, 0.65, h, 'rgba(176, 224, 248, 0.28)');
    // Decorative translucent blue/green/orange safety stripe along glass middle
    this.drawWallFaceQuad(ctx, w2s, 1.0, y, 39.2, y, 3.6, 4.1, 'rgba(59, 150, 217, 0.42)');
    this.drawWallFaceQuad(ctx, w2s, 1.0, y, 39.2, y, 4.1, 4.4, 'rgba(242, 111, 29, 0.42)');

    // Anodized vertical mullions & top beam
    ctx.save();
    ctx.strokeStyle = '#6f8092';
    ctx.lineWidth = Math.max(1.5, unitPx * 0.11);
    for (let gx = 1.0; gx <= 39.2; gx += 6.35) {
      const bot = w2s(gx, y, 0.5);
      const top = w2s(gx, y, h);
      ctx.beginPath();
      ctx.moveTo(bot.x, bot.y);
      ctx.lineTo(top.x, top.y);
      ctx.stroke();
    }
    const topA = w2s(1.0, y, h);
    const topB = w2s(39.2, y, h);
    ctx.lineWidth = Math.max(2.2, unitPx * 0.16);
    ctx.beginPath();
    ctx.moveTo(topA.x, topA.y);
    ctx.lineTo(topB.x, topB.y);
    ctx.stroke();
    ctx.restore();
  }

  private drawRightLibraryGlassSegment(
    ctx: CanvasRenderingContext2D,
    w2s: (x: number, y: number, z?: number) => ScreenPoint,
    minY: number,
    maxY: number,
    unitPx: number,
  ) {
    const x = 39.0;
    const h = 9.2;
    this.drawIsoBox(ctx, w2s, x - 0.45, minY, 0.9, maxY - minY, 0.6, {
      top: '#95a5b6',
      front: '#7b8c9e',
      side: '#647587',
      stroke: '#526273',
    });
    this.drawWallFaceQuad(ctx, w2s, x, minY, x, maxY, 0.6, h, 'rgba(176, 224, 248, 0.28)');
    this.drawWallFaceQuad(ctx, w2s, x, minY, x, maxY, 3.6, 4.05, 'rgba(59, 150, 217, 0.45)');
    this.drawWallFaceQuad(ctx, w2s, x, minY, x, maxY, 4.05, 4.35, 'rgba(242, 111, 29, 0.45)');

    ctx.save();
    ctx.strokeStyle = '#68798a';
    ctx.lineWidth = Math.max(1.5, unitPx * 0.11);
    const step = (maxY - minY) / 3;
    for (let i = 0; i <= 3; i++) {
      const gy = minY + i * step;
      const b = w2s(x, gy, 0.5);
      const t = w2s(x, gy, h);
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(t.x, t.y);
      ctx.stroke();
    }
    const ta = w2s(x, minY, h);
    const tb = w2s(x, maxY, h);
    ctx.lineWidth = Math.max(2.2, unitPx * 0.16);
    ctx.beginPath();
    ctx.moveTo(ta.x, ta.y);
    ctx.lineTo(tb.x, tb.y);
    ctx.stroke();
    ctx.restore();
  }

  private drawLibrarySlidingGlassDoor(
    ctx: CanvasRenderingContext2D,
    w2s: (x: number, y: number, z?: number) => ScreenPoint,
    openAmount: number,
    unitPx: number,
  ) {
    // Zone F: Interactive Automatic Sliding Glass Entrance (X = 39, Y ∈ [55.5..85.5])
    const x = 39.0;
    const h = 9.2;
    const slide = openAmount * 9.2;

    // Overhead dark-teal aluminum doorway lintel + high-contrast emerald & gold "CỬA THƯ VIỆN" plaque
    this.drawWallFaceQuad(ctx, w2s, x, 55.2, x, 85.8, h - 0.9, h + 0.5, '#284e40');
    const signCenter = w2s(x, 70.5, h + 0.6);
    ctx.save();
    const fontSize = Math.max(10, Math.round(unitPx * 0.68));
    ctx.font = `800 ${fontSize}px 'Plus Jakarta Sans', sans-serif`;
    const labelText = 'CỬA THƯ VIỆN';
    const tw = ctx.measureText(labelText).width;
    const padX = Math.max(8, unitPx * 0.55);
    const boxH = fontSize + 9;
    ctx.fillStyle = '#224438';
    ctx.strokeStyle = '#f0cb75';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(signCenter.x - tw / 2 - padX, signCenter.y - boxH / 2, tw + padX * 2, boxH, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fbf7ee';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labelText, signCenter.x, signCenter.y + 0.5);
    ctx.restore();

    // Top sliding door leaf (slides North toward Y = 55.5)
    const topLeafStart = 55.8;
    const topLeafEnd = Math.max(topLeafStart + 2.2, 70.2 - slide);
    this.drawWallFaceQuad(ctx, w2s, x, topLeafStart, x, topLeafEnd, 0.2, h - 0.9, 'rgba(194, 234, 252, 0.34)');
    this.drawDoorHandle(ctx, w2s, x, topLeafEnd - 0.9, unitPx);

    // Bottom sliding door leaf (slides South toward Y = 85.5)
    const botLeafEnd = 85.2;
    const botLeafStart = Math.min(botLeafEnd - 2.2, 70.8 + slide);
    this.drawWallFaceQuad(ctx, w2s, x, botLeafStart, x, botLeafEnd, 0.2, h - 0.9, 'rgba(194, 234, 252, 0.34)');
    this.drawDoorHandle(ctx, w2s, x, botLeafStart + 0.9, unitPx);
  }

  private drawDoorHandle(
    ctx: CanvasRenderingContext2D,
    w2s: (x: number, y: number, z?: number) => ScreenPoint,
    x: number,
    y: number,
    unitPx: number,
  ) {
    const a = w2s(x, y, 2.8);
    const b = w2s(x, y, 5.2);
    ctx.save();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = Math.max(2, unitPx * 0.14);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.restore();
  }

  private drawCutawaySouthWall(
    ctx: CanvasRenderingContext2D,
    w2s: (x: number, y: number, z?: number) => ScreenPoint,
    minX: number,
    maxX: number,
    unitPx: number,
  ) {
    // Cutaway low architectural curb along South wall so Library interior & Lobby stay 100% readable!
    this.drawIsoBox(ctx, w2s, minX, 99.1, maxX - minX, 1.4, 2.35, {
      top: '#f4eee2',
      front: '#e3d9c7',
      side: '#d6cbb7',
      stroke: '#b7a98f',
    });
    // Subtle translucent glass ribbon hint atop curb
    this.drawWallFaceQuad(ctx, w2s, minX, 99.8, maxX, 99.8, 2.35, 3.8, 'rgba(182, 224, 246, 0.20)');
    void unitPx;
  }

  private drawMainEntranceDoorAndWelcomeArch(
    ctx: CanvasRenderingContext2D,
    w2s: (x: number, y: number, z?: number) => ScreenPoint,
    openAmount: number,
    unitPx: number,
  ) {
    // Zone A: Main Glass Entrance (X ∈ [62.8..77.2], Y = 99.8) + "WELCOME TO FPT SCHOOLS" Overhead Arch
    const y = 99.8;
    const h = 9.0;
    const slide = openAmount * 4.8;

    // Left & right steel entrance pillars
    this.drawIsoBox(ctx, w2s, 62.2, 99.0, 1.1, 1.6, h + 0.6, {
      top: '#52606d',
      front: '#3e4c59',
      side: '#323f4b',
      stroke: '#27323d',
    });
    this.drawIsoBox(ctx, w2s, 76.8, 99.0, 1.1, 1.6, h + 0.6, {
      top: '#52606d',
      front: '#3e4c59',
      side: '#323f4b',
      stroke: '#27323d',
    });

    // Sliding glass leaves
    const leftEnd = Math.max(64.2, 69.8 - slide);
    const rightStart = Math.min(75.8, 70.2 + slide);
    this.drawWallFaceQuad(ctx, w2s, 63.3, y, leftEnd, y, 0.2, h - 1.2, 'rgba(186, 228, 250, 0.36)');
    this.drawWallFaceQuad(ctx, w2s, rightStart, y, 76.7, y, 0.2, h - 1.2, 'rgba(186, 228, 250, 0.36)');

    // Signature Warm FPT Orange & Cream "WELCOME TO FPT SCHOOLS" Overhead Arch Header
    this.drawIsoBox(ctx, w2s, 62.0, 98.9, 16.0, 1.8, 1.8, {
      top: '#f26f1d',
      front: '#fbf7ee',
      side: '#e3c79b',
      stroke: '#c45814',
    }, h - 1.2);

    const bannerCenter = w2s(70.0, 100.7, h - 0.2);
    ctx.save();
    ctx.fillStyle = '#c2410c';
    ctx.font = `800 ${Math.max(9, Math.round(unitPx * 0.66))}px 'Plus Jakarta Sans', sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('WELCOME TO FPT SCHOOLS', bannerCenter.x, bannerCenter.y);
    ctx.restore();
  }

  // ===========================================================================
  // FURNITURE & LANDMARKS (EXACT AUTHORITATIVE FLOOR PLAN POSITIONS)
  // ===========================================================================

  private drawFurnitureItem(
    ctx: CanvasRenderingContext2D,
    w2s: (x: number, y: number, z?: number) => ScreenPoint,
    item: FloorFurnitureItem,
    unitPx: number,
    passportIssued: boolean,
    elapsedSec: number,
  ) {
    const { x, y, w, h } = item.rect;

    // Ground contact shadow beneath every furniture footprint
    this.fillQuad(ctx, w2s, x - 0.3, y + 0.5, x + w + 0.7, y + h + 0.9, 0.01, 'rgba(54, 44, 30, 0.16)');

    switch (item.kind) {
      case 'READING_TABLE':
        this.drawReadingTableSet(ctx, w2s, item, unitPx);
        break;
      case 'BOOKSHELF':
        this.drawBookshelfUnit(ctx, w2s, item, unitPx);
        break;
      case 'LIBRARIAN_DESK':
        this.drawCurvedLibrarianDesk(ctx, w2s, item, unitPx, passportIssued, elapsedSec);
        break;
      case 'DECORATION_BOARD':
        this.drawNov20FloralStage(ctx, w2s, item, unitPx);
        break;
      case 'FSTAR_CORNER':
        this.drawFStarCornerShowcase(ctx, w2s, item, unitPx);
        break;
      case 'PIANO':
        this.drawLobbyPiano(ctx, w2s, item, unitPx);
        break;
    }
  }

  private drawReadingTableSet(
    ctx: CanvasRenderingContext2D,
    w2s: (x: number, y: number, z?: number) => ScreenPoint,
    item: FloorFurnitureItem,
    unitPx: number,
  ) {
    const { x, y, w, h } = item.rect;

    // Two cozy sky-blue & white chairs positioned along the right & top/bottom edges of each reading table
    this.drawChair(ctx, w2s, x + w - 1.4, y + h * 0.28, '#3b96d9', unitPx);
    this.drawChair(ctx, w2s, x + w - 1.4, y + h * 0.72, '#f5f7fa', unitPx);

    // Wooden legs
    this.drawIsoBox(ctx, w2s, x + 0.7, y + 0.8, 0.55, 0.55, 2.3, {
      top: '#d4b083',
      front: '#bc9465',
      side: '#a37c4f',
      stroke: '#8b673f',
    });
    this.drawIsoBox(ctx, w2s, x + w - 2.2, y + h - 1.4, 0.55, 0.55, 2.3, {
      top: '#d4b083',
      front: '#bc9465',
      side: '#a37c4f',
      stroke: '#8b673f',
    });

    // Warm hand-painted ivory-oak tabletop
    this.drawIsoBox(ctx, w2s, x + 0.3, y + 0.5, w - 1.6, h - 1.0, 0.55, {
      top: '#fffcf6',
      front: '#ebd9bd',
      side: '#dcc5a2',
      stroke: '#b59a74',
    }, 2.3);

    // Open illustrated book + tiny cup on tabletop
    this.fillQuad(ctx, w2s, x + 1.5, y + 3.2, x + 3.6, y + 5.8, 2.9, '#fefaf0');
    this.fillQuad(ctx, w2s, x + 1.6, y + 3.3, x + 2.5, y + 5.6, 2.94, '#e0f2fe');
    this.fillQuad(ctx, w2s, x + 2.7, y + 3.3, x + 3.5, y + 5.6, 2.94, '#fef3c7');

    // Subtle tabletop number label ("Bàn 1".."Bàn 4") painted neatly on corner
    const lbl = w2s(x + 2.6, y + h - 2.3, 2.95);
    ctx.save();
    ctx.fillStyle = '#7c5b34';
    ctx.font = `700 ${Math.max(8, Math.round(unitPx * 0.52))}px 'Plus Jakarta Sans', sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(`Bàn ${item.order ?? ''}`, lbl.x, lbl.y);
    ctx.restore();
  }

  private drawChair(
    ctx: CanvasRenderingContext2D,
    w2s: (x: number, y: number, z?: number) => ScreenPoint,
    cx: number,
    cy: number,
    color: string,
    unitPx: number,
  ) {
    this.drawIsoBox(ctx, w2s, cx - 0.9, cy - 0.9, 1.8, 1.8, 0.4, {
      top: color,
      front: '#94a3b8',
      side: '#64748b',
      stroke: '#475569',
    }, 1.35);
    // Chair backrest
    this.drawIsoBox(ctx, w2s, cx + 0.55, cy - 0.9, 0.38, 1.8, 1.5, {
      top: color,
      front: color,
      side: '#64748b',
      stroke: '#475569',
    }, 1.75);
    void unitPx;
  }

  private drawBookshelfUnit(
    ctx: CanvasRenderingContext2D,
    w2s: (x: number, y: number, z?: number) => ScreenPoint,
    item: FloorFurnitureItem,
    unitPx: number,
  ) {
    const { x, y, w, h } = item.rect;
    const zH = item.height;

    // White cabinet body with vibrant FPT orange outer trim frame
    this.drawIsoBox(ctx, w2s, x, y, w, h, zH, {
      top: '#fffdf9',
      front: '#f7f2e8',
      side: '#ece4d5',
      stroke: '#f26f1d',
      lineWidth: Math.max(1.8, unitPx * 0.14),
    });

    // Orange top & bottom accent cap strip
    this.drawIsoBox(ctx, w2s, x - 0.08, y - 0.08, w + 0.16, h + 0.16, 0.42, {
      top: '#f47b25',
      front: '#e05f12',
      side: '#c9500b',
      stroke: '#b54508',
    }, zH - 0.2);

    // Map hand-painted colorful bookshelf books atlas onto visible vertical shelf face!
    if (this.art.bookshelf) {
      if (item.orientation === 'HORIZONTAL') {
        // Bookshelf 2 & 1: wide south-facing front face (x..x+w, y+h)
        const tl = w2s(x + 0.35, y + h + 0.04, zH - 0.55);
        const tr = w2s(x + w - 0.35, y + h + 0.04, zH - 0.55);
        const bl = w2s(x + 0.35, y + h + 0.04, 0.45);
        this.drawImageInParallelogram(
          ctx,
          this.art.bookshelf,
          this.art.bookshelf.width * 0.36,
          this.art.bookshelf.height * 0.1,
          this.art.bookshelf.width * 0.58,
          this.art.bookshelf.height * 0.82,
          tl,
          tr,
          bl,
        );
      } else {
        // Bookshelf 4 & 3 (VERTICAL): long east-facing side face (x+w, y..y+h)
        const tl = w2s(x + w + 0.04, y + 0.4, zH - 0.55);
        const tr = w2s(x + w + 0.04, y + h - 0.4, zH - 0.55);
        const bl = w2s(x + w + 0.04, y + 0.4, 0.45);
        this.drawImageInParallelogram(
          ctx,
          this.art.bookshelf,
          this.art.bookshelf.width * 0.36,
          this.art.bookshelf.height * 0.1,
          this.art.bookshelf.width * 0.58,
          this.art.bookshelf.height * 0.82,
          tl,
          tr,
          bl,
        );
      }
    }

    // Small decorative plant pot sitting on top of bookshelf
    this.drawPottedPlant(ctx, w2s, x + w * 0.25, y + h * 0.5, 0.58, unitPx, zH + 0.2);

    // Crisp circular FPT orange shelf number badge ("1", "2", "3", "4")
    if (item.numberLabel) {
      const badgePt = w2s(x + w * 0.72, y + h * 0.5, zH + 0.65);
      const r = Math.max(8, unitPx * 0.62);
      ctx.save();
      ctx.fillStyle = '#f26f1d';
      ctx.strokeStyle = '#fff9f0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(badgePt.x, badgePt.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = `800 ${Math.max(10, Math.round(r * 1.15))}px 'Plus Jakarta Sans', sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(item.numberLabel, badgePt.x, badgePt.y + 0.5);
      ctx.restore();
    }
  }

  private drawCurvedLibrarianDesk(
    ctx: CanvasRenderingContext2D,
    w2s: (x: number, y: number, z?: number) => ScreenPoint,
    item: FloorFurnitureItem,
    unitPx: number,
    passportIssued: boolean,
    elapsedSec: number,
  ) {
    const { x, y, w, h } = item.rect;
    const zH = Math.min(item.height, 3.6);

    // L-shaped / curved white & coral-orange FPT School Huế INFORMATION reception counter
    // Front curved reception wing facing North into the library (Y = y..y+4.6)
    this.drawIsoBox(ctx, w2s, x, y, w, 4.6, zH, {
      top: '#ffffff',
      front: '#f8f4ec',
      side: '#ece5d8',
      stroke: '#d6c6ad',
    });
    // Right side wrap wing (X = x+w-4.2..x+w, Y = y..y+h)
    this.drawIsoBox(ctx, w2s, x + w - 4.2, y, 4.2, h, zH, {
      top: '#ffffff',
      front: '#f5efe3',
      side: '#e7dece',
      stroke: '#d6c6ad',
    });

    // Iconic recessed coral-orange curved front arch panel on counter front
    this.drawWallFaceQuad(ctx, w2s, x + 2.2, y + 4.65, x + w - 5.2, y + 4.65, 0.25, zH - 0.75, '#f26f1d');

    // Crisp "INFORMATION" counter sign painted cleanly on the coral-orange front band (zero overlap with Passport!)
    const signPt = w2s(x + w * 0.42, y + 4.72, zH * 0.44);
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${Math.max(8, Math.round(unitPx * 0.56))}px 'Plus Jakarta Sans', sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('INFORMATION', signPt.x, signPt.y);
    ctx.restore();

    // Laptop, printer & book stack on the white reception counter top
    this.drawIsoBox(ctx, w2s, x + 3.0, y + 1.1, 2.8, 2.0, 1.3, {
      top: '#334155',
      front: '#1e293b',
      side: '#475569',
      stroke: '#0f172a',
    }, zH);
    this.drawIsoBox(ctx, w2s, x + 11.2, y + 1.2, 2.6, 2.2, 0.9, {
      top: '#e2e8f0',
      front: '#475569',
      side: '#334155',
      stroke: '#1e293b',
    }, zH);

    // Waiting glowing Golden Heritage Passport prop on counter until student receives it!
    if (!passportIssued) {
      const pp = w2s(x + 8.0, y + 2.1, zH + 0.45 + Math.sin(elapsedSec * 3.2) * 0.18);
      ctx.save();
      ctx.fillStyle = 'rgba(245, 158, 11, 0.28)';
      ctx.beginPath();
      ctx.arc(pp.x, pp.y, unitPx * 0.95, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7a1c1c';
      ctx.strokeStyle = '#f0cb75';
      ctx.lineWidth = 2;
      ctx.fillRect(pp.x - unitPx * 0.48, pp.y - unitPx * 0.6, unitPx * 0.96, unitPx * 1.2);
      ctx.strokeRect(pp.x - unitPx * 0.48, pp.y - unitPx * 0.6, unitPx * 0.96, unitPx * 1.2);
      ctx.restore();
    }
  }

  private drawNov20FloralStage(
    ctx: CanvasRenderingContext2D,
    w2s: (x: number, y: number, z?: number) => ScreenPoint,
    item: FloorFurnitureItem,
    unitPx: number,
  ) {
    const { x, y, w, h } = item.rect;

    // Warm stepped floral stage plinth in upper Main Lobby (standalone decoration — NOT a portal!)
    this.drawIsoBox(ctx, w2s, x, y + 5.5, w, h - 5.5, 1.3, {
      top: '#f7e9d3',
      front: '#d99a5b',
      side: '#c28144',
      stroke: '#9f642c',
    });

    // Main decorative backdrop wall frame
    this.drawIsoBox(ctx, w2s, x + 1.0, y + 0.6, w - 2.0, 4.4, item.height, {
      top: '#fbf2e0',
      front: '#f5e1c0',
      side: '#e3c79b',
      stroke: '#c48f48',
    });

    // Affine-mapped hand-painted central 20/11 floral arch artwork (cropped cleanly to arch centerpiece!)
    if (this.art.nov20) {
      const tl = w2s(x + 1.5, y + 5.08, item.height - 0.5);
      const tr = w2s(x + w - 1.5, y + 5.08, item.height - 0.5);
      const bl = w2s(x + 1.5, y + 5.08, 1.2);
      this.drawImageInParallelogram(
        ctx,
        this.art.nov20,
        this.art.nov20.width * 0.23,
        this.art.nov20.height * 0.04,
        this.art.nov20.width * 0.49,
        this.art.nov20.height * 0.72,
        tl,
        tr,
        bl,
      );
    }

    // Lush hand-painted floral planter accents flanking the 20/11 stage
    this.drawPottedPlant(ctx, w2s, x + 2.6, y + h - 2.0, 1.05, unitPx, 1.3);
    this.drawPottedPlant(ctx, w2s, x + w - 2.6, y + h - 2.0, 1.05, unitPx, 1.3);
  }

  private drawFStarCornerShowcase(
    ctx: CanvasRenderingContext2D,
    w2s: (x: number, y: number, z?: number) => ScreenPoint,
    item: FloorFurnitureItem,
    unitPx: number,
  ) {
    const { x, y, w, h } = item.rect;

    // Vibrant orange-framed galaxy wall at upper-left OUTSIDE Library
    this.drawIsoBox(ctx, w2s, x, y, w, 3.2, item.height, {
      top: '#f26f1d',
      front: '#1e1b4b',
      side: '#d95d12',
      stroke: '#c24c0a',
    });

    // Map our hand-painted F-STAR CORNER galaxy & trophy wall art cleanly onto the south elevation!
    if (this.art.fstar) {
      const tl = w2s(x + 0.5, y + 3.28, item.height - 0.4);
      const tr = w2s(x + w - 0.5, y + 3.28, item.height - 0.4);
      const bl = w2s(x + 0.5, y + 3.28, 0.4);
      this.drawImageInParallelogram(
        ctx,
        this.art.fstar,
        0,
        0,
        this.art.fstar.width,
        this.art.fstar.height,
        tl,
        tr,
        bl,
      );
    }

    // Iconic 3-color trophy display cabinets (Blue, Coral Red, Leaf Green) protruding along the base
    const segW = (w - 1.2) / 3;
    const cabinetColors: Array<[string, string, string]> = [
      ['#2589dc', '#1970bd', '#135a9a'],
      ['#ef4444', '#dc2626', '#b91c1c'],
      ['#4fb031', '#3d9123', '#2e7319'],
    ];
    for (let i = 0; i < 3; i++) {
      const cx = x + 0.6 + i * segW;
      const [top, front, side] = cabinetColors[i];
      this.drawIsoBox(ctx, w2s, cx, y + 3.2, segW - 0.25, h - 4.0, 3.1, {
        top,
        front,
        side,
        stroke: '#1e293b',
      });
    }
    void unitPx;
  }

  private drawLobbyPiano(
    ctx: CanvasRenderingContext2D,
    w2s: (x: number, y: number, z?: number) => ScreenPoint,
    item: FloorFurnitureItem,
    unitPx: number,
  ) {
    const { x, y, w, h } = item.rect;
    // Warm mahogany upright piano along East lobby wall
    this.drawIsoBox(ctx, w2s, x + 1.2, y, w - 1.2, h, item.height, {
      top: '#6e3d24',
      front: '#542c18',
      side: '#432212',
      stroke: '#2e160a',
    });
    // Ivory piano keyboard ledge
    this.drawIsoBox(ctx, w2s, x, y + 1.2, 2.0, h - 2.4, 1.1, {
      top: '#fdfcf9',
      front: '#432212',
      side: '#2e160a',
      stroke: '#2e160a',
    }, 2.4);
    void unitPx;
  }

  private drawPlanterBox(
    ctx: CanvasRenderingContext2D,
    w2s: (x: number, y: number, z?: number) => ScreenPoint,
    x: number,
    y: number,
    w: number,
    h: number,
    unitPx: number,
  ) {
    this.drawIsoBox(ctx, w2s, x, y, w, h, 1.8, {
      top: '#8c6239',
      front: '#f5efe4',
      side: '#dfd5c3',
      stroke: '#b5a68e',
    });
    this.drawPottedPlant(ctx, w2s, x + w * 0.3, y + h * 0.5, 1.1, unitPx, 1.6);
    this.drawPottedPlant(ctx, w2s, x + w * 0.72, y + h * 0.5, 0.95, unitPx, 1.6);
  }

  private drawPottedPlant(
    ctx: CanvasRenderingContext2D,
    w2s: (x: number, y: number, z?: number) => ScreenPoint,
    x: number,
    y: number,
    scale: number,
    unitPx: number,
    baseZ = 0,
  ) {
    const p = w2s(x, y, baseZ);
    const r = unitPx * 0.78 * scale;
    ctx.save();
    // Soft ground shadow
    if (baseZ === 0) {
      ctx.fillStyle = 'rgba(42, 36, 26, 0.18)';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + r * 0.15, r * 1.15, r * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Ceramic cream pot
    ctx.fillStyle = '#efe5d4';
    ctx.strokeStyle = '#b49e80';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(p.x - r * 0.55, p.y - r * 0.95, r * 1.1, r * 0.95, r * 0.22);
    ctx.fill();
    ctx.stroke();

    // Layered hand-painted leafy canopy
    const leaves: Array<[number, number, number, string]> = [
      [-0.45, -1.35, 0.65, '#3b8c42'],
      [0.45, -1.3, 0.62, '#2f7a37'],
      [0, -1.8, 0.72, '#4ea352'],
      [-0.18, -1.55, 0.45, '#6cc067'],
    ];
    for (const [lx, ly, lr, col] of leaves) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(p.x + lx * r, p.y + ly * r, lr * r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // ===========================================================================
  // ARTICULATED HAND-PAINTED 2.5D ISOMETRIC CHARACTERS & ROBOT DẤU
  // ===========================================================================

  private drawIsoCharacter(
    ctx: CanvasRenderingContext2D,
    w2s: (x: number, y: number, z?: number) => ScreenPoint,
    actor: IsoPlayerRenderState & { isAdult: boolean; isPlayer: boolean },
    unitPx: number,
  ) {
    const foot = w2s(actor.pos.x, actor.pos.y, 0);
    // Calibrated proportion: ~9-11% viewport height at zoom 1.0, shorter than glass doorway, adults slightly taller (§18)
    const scale = (actor.isAdult ? 1.14 : 1.0) * (unitPx / 14.2);
    const s = 22 * scale; // unit height reference (~22px per unit -> ~62-72px tall character at 1.0x zoom)

    const isWalking = actor.animState === 'WALK';
    const isSitting = actor.animState === 'SIT_READ';
    const isWaving = actor.animState === 'WAVE';
    const isTalking = actor.animState === 'TALK';
    const isHoldingBook = actor.animState === 'HOLD_BOOK' || isSitting;

    const stride = isWalking ? Math.sin(actor.animPhase * 9.5) : 0;
    const bob = isWalking
      ? Math.abs(Math.sin(actor.animPhase * 9.5)) * s * 0.12
      : Math.sin(actor.animPhase * 2.4) * s * 0.03;

    const facingBack = actor.facing === 'N' || actor.facing === 'NW' || actor.facing === 'NE';
    const dirX =
      actor.facing === 'E' || actor.facing === 'NE' || actor.facing === 'SE'
        ? 1
        : actor.facing === 'W' || actor.facing === 'NW' || actor.facing === 'SW'
          ? -1
          : 0;

    ctx.save();

    // 1. Contact shadow grounded cleanly on the floor
    ctx.fillStyle = actor.isPlayer ? 'rgba(30, 56, 46, 0.26)' : 'rgba(42, 34, 24, 0.22)';
    ctx.beginPath();
    ctx.ellipse(foot.x, foot.y, s * 0.52, s * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soft golden floor ring around Player for instant visual clarity in crowded library
    if (actor.isPlayer) {
      ctx.strokeStyle = 'rgba(229, 162, 55, 0.72)';
      ctx.lineWidth = Math.max(1.6, scale * 1.8);
      ctx.beginPath();
      ctx.ellipse(foot.x, foot.y, s * 0.64, s * 0.32, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    const hipY = foot.y - (isSitting ? s * 0.72 : s * 1.05) - bob;
    const torsoTopY = hipY - s * 0.92;
    const headCenterY = torsoTopY - s * 0.48;

    // 2. Legs & White Sneakers
    if (isSitting) {
      ctx.fillStyle = actor.pantsColor;
      ctx.strokeStyle = '#1f2937';
      ctx.lineWidth = 1.2 * scale;
      ctx.beginPath();
      ctx.roundRect(foot.x - s * 0.32, hipY - s * 0.05, s * 0.64, s * 0.46, s * 0.14);
      ctx.fill();
      ctx.stroke();
      // White sneakers resting neatly near chair legs
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(foot.x - s * 0.18, foot.y - s * 0.08, s * 0.17, s * 0.1, 0, 0, Math.PI * 2);
      ctx.ellipse(foot.x + s * 0.18, foot.y - s * 0.08, s * 0.17, s * 0.1, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const leftLegY = foot.y - Math.max(0, stride) * s * 0.16;
      const rightLegY = foot.y - Math.max(0, -stride) * s * 0.16;
      const leftLegX = foot.x - s * 0.16 + stride * s * 0.14;
      const rightLegX = foot.x + s * 0.16 - stride * s * 0.14;

      ctx.strokeStyle = actor.pantsColor;
      ctx.lineWidth = s * 0.24;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(foot.x - s * 0.15, hipY + s * 0.05);
      ctx.lineTo(leftLegX, leftLegY - s * 0.1);
      ctx.moveTo(foot.x + s * 0.15, hipY + s * 0.05);
      ctx.lineTo(rightLegX, rightLegY - s * 0.1);
      ctx.stroke();

      // White sneakers
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.1 * scale;
      for (const [sx, sy] of [
        [leftLegX, leftLegY - s * 0.06],
        [rightLegX, rightLegY - s * 0.06],
      ]) {
        ctx.beginPath();
        ctx.ellipse(sx + dirX * s * 0.04, sy, s * 0.17, s * 0.1, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // 3. Orange Backpack (when facing away or side profile)
    if (actor.hasBackpack && !facingBack && dirX !== 0) {
      ctx.fillStyle = '#ea6c18';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.2 * scale;
      ctx.beginPath();
      ctx.roundRect(
        foot.x - dirX * s * 0.36 - s * 0.14,
        torsoTopY + s * 0.12,
        s * 0.3,
        s * 0.65,
        s * 0.1,
      );
      ctx.fill();
      ctx.stroke();
    }

    // 4. Torso (FPT Polo Shirt with Signature Orange Collar & Sleeve Trim!)
    ctx.fillStyle = actor.shirtColor;
    ctx.strokeStyle = '#33281d';
    ctx.lineWidth = 1.25 * scale;
    ctx.beginPath();
    ctx.roundRect(foot.x - s * 0.36, torsoTopY, s * 0.72, s * 0.96, s * 0.24);
    ctx.fill();
    ctx.stroke();

    // Signature orange collar trim
    ctx.fillStyle = actor.shirtColor === '#f26f1d' ? '#fff7ed' : '#f26f1d';
    ctx.beginPath();
    ctx.ellipse(foot.x, torsoTopY + s * 0.08, s * 0.22, s * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();

    // Camera strap accent on player
    if (actor.hasCamera && !facingBack) {
      ctx.fillStyle = '#334155';
      ctx.fillRect(foot.x - s * 0.11, torsoTopY + s * 0.42, s * 0.22, s * 0.16);
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.arc(foot.x, torsoTopY + s * 0.5, s * 0.05, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Arms (Walking swing, waving, talking, or holding open book)
    ctx.strokeStyle = actor.skinColor;
    ctx.lineWidth = s * 0.17;
    ctx.lineCap = 'round';
    const leftArmSwing = isWaving
      ? -s * 0.65 + Math.sin(actor.animPhase * 9) * s * 0.14
      : isTalking
        ? -s * 0.2 + Math.sin(actor.animPhase * 6) * s * 0.1
        : stride * s * 0.24;
    const rightArmSwing = -stride * s * 0.24;

    ctx.beginPath();
    ctx.moveTo(foot.x - s * 0.36, torsoTopY + s * 0.2);
    ctx.lineTo(
      foot.x - s * (isWaving ? 0.58 : 0.44),
      torsoTopY + s * 0.65 + leftArmSwing,
    );
    ctx.moveTo(foot.x + s * 0.36, torsoTopY + s * 0.2);
    ctx.lineTo(
      foot.x + s * 0.44,
      torsoTopY + s * 0.65 + (isHoldingBook ? -s * 0.18 : rightArmSwing),
    );
    ctx.stroke();

    // Open book held in hands for seated readers & bookshelf browsers
    if (isHoldingBook && !facingBack) {
      const pageFlutter = Math.sin(actor.animPhase * 2.5) * s * 0.03;
      ctx.fillStyle = '#284e40';
      ctx.fillRect(foot.x - s * 0.26, torsoTopY + s * 0.46 + pageFlutter, s * 0.52, s * 0.34);
      ctx.fillStyle = '#fffdf7';
      ctx.fillRect(foot.x - s * 0.22, torsoTopY + s * 0.49 + pageFlutter, s * 0.44, s * 0.28);
    }

    // Backpack drawn over back when facing North
    if (actor.hasBackpack && facingBack) {
      ctx.fillStyle = '#ea6c18';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.2 * scale;
      ctx.beginPath();
      ctx.roundRect(foot.x - s * 0.28, torsoTopY + s * 0.14, s * 0.56, s * 0.68, s * 0.14);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(foot.x - s * 0.24, torsoTopY + s * 0.62, s * 0.48, s * 0.18);
    }

    // 6. Head & Hand-Painted Hair Silhouette
    const headR = s * 0.48;
    ctx.fillStyle = actor.skinColor;
    ctx.strokeStyle = '#4a3525';
    ctx.lineWidth = 1.2 * scale;
    ctx.beginPath();
    ctx.arc(foot.x, headCenterY, headR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Hair cap & side fringe
    ctx.fillStyle = actor.hairColor;
    ctx.beginPath();
    if (facingBack) {
      ctx.arc(foot.x, headCenterY - headR * 0.05, headR * 1.06, 0, Math.PI * 2);
    } else {
      ctx.arc(foot.x, headCenterY - headR * 0.14, headR * 1.05, Math.PI * 0.98, Math.PI * 2.02);
      ctx.lineTo(foot.x + headR * 1.02, headCenterY - headR * 0.05);
      ctx.quadraticCurveTo(foot.x, headCenterY - headR * 0.38, foot.x - headR * 1.02, headCenterY - headR * 0.05);
      ctx.closePath();
    }
    ctx.fill();

    // Female ponytail / long hair lock
    if (actor.gender === 'FEMALE') {
      ctx.fillStyle = actor.hairColor;
      ctx.beginPath();
      ctx.ellipse(
        foot.x - dirX * headR * 0.45,
        headCenterY + headR * 0.45,
        headR * 0.34,
        headR * 0.52,
        0,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }

    // Expressive eyes, smile & optional glasses when not facing away
    if (!facingBack) {
      const eyeOffsetX = dirX * headR * 0.16;
      const eyeY = headCenterY + headR * 0.08;
      ctx.fillStyle = '#231810';
      if (actor.isBlinking) {
        ctx.fillRect(foot.x + eyeOffsetX - headR * 0.42, eyeY, headR * 0.24, 1.5 * scale);
        ctx.fillRect(foot.x + eyeOffsetX + headR * 0.18, eyeY, headR * 0.24, 1.5 * scale);
      } else {
        ctx.beginPath();
        ctx.arc(foot.x + eyeOffsetX - headR * 0.28, eyeY, headR * 0.11, 0, Math.PI * 2);
        ctx.arc(foot.x + eyeOffsetX + headR * 0.28, eyeY, headR * 0.11, 0, Math.PI * 2);
        ctx.fill();
      }
      if (actor.hasGlasses) {
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1.2 * scale;
        ctx.beginPath();
        ctx.arc(foot.x + eyeOffsetX - headR * 0.28, eyeY, headR * 0.22, 0, Math.PI * 2);
        ctx.arc(foot.x + eyeOffsetX + headR * 0.28, eyeY, headR * 0.22, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Warm gentle smile
      ctx.strokeStyle = '#9c523c';
      ctx.lineWidth = 1.3 * scale;
      ctx.beginPath();
      ctx.arc(foot.x + eyeOffsetX, headCenterY + headR * 0.28, headR * 0.2, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }

    // 7. Clean subtle name tag ONLY for Player, Teacher, and Librarian (zero clutter on student NPCs!)
    if (actor.displayName) {
      const tagY = headCenterY - headR - 10 * scale;
      ctx.font = `700 ${Math.max(10, Math.round(11 * scale))}px 'Plus Jakarta Sans', sans-serif`;
      const tw = ctx.measureText(actor.displayName).width + 12;
      ctx.fillStyle = actor.isPlayer ? 'rgba(31, 61, 50, 0.88)' : 'rgba(251, 247, 238, 0.92)';
      ctx.strokeStyle = actor.isPlayer ? '#e5a237' : '#d6b36b';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(foot.x - tw / 2, tagY - 9, tw, 18, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = actor.isPlayer ? '#f8f1dd' : '#284e40';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(actor.displayName, foot.x, tagY);
    }

    ctx.restore();
  }

  private drawRobotDau(
    ctx: CanvasRenderingContext2D,
    w2s: (x: number, y: number, z?: number) => ScreenPoint,
    pos: FloorPoint,
    elapsedSec: number,
    unitPx: number,
  ) {
    const hoverZ = 2.6 + Math.sin(elapsedSec * 3.1) * 0.35;
    const shadow = w2s(pos.x, pos.y, 0);
    const body = w2s(pos.x, pos.y, hoverZ);
    const r = unitPx * 0.72;

    ctx.save();
    ctx.fillStyle = 'rgba(32, 60, 50, 0.16)';
    ctx.beginPath();
    ctx.ellipse(shadow.x, shadow.y, r * 0.75, r * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();

    // White ceramic spherical body + emerald heritage collar
    ctx.fillStyle = '#fbfaf7';
    ctx.strokeStyle = '#3c4c47';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(body.x, body.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Dark glass visor + glowing friendly turquoise eyes
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(body.x - r * 0.68, body.y - r * 0.38, r * 1.36, r * 0.66, r * 0.3);
    ctx.fill();
    ctx.fillStyle = '#5eead4';
    ctx.beginPath();
    ctx.arc(body.x - r * 0.25, body.y - r * 0.05, r * 0.14, 0, Math.PI * 2);
    ctx.arc(body.x + r * 0.25, body.y - r * 0.05, r * 0.14, 0, Math.PI * 2);
    ctx.fill();

    // Golden heritage halo ring above Robot DẤU
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = Math.max(1.8, r * 0.16);
    ctx.beginPath();
    ctx.ellipse(body.x, body.y - r * 1.15, r * 0.72, r * 0.24, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  private drawFlyingPassportArc(
    ctx: CanvasRenderingContext2D,
    w2s: (x: number, y: number, z?: number) => ScreenPoint,
    from: FloorPoint,
    to: FloorPoint,
    progress: number,
    unitPx: number,
  ) {
    const ease = 1 - Math.pow(1 - Math.min(1, Math.max(0, progress)), 3);
    const x = from.x + (to.x - from.x) * ease;
    const y = from.y + (to.y - from.y) * ease;
    const z = 4.5 + Math.sin(progress * Math.PI) * 5.2;
    const p = w2s(x, y, z);

    ctx.save();
    ctx.fillStyle = 'rgba(245, 158, 11, 0.36)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, unitPx * 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.translate(p.x, p.y);
    ctx.rotate(progress * Math.PI * 2);
    ctx.fillStyle = '#7a1c1c';
    ctx.strokeStyle = '#f0cb75';
    ctx.lineWidth = 2.5;
    ctx.fillRect(-unitPx * 0.75, -unitPx * 0.95, unitPx * 1.5, unitPx * 1.9);
    ctx.strokeRect(-unitPx * 0.75, -unitPx * 0.95, unitPx * 1.5, unitPx * 1.9);
    ctx.restore();
  }

  private drawCutawayCeilingAccents(
    ctx: CanvasRenderingContext2D,
    w2s: (x: number, y: number, z?: number) => ScreenPoint,
    unitPx: number,
  ) {
    // Open-roof architectural signature hints at ceiling edge (NEVER obscures playable floor!)
    ctx.save();
    ctx.globalAlpha = 0.55;

    // Subtle FPT red/white/grey ceiling accent beams at the very top edge of Main Lobby (Y = 10..16)
    const beamColors = ['#e04f43', '#ffffff', '#7b8794', '#f26f1d', '#ffffff', '#7b8794'];
    for (let i = 0; i < beamColors.length; i++) {
      const bx = 46 + i * 8.4;
      const a = w2s(bx, 9.6, 12.6);
      const b = w2s(bx, 17.5, 12.6);
      ctx.strokeStyle = beamColors[i];
      ctx.lineWidth = Math.max(2.5, unitPx * 0.24);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ===========================================================================
  // LOW-LEVEL ISOMETRIC PRIMITIVE & AFFINE TEXTURE PROJECTION HELPERS
  // ===========================================================================

  private traceQuadPath(
    ctx: CanvasRenderingContext2D,
    w2s: (x: number, y: number, z?: number) => ScreenPoint,
    minX: number,
    minY: number,
    maxX: number,
    maxY: number,
    z: number,
  ) {
    const a = w2s(minX, minY, z);
    const b = w2s(maxX, minY, z);
    const c = w2s(maxX, maxY, z);
    const d = w2s(minX, maxY, z);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(c.x, c.y);
    ctx.lineTo(d.x, d.y);
    ctx.closePath();
  }

  private fillQuad(
    ctx: CanvasRenderingContext2D,
    w2s: (x: number, y: number, z?: number) => ScreenPoint,
    minX: number,
    minY: number,
    maxX: number,
    maxY: number,
    z: number,
    fillStyle: string,
  ) {
    ctx.save();
    ctx.fillStyle = fillStyle;
    this.traceQuadPath(ctx, w2s, minX, minY, maxX, maxY, z);
    ctx.fill();
    ctx.restore();
  }

  private strokeQuad(
    ctx: CanvasRenderingContext2D,
    w2s: (x: number, y: number, z?: number) => ScreenPoint,
    minX: number,
    minY: number,
    maxX: number,
    maxY: number,
    z: number,
    strokeStyle: string,
    lineWidth: number,
  ) {
    ctx.save();
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    this.traceQuadPath(ctx, w2s, minX, minY, maxX, maxY, z);
    ctx.stroke();
    ctx.restore();
  }

  private drawWallFaceQuad(
    ctx: CanvasRenderingContext2D,
    w2s: (x: number, y: number, z?: number) => ScreenPoint,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    zBot: number,
    zTop: number,
    fillStyle: string,
  ) {
    const a = w2s(x1, y1, zBot);
    const b = w2s(x2, y2, zBot);
    const c = w2s(x2, y2, zTop);
    const d = w2s(x1, y1, zTop);
    ctx.save();
    ctx.fillStyle = fillStyle;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(c.x, c.y);
    ctx.lineTo(d.x, d.y);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /**
   * Renders a crisp 3-face orthographic isometric volume (Top, South Front, East Side — visible under yaw = -22°).
   */
  private drawIsoBox(
    ctx: CanvasRenderingContext2D,
    w2s: (x: number, y: number, z?: number) => ScreenPoint,
    x: number,
    y: number,
    w: number,
    h: number,
    zHeight: number,
    colors: { top: string; front: string; side: string; stroke: string; lineWidth?: number },
    baseZ = 0,
  ) {
    const zTop = baseZ + zHeight;
    const lw = colors.lineWidth ?? 1.25;

    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineWidth = lw;
    ctx.strokeStyle = colors.stroke;

    // 1. East Side Face (x + w, y..y+h) — visible because camera views from South-Southwest (yaw = -22°)
    const s1 = w2s(x + w, y, baseZ);
    const s2 = w2s(x + w, y + h, baseZ);
    const s3 = w2s(x + w, y + h, zTop);
    const s4 = w2s(x + w, y, zTop);
    ctx.fillStyle = colors.side;
    ctx.beginPath();
    ctx.moveTo(s1.x, s1.y);
    ctx.lineTo(s2.x, s2.y);
    ctx.lineTo(s3.x, s3.y);
    ctx.lineTo(s4.x, s4.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 2. South Front Face (x..x+w, y + h)
    const f1 = w2s(x, y + h, baseZ);
    const f2 = w2s(x + w, y + h, baseZ);
    const f3 = w2s(x + w, y + h, zTop);
    const f4 = w2s(x, y + h, zTop);
    ctx.fillStyle = colors.front;
    ctx.beginPath();
    ctx.moveTo(f1.x, f1.y);
    ctx.lineTo(f2.x, f2.y);
    ctx.lineTo(f3.x, f3.y);
    ctx.lineTo(f4.x, f4.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 3. Top Roof Face (x..x+w, y..y+h, zTop)
    const t1 = w2s(x, y, zTop);
    const t2 = w2s(x + w, y, zTop);
    const t3 = w2s(x + w, y + h, zTop);
    const t4 = w2s(x, y + h, zTop);
    ctx.fillStyle = colors.top;
    ctx.beginPath();
    ctx.moveTo(t1.x, t1.y);
    ctx.lineTo(t2.x, t2.y);
    ctx.lineTo(t3.x, t3.y);
    ctx.lineTo(t4.x, t4.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  /**
   * Maps a rectangular crop of a hand-painted image onto ANY orthographic isometric parallelogram
   * defined by top-left (`pTL`), top-right (`pTR`), and bottom-left (`pBL`) screen points!
   */
  private drawImageInParallelogram(
    ctx: CanvasRenderingContext2D,
    img: HTMLImageElement,
    sx: number,
    sy: number,
    sw: number,
    sh: number,
    pTL: ScreenPoint,
    pTR: ScreenPoint,
    pBL: ScreenPoint,
  ) {
    const ux = pTR.x - pTL.x;
    const uy = pTR.y - pTL.y;
    const vx = pBL.x - pTL.x;
    const vy = pBL.y - pTL.y;
    if (Math.hypot(ux, uy) < 1 || Math.hypot(vx, vy) < 1) return;

    ctx.save();
    ctx.transform(ux / sw, uy / sw, vx / sh, vy / sh, pTL.x, pTL.y);
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
    ctx.restore();
  }
}
