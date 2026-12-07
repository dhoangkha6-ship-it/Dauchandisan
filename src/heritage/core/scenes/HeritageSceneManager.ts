import type {
  SceneDefinition,
  StationDefinition,
} from '../../shared/types/heritageGameplay.types';
import { GameplayEventBus, createEventId } from '../gameplay/GameplayEventBus';

/**
 * Phase 09 §09 & §41: Configuration-Driven Heritage Scene Manager.
 * Loads one station & one active scene on demand (never loads all 8 stations simultaneously),
 * manages asset preloading/disposal hooks, and validates passport/entry conditions.
 */
export class HeritageSceneManager {
  private readonly stations = new Map<string, StationDefinition>();
  private readonly loadedAssetUrls = new Set<string>();
  private activeStationId: string | null = null;
  private activeSceneId: string | null = null;
  private readonly eventBus: GameplayEventBus;

  constructor(eventBus: GameplayEventBus) {
    this.eventBus = eventBus;
  }

  public registerStation(definition: StationDefinition): void {
    this.stations.set(definition.stationId, definition);
  }

  public getStation(stationId: string): StationDefinition | null {
    return this.stations.get(stationId) ?? null;
  }

  public listRegisteredStations(): StationDefinition[] {
    return Array.from(this.stations.values());
  }

  public enterStation(
    stationId: string,
    options: { passportIssued: boolean; targetSceneId?: string },
  ): { ok: true; station: StationDefinition; scene: SceneDefinition } | { ok: false; reason: string } {
    const station = this.stations.get(stationId);
    if (!station) {
      return { ok: false, reason: 'STATION_NOT_FOUND' };
    }
    if (station.availabilityStatus === 'CONTENT_PENDING') {
      return { ok: false, reason: 'CONTENT_REQUIRED' };
    }

    const sceneId = options.targetSceneId ?? station.entrySceneId;
    const scene = station.scenes[sceneId];
    if (!scene) {
      return { ok: false, reason: 'SCENE_NOT_FOUND' };
    }
    if (scene.entryConditions.requiresPassport && !options.passportIssued) {
      return { ok: false, reason: 'PASSPORT_REQUIRED' };
    }

    this.activeStationId = station.stationId;
    this.activeSceneId = scene.sceneId;
    this.preloadSceneAssets(scene);

    this.eventBus.emit({
      eventId: createEventId(`station-enter-${station.stationId}`),
      type: 'STATION_ENTERED',
      stationId: station.stationId,
      sceneId: scene.sceneId,
      source: 'HeritageSceneManager',
      payload: { stationNumber: station.stationNumber, isSandbox: station.availabilityStatus === 'SANDBOX_INTERNAL' },
    });

    this.eventBus.emit({
      eventId: createEventId(`scene-load-${scene.sceneId}`),
      type: 'SCENE_LOADED',
      stationId: station.stationId,
      sceneId: scene.sceneId,
      source: 'HeritageSceneManager',
      payload: { sceneId: scene.sceneId, renderMode: scene.renderMode },
    });

    return { ok: true, station, scene };
  }

  public transitionToScene(
    sceneId: string,
    passportIssued: boolean,
  ): { ok: true; scene: SceneDefinition } | { ok: false; reason: string } {
    if (!this.activeStationId) {
      return { ok: false, reason: 'NO_ACTIVE_STATION' };
    }
    const station = this.stations.get(this.activeStationId);
    if (!station) return { ok: false, reason: 'STATION_NOT_FOUND' };
    const nextScene = station.scenes[sceneId];
    if (!nextScene) return { ok: false, reason: 'SCENE_NOT_FOUND' };
    if (nextScene.entryConditions.requiresPassport && !passportIssued) {
      return { ok: false, reason: 'PASSPORT_REQUIRED' };
    }

    this.activeSceneId = nextScene.sceneId;
    this.preloadSceneAssets(nextScene);

    this.eventBus.emit({
      eventId: createEventId(`scene-load-${nextScene.sceneId}`),
      type: 'SCENE_LOADED',
      stationId: station.stationId,
      sceneId: nextScene.sceneId,
      source: 'HeritageSceneManager',
      payload: { sceneId: nextScene.sceneId, renderMode: nextScene.renderMode },
    });

    return { ok: true, scene: nextScene };
  }

  public getActiveContext(): { stationId: string | null; sceneId: string | null } {
    return { stationId: this.activeStationId, sceneId: this.activeSceneId };
  }

  public preloadSceneAssets(scene: SceneDefinition): void {
    if (typeof window === 'undefined') return;
    const urls = [scene.environmentAssetPath, ...scene.requiredAssets].filter(Boolean);
    for (const url of urls) {
      if (this.loadedAssetUrls.has(url)) continue;
      this.loadedAssetUrls.add(url);
      if (/\.(png|webp|jpg|jpeg)$/i.test(url)) {
        const img = new window.Image();
        img.decoding = 'async';
        img.src = url;
      }
    }
  }

  public unloadActiveStation(): void {
    this.activeStationId = null;
    this.activeSceneId = null;
  }
}
