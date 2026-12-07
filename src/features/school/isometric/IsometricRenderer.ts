import isoBookshelfAtlasUrl from '../../../assets/images/iso_bookshelf_spines_atlas_1796550514451.jpg';
import isoFstarMuralUrl from '../../../assets/images/iso_fstar_corner_mural_1796550511649.jpg';
import isoNov20FloralUrl from '../../../assets/images/iso_nov20_floral_backdrop_1796550515045.jpg';
import isoLobbyTileUrl from '../../../assets/images/iso_sunlit_lobby_tile_1796550515835.jpg';
import { useCharacterStore } from '../../../stores/characterStore';
import { useUIStore, type GraphicsQuality } from '../../../stores/uiStore';
import { getHairPalette, getSkinPalette } from '../../character/utils/characterKinematics';
import {
  drawIsometricActor,
  drawPainterlyHeritageTree,
  drawPainterlyIndoorPlant,
} from '../../character/utils/isometricActorPainter';
import {
  FLOORPLAN_FURNITURE,
  FLOORPLAN_V2,
  isFurnitureOccludingCharacter,
  type FloorFurnitureItem,
  type NearbyFloorInteraction,
} from './FloorPlanNavigation';
import {
  drawBackArchitecturalWalls,
  drawCutawayCeilingAccents,
  drawCutawaySouthWall,
  drawExteriorCampusGround,
  drawImageInParallelogram,
  drawIsoBox,
  drawLibrarySlidingGlassDoor,
  drawMainEntranceDoorAndWelcomeArch,
  drawPaintedTileGrid,
  drawRightLibraryGlassSegment,
  drawUpperGlassPartition,
  drawWallFaceQuad,
  fillQuad,
  strokeQuad,
  traceQuadPath,
  type WorldToScreenFn,
} from './IsometricArchitectureLayer';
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
  outfitId?: string;
  accessoryIds?: readonly string[];
  reducedMotion?: boolean;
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
 * High-DPI 2.5D Hand-Painted Isometric Game Map Renderer (Visual Upgrade V2.0).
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
  private currentElapsedSec = 0;
  private currentReducedMotion = false;
  private currentGraphicsQuality: GraphicsQuality = 'balanced';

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
    const uiState = useUIStore.getState();
    this.currentElapsedSec = state.elapsedSec;
    this.currentReducedMotion = Boolean(state.player.reducedMotion ?? uiState.reducedMotion);
    this.currentGraphicsQuality = uiState.graphicsQuality ?? 'balanced';

    const w2s: WorldToScreenFn = (x: number, y: number, z = 0): ScreenPoint =>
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

    drawExteriorCampusGround(ctx, w2s);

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
    drawBackArchitecturalWalls(ctx, w2s, unitPx);

    // -------------------------------------------------------------------------
    // LAYERS 03–07: Unified Ground-Anchor Isometric Depth-Sorted Draw Queue
    // (Furniture, Glass Partitions, Sliding Doors, Decorative Props, Player, Living NPCs, Robot DẤU)
    // -------------------------------------------------------------------------
    const drawables: DrawableItem[] = [];

    // 1. Solid Upper Glass Partition separating Library (Y>=38) from F-STAR CORNER (Y<=23)
    drawables.push({
      depth: computeIsoDepthKey(19.5, 36.5),
      draw: (c) => drawUpperGlassPartition(c, w2s, unitPx),
    });

    // 2. Right Library Glass Wall segments + Interactive Sliding Double Glass Door (X = 39)
    drawables.push({
      depth: computeIsoDepthKey(39, 46.5),
      draw: (c) => drawRightLibraryGlassSegment(c, w2s, 38.2, 55.5, unitPx),
    });
    drawables.push({
      depth: computeIsoDepthKey(39, 70.5),
      draw: (c) => drawLibrarySlidingGlassDoor(c, w2s, state.libraryDoorOpen, unitPx),
    });
    drawables.push({
      depth: computeIsoDepthKey(39, 93.0),
      draw: (c) => drawRightLibraryGlassSegment(c, w2s, 85.5, 99.6, unitPx),
    });

    // 3. South Entrance Facade Wall + Interactive Main Glass Entrance Door + "Welcome to FPT SCHOOLS"
    drawables.push({
      depth: computeIsoDepthKey(31, 99.8),
      draw: (c) => drawCutawaySouthWall(c, w2s, 0.5, 62.8, unitPx),
    });
    drawables.push({
      depth: computeIsoDepthKey(70, 100.0),
      draw: (c) => drawMainEntranceDoorAndWelcomeArch(c, w2s, state.mainDoorOpen, unitPx),
    });
    drawables.push({
      depth: computeIsoDepthKey(89, 99.8),
      draw: (c) => drawCutawaySouthWall(c, w2s, 77.2, 99.2, unitPx),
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

    // 6b. Painterly exterior campus trees & hedges on lawn strips flanking the entrance plaza (non-blocking)
    const exteriorTrees: Array<[number, number, number, 'BANYAN' | 'SHRUB']> = [
      [14, 108.5, 0.94, 'BANYAN'],
      [34, 111.5, 0.88, 'SHRUB'],
      [100.5, 108.5, 0.92, 'BANYAN'],
    ];
    for (const [tx, ty, tScale, variant] of exteriorTrees) {
      drawables.push({
        depth: computeIsoDepthKey(tx, ty),
        draw: (c) => {
          const p = w2s(tx, ty, 0);
          drawPainterlyHeritageTree(
            c,
            p.x,
            p.y,
            (unitPx / 14.2) * tScale,
            variant,
            this.currentElapsedSec,
            this.currentReducedMotion || this.currentGraphicsQuality === 'low',
          );
        },
      });
    }

    // 7. All Independent Living NPCs (Teacher, Librarian, 12 Students)
    for (const npc of state.npcs) {
      const depthBias =
        npc.behavior === 'SIT_READ' ? 4.8 : npc.role === 'LIBRARIAN' ? 1.8 : 0;
      drawables.push({
        depth: computeIsoDepthKey(npc.pos.x, npc.pos.y, depthBias),
        draw: (c) =>
          this.drawIsoCharacter(
            c,
            w2s,
            {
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
              outfitId: npc.outfitId,
              hasBackpack: npc.role === 'STUDENT' && npc.behavior === 'PATROL',
              hasCamera: false,
              hasGlasses: npc.hasGlasses,
              holdingPassport: false,
              roleArchetype: npc.role,
              isAdult: npc.role === 'TEACHER' || npc.role === 'LIBRARIAN',
              isPlayer: false,
            },
            unitPx,
          ),
      });
    }

    // 8. Official Player Character (persist exact saved outfit, skin, hair & accessories from CharacterStore)
    const charStore = useCharacterStore.getState();
    const resolvedPlayerSkin = charStore.appearance?.skinTone
      ? getSkinPalette(charStore.appearance.skinTone).base
      : state.player.skinColor;
    const resolvedPlayerHair = charStore.appearance?.hairColor
      ? getHairPalette(charStore.appearance.hairColor).base
      : state.player.hairColor;
    const resolvedPlayerOutfit = state.player.outfitId ?? charStore.outfitId ?? undefined;
    const resolvedPlayerAccessories =
      state.player.accessoryIds ??
      (charStore.accessories.length > 0 ? charStore.accessories : undefined);

    drawables.push({
      depth: computeIsoDepthKey(state.player.pos.x, state.player.pos.y, 0.12),
      draw: (c) =>
        this.drawIsoCharacter(
          c,
          w2s,
          {
            ...state.player,
            skinColor: resolvedPlayerSkin,
            hairColor: resolvedPlayerHair,
            outfitId: resolvedPlayerOutfit,
            accessoryIds: resolvedPlayerAccessories,
            roleArchetype: 'STUDENT',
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

    // 11. Subtle Open-Roof Cutaway Ceiling Accents
    drawCutawayCeilingAccents(ctx, w2s, unitPx);

    // 12. Subtle In-World Proximity Highlight Ring on Active Interactive Target
    if (state.nearby) {
      const anchor = FLOORPLAN_V2.interactionAnchors.find((a) => a.id === state.nearby?.id);
      if (anchor) {
        const p = w2s(anchor.pos.x, anchor.pos.y, 0.1);
        const pulse = this.currentReducedMotion ? 1 : 0.85 + Math.sin(state.elapsedSec * 4) * 0.15;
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

  private drawGroundLayers(
    ctx: CanvasRenderingContext2D,
    w2s: WorldToScreenFn,
    elapsedSec: number,
  ) {
    // 1. MAIN LOBBY FLOOR (X ∈ [39..99], Y ∈ [9.5..100]) + F-STAR UPPER HALLWAY (X ∈ [18..39], Y ∈ [10..31])
    fillQuad(ctx, w2s, 39, 9.5, 99, 100, 0, '#eae7e1');
    fillQuad(ctx, w2s, 17.5, 9.8, 39.5, 31.2, 0, '#edeae2');

    // Overlay hand-painted lobby tile texture affine-mapped across Main Lobby
    if (this.art.lobbyTile) {
      ctx.save();
      traceQuadPath(ctx, w2s, 39, 9.5, 99, 100, 0);
      ctx.clip();
      this.drawAffineTileGrid(ctx, this.art.lobbyTile, w2s, 39, 9.5, 99, 100, 15, 0.72);
      ctx.restore();

      ctx.save();
      traceQuadPath(ctx, w2s, 17.5, 9.8, 39.5, 31.2, 0);
      ctx.clip();
      this.drawAffineTileGrid(ctx, this.art.lobbyTile, w2s, 17.5, 9.8, 39.5, 31.2, 14, 0.65);
      ctx.restore();
    } else {
      drawPaintedTileGrid(ctx, w2s, 39, 10, 99, 100, 5, 'rgba(120, 126, 134, 0.22)');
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
        fillQuad(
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
    strokeQuad(ctx, w2s, 54, 50, 74, 70, 0.03, 'rgba(92, 98, 106, 0.38)', 1.5);

    // Subtle welcome carpet strip leading from Main Entrance toward Lobby & Library Door
    fillQuad(ctx, w2s, 66.5, 94.5, 73.5, 99.6, 0.03, 'rgba(242, 111, 29, 0.24)');

    // 2. LIBRARY WARM SUNLIT CREAM FLOOR (X ∈ [0.8..39], Y ∈ [38..100])
    fillQuad(ctx, w2s, 0.8, 38, 39.2, 99.5, 0, '#f7f1e3');
    if (this.art.lobbyTile) {
      ctx.save();
      traceQuadPath(ctx, w2s, 0.8, 38, 39.2, 99.5, 0);
      ctx.clip();
      this.drawAffineTileGrid(ctx, this.art.lobbyTile, w2s, 0.8, 38, 39.2, 99.5, 13, 0.24);
      ctx.restore();
    }
    drawPaintedTileGrid(ctx, w2s, 1, 38, 39, 99.5, 4.75, 'rgba(182, 164, 134, 0.26)');

    // Warm golden morning sunlight patches cast diagonally through the West Library windows
    if (this.currentGraphicsQuality !== 'low') {
      const sunDrift = this.currentReducedMotion ? 0 : Math.sin(elapsedSec * 0.35) * 0.4;
      for (const wy of [44, 60, 76, 90]) {
        fillQuad(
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
    }

    // Soft cozy reading rug under Librarian Desk & central discovery path
    fillQuad(ctx, w2s, 18.2, 66.2, 35.5, 77.5, 0.02, 'rgba(242, 178, 92, 0.14)');
    strokeQuad(ctx, w2s, 18.2, 66.2, 35.5, 77.5, 0.03, 'rgba(229, 162, 55, 0.28)', 1.2);

    // Subtle floor threshold inlay marking Library Glass Entrance (X = 39, Y ∈ [56.5..84.5])
    fillQuad(ctx, w2s, 37.8, 56.5, 40.4, 84.5, 0.04, 'rgba(229, 162, 55, 0.22)');
  }

  private drawAffineTileGrid(
    ctx: CanvasRenderingContext2D,
    img: HTMLImageElement,
    w2s: WorldToScreenFn,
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

  // ===========================================================================
  // FURNITURE & LANDMARKS (EXACT AUTHORITATIVE FLOOR PLAN POSITIONS)
  // ===========================================================================

  private drawFurnitureItem(
    ctx: CanvasRenderingContext2D,
    w2s: WorldToScreenFn,
    item: FloorFurnitureItem,
    unitPx: number,
    passportIssued: boolean,
    elapsedSec: number,
  ) {
    const { x, y, w, h } = item.rect;

    // Ground contact shadow beneath every furniture footprint
    fillQuad(ctx, w2s, x - 0.3, y + 0.5, x + w + 0.7, y + h + 0.9, 0.01, 'rgba(54, 44, 30, 0.16)');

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
    w2s: WorldToScreenFn,
    item: FloorFurnitureItem,
    unitPx: number,
  ) {
    const { x, y, w, h } = item.rect;

    this.drawChair(ctx, w2s, x + w - 1.4, y + h * 0.28, '#3b96d9', unitPx);
    this.drawChair(ctx, w2s, x + w - 1.4, y + h * 0.72, '#f5f7fa', unitPx);

    drawIsoBox(ctx, w2s, x + 0.7, y + 0.8, 0.55, 0.55, 2.3, {
      top: '#d4b083',
      front: '#bc9465',
      side: '#a37c4f',
      stroke: '#8b673f',
    });
    drawIsoBox(ctx, w2s, x + w - 2.2, y + h - 1.4, 0.55, 0.55, 2.3, {
      top: '#d4b083',
      front: '#bc9465',
      side: '#a37c4f',
      stroke: '#8b673f',
    });

    drawIsoBox(
      ctx,
      w2s,
      x + 0.3,
      y + 0.5,
      w - 1.6,
      h - 1.0,
      0.55,
      {
        top: '#fffcf6',
        front: '#ebd9bd',
        side: '#dcc5a2',
        stroke: '#b59a74',
      },
      2.3,
    );

    fillQuad(ctx, w2s, x + 1.5, y + 3.2, x + 3.6, y + 5.8, 2.9, '#fefaf0');
    fillQuad(ctx, w2s, x + 1.6, y + 3.3, x + 2.5, y + 5.6, 2.94, '#e0f2fe');
    fillQuad(ctx, w2s, x + 2.7, y + 3.3, x + 3.5, y + 5.6, 2.94, '#fef3c7');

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
    w2s: WorldToScreenFn,
    cx: number,
    cy: number,
    color: string,
    unitPx: number,
  ) {
    drawIsoBox(
      ctx,
      w2s,
      cx - 0.9,
      cy - 0.9,
      1.8,
      1.8,
      0.4,
      {
        top: color,
        front: '#94a3b8',
        side: '#64748b',
        stroke: '#475569',
      },
      1.35,
    );
    drawIsoBox(
      ctx,
      w2s,
      cx + 0.55,
      cy - 0.9,
      0.38,
      1.8,
      1.5,
      {
        top: color,
        front: color,
        side: '#64748b',
        stroke: '#475569',
      },
      1.75,
    );
    void unitPx;
  }

  private drawBookshelfUnit(
    ctx: CanvasRenderingContext2D,
    w2s: WorldToScreenFn,
    item: FloorFurnitureItem,
    unitPx: number,
  ) {
    const { x, y, w, h } = item.rect;
    const zH = item.height;

    drawIsoBox(ctx, w2s, x, y, w, h, zH, {
      top: '#fffdf9',
      front: '#f7f2e8',
      side: '#ece4d5',
      stroke: '#f26f1d',
      lineWidth: Math.max(1.8, unitPx * 0.14),
    });

    drawIsoBox(
      ctx,
      w2s,
      x - 0.08,
      y - 0.08,
      w + 0.16,
      h + 0.16,
      0.42,
      {
        top: '#f47b25',
        front: '#e05f12',
        side: '#c9500b',
        stroke: '#b54508',
      },
      zH - 0.2,
    );

    if (this.art.bookshelf) {
      if (item.orientation === 'HORIZONTAL') {
        const tl = w2s(x + 0.35, y + h + 0.04, zH - 0.55);
        const tr = w2s(x + w - 0.35, y + h + 0.04, zH - 0.55);
        const bl = w2s(x + 0.35, y + h + 0.04, 0.45);
        drawImageInParallelogram(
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
        const tl = w2s(x + w + 0.04, y + 0.4, zH - 0.55);
        const tr = w2s(x + w + 0.04, y + h - 0.4, zH - 0.55);
        const bl = w2s(x + w + 0.04, y + 0.4, 0.45);
        drawImageInParallelogram(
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

    this.drawPottedPlant(ctx, w2s, x + w * 0.25, y + h * 0.5, 0.58, unitPx, zH + 0.2);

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
    w2s: WorldToScreenFn,
    item: FloorFurnitureItem,
    unitPx: number,
    passportIssued: boolean,
    elapsedSec: number,
  ) {
    const { x, y, w, h } = item.rect;
    const zH = Math.min(item.height, 3.6);

    drawIsoBox(ctx, w2s, x, y, w, 4.6, zH, {
      top: '#ffffff',
      front: '#f8f4ec',
      side: '#ece5d8',
      stroke: '#d6c6ad',
    });
    drawIsoBox(ctx, w2s, x + w - 4.2, y, 4.2, h, zH, {
      top: '#ffffff',
      front: '#f5efe3',
      side: '#e7dece',
      stroke: '#d6c6ad',
    });

    drawWallFaceQuad(ctx, w2s, x + 2.2, y + 4.65, x + w - 5.2, y + 4.65, 0.25, zH - 0.75, '#f26f1d');

    const signPt = w2s(x + w * 0.42, y + 4.72, zH * 0.44);
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${Math.max(8, Math.round(unitPx * 0.56))}px 'Plus Jakarta Sans', sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('INFORMATION', signPt.x, signPt.y);
    ctx.restore();

    drawIsoBox(
      ctx,
      w2s,
      x + 3.0,
      y + 1.1,
      2.8,
      2.0,
      1.3,
      {
        top: '#334155',
        front: '#1e293b',
        side: '#475569',
        stroke: '#0f172a',
      },
      zH,
    );
    drawIsoBox(
      ctx,
      w2s,
      x + 11.2,
      y + 1.2,
      2.6,
      2.2,
      0.9,
      {
        top: '#e2e8f0',
        front: '#475569',
        side: '#334155',
        stroke: '#1e293b',
      },
      zH,
    );

    if (!passportIssued) {
      const floatZ = this.currentReducedMotion ? 0 : Math.sin(elapsedSec * 3.2) * 0.18;
      const pp = w2s(x + 8.0, y + 2.1, zH + 0.45 + floatZ);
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
    w2s: WorldToScreenFn,
    item: FloorFurnitureItem,
    unitPx: number,
  ) {
    const { x, y, w, h } = item.rect;

    drawIsoBox(ctx, w2s, x, y + 5.5, w, h - 5.5, 1.3, {
      top: '#f7e9d3',
      front: '#d99a5b',
      side: '#c28144',
      stroke: '#9f642c',
    });

    drawIsoBox(ctx, w2s, x + 1.0, y + 0.6, w - 2.0, 4.4, item.height, {
      top: '#fbf2e0',
      front: '#f5e1c0',
      side: '#e3c79b',
      stroke: '#c48f48',
    });

    if (this.art.nov20) {
      const tl = w2s(x + 1.5, y + 5.08, item.height - 0.5);
      const tr = w2s(x + w - 1.5, y + 5.08, item.height - 0.5);
      const bl = w2s(x + 1.5, y + 5.08, 1.2);
      drawImageInParallelogram(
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

    this.drawPottedPlant(ctx, w2s, x + 2.6, y + h - 2.0, 1.05, unitPx, 1.3);
    this.drawPottedPlant(ctx, w2s, x + w - 2.6, y + h - 2.0, 1.05, unitPx, 1.3);
  }

  private drawFStarCornerShowcase(
    ctx: CanvasRenderingContext2D,
    w2s: WorldToScreenFn,
    item: FloorFurnitureItem,
    unitPx: number,
  ) {
    const { x, y, w, h } = item.rect;

    drawIsoBox(ctx, w2s, x, y, w, 3.2, item.height, {
      top: '#f26f1d',
      front: '#1e1b4b',
      side: '#d95d12',
      stroke: '#c24c0a',
    });

    if (this.art.fstar) {
      const tl = w2s(x + 0.5, y + 3.28, item.height - 0.4);
      const tr = w2s(x + w - 0.5, y + 3.28, item.height - 0.4);
      const bl = w2s(x + 0.5, y + 3.28, 0.4);
      drawImageInParallelogram(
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

    const segW = (w - 1.2) / 3;
    const cabinetColors: Array<[string, string, string]> = [
      ['#2589dc', '#1970bd', '#135a9a'],
      ['#ef4444', '#dc2626', '#b91c1c'],
      ['#4fb031', '#3d9123', '#2e7319'],
    ];
    for (let i = 0; i < 3; i++) {
      const cx = x + 0.6 + i * segW;
      const [top, front, side] = cabinetColors[i];
      drawIsoBox(ctx, w2s, cx, y + 3.2, segW - 0.25, h - 4.0, 3.1, {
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
    w2s: WorldToScreenFn,
    item: FloorFurnitureItem,
    unitPx: number,
  ) {
    const { x, y, w, h } = item.rect;
    drawIsoBox(ctx, w2s, x + 1.2, y, w - 1.2, h, item.height, {
      top: '#6e3d24',
      front: '#542c18',
      side: '#432212',
      stroke: '#2e160a',
    });
    drawIsoBox(
      ctx,
      w2s,
      x,
      y + 1.2,
      2.0,
      h - 2.4,
      1.1,
      {
        top: '#fdfcf9',
        front: '#432212',
        side: '#2e160a',
        stroke: '#2e160a',
      },
      2.4,
    );
    void unitPx;
  }

  private drawPlanterBox(
    ctx: CanvasRenderingContext2D,
    w2s: WorldToScreenFn,
    x: number,
    y: number,
    w: number,
    h: number,
    unitPx: number,
  ) {
    drawIsoBox(ctx, w2s, x, y, w, h, 1.8, {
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
    w2s: WorldToScreenFn,
    x: number,
    y: number,
    scale: number,
    unitPx: number,
    baseZ = 0,
  ) {
    const p = w2s(x, y, baseZ);
    const r = unitPx * 0.82 * scale;
    drawPainterlyIndoorPlant(
      ctx,
      p.x,
      p.y,
      r,
      this.currentReducedMotion || this.currentGraphicsQuality === 'low' ? 0 : this.currentElapsedSec,
      baseZ === 0,
    );
  }

  // ===========================================================================
  // ARTICULATED SEMI-REALISTIC 2.5D ISOMETRIC CHARACTERS & ROBOT DẤU
  // ===========================================================================

  private drawIsoCharacter(
    ctx: CanvasRenderingContext2D,
    w2s: WorldToScreenFn,
    actor: IsoPlayerRenderState & {
      isAdult: boolean;
      isPlayer: boolean;
      roleArchetype?: 'STUDENT' | 'TEACHER' | 'LIBRARIAN';
    },
    unitPx: number,
  ) {
    const foot = w2s(actor.pos.x, actor.pos.y, 0);
    // Calibrated semi-realistic THCS (~5.6 heads) & adult (~6.2 heads) proportion fitting cleanly under doorways
    const scale = (unitPx / 14.2) * 0.94;

    drawIsometricActor(ctx, {
      footX: foot.x,
      footY: foot.y,
      scale,
      facing: actor.facing,
      animState: actor.animState,
      animPhase: actor.animPhase,
      isBlinking: actor.isBlinking,
      displayName: actor.displayName || undefined,
      gender: actor.gender,
      roleArchetype: actor.roleArchetype ?? (actor.isAdult ? 'TEACHER' : 'STUDENT'),
      isAdult: actor.isAdult,
      isPlayer: actor.isPlayer,
      skinColor: actor.skinColor,
      hairColor: actor.hairColor,
      outfitId: actor.outfitId,
      shirtColor: actor.shirtColor,
      pantsColor: actor.pantsColor,
      accessoryIds: actor.accessoryIds,
      hasBackpack: actor.hasBackpack,
      hasCamera: actor.hasCamera,
      hasGlasses: actor.hasGlasses,
      holdingPassport: actor.holdingPassport,
      reducedMotion: this.currentReducedMotion,
    });
  }

  private drawRobotDau(
    ctx: CanvasRenderingContext2D,
    w2s: WorldToScreenFn,
    pos: FloorPoint,
    elapsedSec: number,
    unitPx: number,
  ) {
    const hoverOffset = this.currentReducedMotion ? 0 : Math.sin(elapsedSec * 3.1) * 0.35;
    const hoverZ = 2.6 + hoverOffset;
    const shadow = w2s(pos.x, pos.y, 0);
    const body = w2s(pos.x, pos.y, hoverZ);
    const r = unitPx * 0.74;

    ctx.save();
    ctx.fillStyle = 'rgba(32, 60, 50, 0.16)';
    ctx.beginPath();
    ctx.ellipse(shadow.x, shadow.y, r * 0.75, r * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();

    // Directional ceramic spherical shell + emerald heritage collar
    const shellGrad = ctx.createRadialGradient(body.x - r * 0.3, body.y - r * 0.3, r * 0.15, body.x, body.y, r);
    shellGrad.addColorStop(0, '#ffffff');
    shellGrad.addColorStop(0.7, '#f1efe8');
    shellGrad.addColorStop(1, '#d4d0c5');
    ctx.fillStyle = shellGrad;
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
    w2s: WorldToScreenFn,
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
}
