import type { Response } from 'express';

export interface PublicAvatarProfile {
  gender: 'MALE' | 'FEMALE';
  outfitId: string;
  hairStyleId: string;
  hairColorId: string;
  skinToneId: string;
  accessoryIds: string[];
}

export interface RoomPlayerPresence {
  playerId: string;
  nickname: string;
  avatarProfile: PublicAvatarProfile;
  roomId: string;
  schoolId: string;
  x: number;
  y: number;
  direction: 'FRONT' | 'BACK' | 'LEFT' | 'RIGHT';
  animState: 'IDLE' | 'WALK';
  online: boolean;
  timestamp: number;
}

export interface OverheadChatBubbleEvent {
  messageId: string;
  senderId: string;
  roomId: string;
  text: string;
  durationMs: number;
  createdAt: string;
}

interface SseClient {
  userId: string;
  roomId: string;
  schoolId: string;
  res: Response;
  connectedAt: number;
}

/**
 * Master Prompt V9.0 §12 — Real In-Memory Multiplayer Presence & SSE Realtime Hub.
 * - Real multi-session presence synchronized per roomId & schoolId (never fake NPCs!).
 * - Deduplicates by userId so disconnect/reconnect NEVER creates duplicate player sprites.
 * - Rate-limits movement broadcasts and never writes footsteps to SQLite.
 */
export class MultiplayerHub {
  private readonly rooms = new Map<string, Map<string, RoomPlayerPresence>>();
  private readonly clients = new Map<string, SseClient>(); // keyed by userId (deduped)
  private readonly lastMoveMs = new Map<string, number>();

  private writeEvent(res: Response, event: string, data: unknown): void {
    try {
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    } catch {
      // Stream already closed; cleanup runs via close handler
    }
  }

  public joinRoom(presence: RoomPlayerPresence): RoomPlayerPresence[] {
    // Remove user from any previous room so they never appear in two rooms at once
    this.leaveAllRooms(presence.playerId, presence.roomId);

    let roomMap = this.rooms.get(presence.roomId);
    if (!roomMap) {
      roomMap = new Map();
      this.rooms.set(presence.roomId, roomMap);
    }

    const updated: RoomPlayerPresence = {
      ...presence,
      x: Math.max(4, Math.min(96, Number(presence.x) || 50)),
      y: Math.max(12, Math.min(92, Number(presence.y) || 74)),
      online: true,
      timestamp: Date.now(),
    };
    roomMap.set(presence.playerId, updated);

    this.broadcastToRoom(presence.roomId, presence.schoolId, 'PLAYER_JOIN', updated, presence.playerId);
    return this.getRoomPlayers(presence.roomId, presence.schoolId);
  }

  public updatePosition(
    userId: string,
    roomId: string,
    x: number,
    y: number,
    direction: RoomPlayerPresence['direction'],
    animState: RoomPlayerPresence['animState'],
  ): RoomPlayerPresence | null {
    const now = Date.now();
    const prev = this.lastMoveMs.get(userId) ?? 0;
    if (now - prev < 50) {
      // Rate-limit movement sync to max 20 Hz
      return this.rooms.get(roomId)?.get(userId) ?? null;
    }
    this.lastMoveMs.set(userId, now);

    const roomMap = this.rooms.get(roomId);
    const existing = roomMap?.get(userId);
    if (!existing) return null;

    const updated: RoomPlayerPresence = {
      ...existing,
      x: Math.max(4, Math.min(96, Number(x) || existing.x)),
      y: Math.max(12, Math.min(92, Number(y) || existing.y)),
      direction: direction || existing.direction,
      animState: animState || 'IDLE',
      online: true,
      timestamp: now,
    };
    roomMap!.set(userId, updated);

    this.broadcastToRoom(roomId, existing.schoolId, 'PLAYER_MOVE', updated, userId);
    return updated;
  }

  public leaveAllRooms(userId: string, exceptRoomId?: string): void {
    for (const [roomId, roomMap] of this.rooms.entries()) {
      if (exceptRoomId && roomId === exceptRoomId) continue;
      const existing = roomMap.get(userId);
      if (existing) {
        roomMap.delete(userId);
        this.broadcastToRoom(roomId, existing.schoolId, 'PLAYER_LEAVE', {
          playerId: userId,
          roomId,
          timestamp: Date.now(),
        });
        if (roomMap.size === 0) {
          this.rooms.delete(roomId);
        }
      }
    }
  }

  public getRoomPlayers(roomId: string, schoolId: string): RoomPlayerPresence[] {
    const roomMap = this.rooms.get(roomId);
    if (!roomMap) return [];
    const list: RoomPlayerPresence[] = [];
    for (const p of roomMap.values()) {
      if (p.schoolId === schoolId && p.online) {
        list.push(p);
      }
    }
    return list;
  }

  public getUserCurrentRoom(userId: string): string | null {
    for (const [roomId, roomMap] of this.rooms.entries()) {
      if (roomMap.has(userId)) return roomId;
    }
    return null;
  }

  public isUserOnline(userId: string): boolean {
    return this.clients.has(userId) || this.getUserCurrentRoom(userId) !== null;
  }

  public subscribeSse(userId: string, roomId: string, schoolId: string, res: Response): void {
    // Close any stale SSE stream for this userId to guarantee zero duplicates on reconnect
    const existing = this.clients.get(userId);
    if (existing && existing.res !== res) {
      try {
        existing.res.end();
      } catch {
        // ignore
      }
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const client: SseClient = { userId, roomId, schoolId, res, connectedAt: Date.now() };
    this.clients.set(userId, client);

    this.writeEvent(res, 'ROOM_SNAPSHOT', {
      roomId,
      players: this.getRoomPlayers(roomId, schoolId),
      serverTime: Date.now(),
    });

    const heartbeat = setInterval(() => {
      try {
        res.write(`: ping ${Date.now()}\n\n`);
      } catch {
        clearInterval(heartbeat);
      }
    }, 20_000);

    res.on('close', () => {
      clearInterval(heartbeat);
      const current = this.clients.get(userId);
      if (current && current.res === res) {
        this.clients.delete(userId);
        this.leaveAllRooms(userId);
      }
    });
  }

  public broadcastToRoom(
    roomId: string,
    schoolId: string,
    event: string,
    payload: unknown,
    excludeUserId?: string,
  ): void {
    for (const client of this.clients.values()) {
      if (client.roomId === roomId && client.schoolId === schoolId && client.userId !== excludeUserId) {
        this.writeEvent(client.res, event, payload);
      }
    }
  }

  public sendToUser(userId: string, event: string, payload: unknown): boolean {
    const client = this.clients.get(userId);
    if (!client) return false;
    this.writeEvent(client.res, event, payload);
    return true;
  }

  /**
   * V9.0 §16 — Overhead Chat Bubble delivery strictly to authorized recipient(s) in the SAME room.
   * Never broadcasts private friend messages to other players in the room.
   */
  public emitOverheadBubble(recipientUserIds: string[], bubble: OverheadChatBubbleEvent): number {
    let delivered = 0;
    for (const uid of recipientUserIds) {
      const client = this.clients.get(uid);
      if (client && client.roomId === bubble.roomId) {
        this.writeEvent(client.res, 'CHAT_BUBBLE', bubble);
        delivered += 1;
      }
    }
    return delivered;
  }
}

export const multiplayerHub = new MultiplayerHub();
