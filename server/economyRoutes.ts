import { Router, type Request, type Response } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { authenticateBearerRequest, type AuthContext } from './authRoutes.ts';
import { getStudentCharacterByUserId } from './characterRoutes.ts';
import { recordAdminAuditLog } from './db.ts';
import { extractClientIp } from './security.ts';
import {
  adminAdjustUserBalance,
  buyHue03VendingDrink,
  claimHue03FreeTicket,
  consumeHue03Drink,
  createShopCatalogItem,
  DEFAULT_ECONOMY_REWARDS,
  ensureEconomySchema,
  equipHue03Hat,
  equipShopItemOnCharacter,
  getAdminEconomyOverview,
  getHue03TourState,
  getRewardConfigList,
  getShopCatalogFromDb,
  getSideQuestsForUser,
  getTeacherEconomyOverview,
  getTransportCostMap,
  getTransportFareList,
  getUserWalletSnapshot,
  grantEconomyReward,
  refundFailedTransportOnce,
  rentHue03AoDai,
  returnHue03AoDai,
  spendHeritageCoins,
  submitSideQuestAnswer,
  toggleSideQuestEnabled,
  updateRewardConfigEntry,
  updateShopCatalogItem,
  updateTransportFareEntry,
  type EconomyRewardEventType,
} from './economyService.ts';

const VALID_REWARD_EVENTS = new Set<string>(Object.keys(DEFAULT_ECONOMY_REWARDS));

export function createEconomyRouter(db: DatabaseSync): Router {
  ensureEconomySchema(db);
  const router = Router();

  const requireAuth = (req: Request, res: Response): AuthContext | null => {
    const auth = authenticateBearerRequest(db, req);
    if (!auth.ok) {
      res.status(auth.status).json({ ok: false, code: auth.code, message: auth.message });
      return null;
    }
    return auth.context;
  };

  const requireSuperAdmin = (req: Request, res: Response): AuthContext | null => {
    const auth = requireAuth(req, res);
    if (!auth) return null;
    if (auth.user.role !== 'SUPER_ADMIN') {
      res.status(403).json({
        ok: false,
        code: 'FORBIDDEN_ADMIN_ONLY',
        message: 'Chỉ quản trị viên mới được phép thay đổi cấu hình kinh tế di sản.',
      });
      return null;
    }
    return auth;
  };

  const requireTeacherOrAdmin = (req: Request, res: Response): AuthContext | null => {
    const auth = requireAuth(req, res);
    if (!auth) return null;
    if (auth.user.role !== 'TEACHER' && auth.user.role !== 'SUPER_ADMIN') {
      res.status(403).json({
        ok: false,
        code: 'FORBIDDEN_ROLE',
        message: 'Chỉ giáo viên hoặc quản trị viên mới có thể xem tổng quan này.',
      });
      return null;
    }
    return auth;
  };

  /** GET /api/economy/wallet — Authenticated user's persisted Điểm Di sản, Xu Di sản, stamps, inventory & history */
  router.get('/wallet', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const wallet = getUserWalletSnapshot(db, auth.user.id);
    const transportCosts = getTransportCostMap(db);
    const transportFares = getTransportFareList(db);
    const rewardConfig = getRewardConfigList(db);
    res.json({ ok: true, wallet, transportCosts, transportFares, rewardConfig });
  });

  /** GET /api/economy/shop — Unified Heritage Shop catalog with owned & equipped status */
  router.get('/shop', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const includeAll = String(req.query.includeAll ?? '') === 'true';
    const wallet = getUserWalletSnapshot(db, auth.user.id);
    const character = getStudentCharacterByUserId(db, auth.user.id);
    const ownedSet = new Set(wallet.ownedItemIds);
    const equippedOutfit = character?.outfitId ?? 'uniform_default';
    const equippedAccessories = new Set(character?.accessoryIds ?? []);

    const items = getShopCatalogFromDb(db, { includeHidden: includeAll, includeDisabled: false }).map((item) => {
      const owned = item.itemId === 'shop_uniform_default' || ownedSet.has(item.itemId);
      const equipped =
        item.equipSlot === 'OUTFIT'
          ? Boolean(item.avatarCosmeticId && item.avatarCosmeticId === equippedOutfit)
          : item.equipSlot === 'ACCESSORY'
            ? Boolean(item.avatarCosmeticId && equippedAccessories.has(item.avatarCosmeticId))
            : false;
      return {
        ...item,
        owned,
        equipped,
      };
    });

    res.json({
      ok: true,
      heritageCoins: wallet.heritageCoins,
      heritagePoints: wallet.heritagePoints,
      character,
      items,
    });
  });

  /** POST /api/economy/reward — Server-verified idempotent reward grant by unique txId */
  router.post('/reward', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;

    const txId = String(req.body?.txId ?? '').trim();
    const eventType = String(req.body?.eventType ?? '').trim().toUpperCase();
    const customReason = req.body?.reason ? String(req.body.reason).trim().slice(0, 120) : undefined;

    if (!txId || txId.length < 4 || !VALID_REWARD_EVENTS.has(eventType)) {
      res.status(400).json({ ok: false, message: 'Thiếu mã giao dịch hoặc loại sự kiện thưởng không hợp lệ.' });
      return;
    }

    const result = grantEconomyReward(db, {
      userId: auth.user.id,
      txId,
      eventType: eventType as EconomyRewardEventType,
      customReason,
    });
    res.json(result);
  });

  /** POST /api/economy/purchase — Atomic single-deduction Xu spend for shop item or transport ticket */
  router.post('/purchase', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;

    const txId = String(req.body?.txId ?? req.body?.idempotencyKey ?? '').trim();
    const kind = String(req.body?.kind ?? '').toUpperCase();
    if (!txId || (kind !== 'SHOP_ITEM' && kind !== 'TRANSPORT_TICKET')) {
      res.status(400).json({ ok: false, message: 'Yêu cầu thanh toán không hợp lệ.' });
      return;
    }

    const result = spendHeritageCoins(db, {
      userId: auth.user.id,
      txId,
      kind,
      itemId: req.body?.itemId ? String(req.body.itemId) : undefined,
      transportMode: req.body?.transportMode ? String(req.body.transportMode) : undefined,
      stationId: req.body?.stationId ? String(req.body.stationId) : undefined,
    });

    if (!result.ok) {
      res.status(result.status).json({ ok: false, code: result.code, message: result.message });
      return;
    }
    res.json(result);
  });

  /** POST /api/economy/equip — Equip or unequip an owned shop outfit/accessory on persisted character */
  router.post('/equip', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;

    const itemId = String(req.body?.itemId ?? '').trim();
    const equip = req.body?.equip !== false;
    if (!itemId) {
      res.status(400).json({ ok: false, message: 'Thiếu mã vật phẩm cần trang bị.' });
      return;
    }

    const result = equipShopItemOnCharacter(db, { userId: auth.user.id, itemId, equip });
    if (!result.ok) {
      res.status(result.status).json({ ok: false, code: result.code, message: result.message });
      return;
    }
    res.json(result);
  });

  /** POST /api/economy/refund — Single refund for a system-failed transport trip */
  router.post('/refund', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const originalTxId = String(req.body?.originalTxId ?? '').trim();
    if (!originalTxId) {
      res.status(400).json({ ok: false, message: 'Thiếu mã giao dịch cần hoàn xu.' });
      return;
    }
    const result = refundFailedTransportOnce(db, auth.user.id, originalTxId);
    res.json(result);
  });

  // ============================================================================
  // EDUCATIONAL SIDE QUESTS (V12.0 §10)
  // ============================================================================
  router.get('/side-quests', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const quests = getSideQuestsForUser(db, auth.user.id, false);
    const wallet = getUserWalletSnapshot(db, auth.user.id);
    res.json({ ok: true, quests, wallet });
  });

  router.post('/side-quests/:questId/submit', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const questId = String(req.params.questId ?? '').trim();
    const selectedIndex = Number(req.body?.selectedIndex);
    if (!questId || !Number.isInteger(selectedIndex)) {
      res.status(400).json({ ok: false, message: 'Thiếu mã nhiệm vụ phụ hoặc đáp án chọn.' });
      return;
    }
    const result = submitSideQuestAnswer(db, {
      userId: auth.user.id,
      questId,
      selectedIndex,
    });
    if (!result.ok) {
      res.status(result.status).json({ ok: false, message: result.message });
      return;
    }
    res.json(result);
  });

  // ============================================================================
  // ADMIN ECONOMY DASHBOARD API (SUPER_ADMIN ONLY — V12.0 §12)
  // ============================================================================
  router.get('/admin/overview', (req: Request, res: Response) => {
    const auth = requireSuperAdmin(req, res);
    if (!auth) return;
    res.json({ ok: true, ...getAdminEconomyOverview(db) });
  });

  router.put('/admin/rewards', (req: Request, res: Response) => {
    const auth = requireSuperAdmin(req, res);
    if (!auth) return;
    const eventType = String(req.body?.eventType ?? '').trim().toUpperCase();
    if (!VALID_REWARD_EVENTS.has(eventType)) {
      res.status(400).json({ ok: false, message: 'Loại sự kiện thưởng không hợp lệ.' });
      return;
    }
    const points = Number(req.body?.points ?? 0);
    const coins = Number(req.body?.coins ?? 0);
    const dailyCap =
      req.body?.dailyCap === '' || req.body?.dailyCap === null || req.body?.dailyCap === undefined
        ? null
        : Number(req.body.dailyCap);

    const updated = updateRewardConfigEntry(db, {
      eventType: eventType as EconomyRewardEventType,
      points,
      coins,
      dailyCap,
    });

    recordAdminAuditLog(db, {
      actorUserId: auth.user.id,
      actorDisplayName: auth.user.display_name,
      actionType: 'ECONOMY_REWARD_UPDATED',
      summary: `Cập nhật mức thưởng ${eventType}: ${updated.points} điểm, ${updated.coins} xu`,
      details: updated as unknown as Record<string, unknown>,
      ipAddress: extractClientIp(req),
    });

    res.json({ ok: true, reward: updated });
  });

  router.put('/admin/fares', (req: Request, res: Response) => {
    const auth = requireSuperAdmin(req, res);
    if (!auth) return;
    const modeKey = String(req.body?.modeKey ?? '').trim().toUpperCase();
    const coinCost = Number(req.body?.coinCost ?? 0);
    const enabled = req.body?.enabled !== false;
    const updated = updateTransportFareEntry(db, { modeKey, coinCost, enabled });
    if (!updated) {
      res.status(404).json({ ok: false, message: 'Không tìm thấy phương tiện cần cập nhật.' });
      return;
    }

    recordAdminAuditLog(db, {
      actorUserId: auth.user.id,
      actorDisplayName: auth.user.display_name,
      actionType: 'ECONOMY_FARE_UPDATED',
      summary: `Cập nhật giá vé ${updated.modeKey}: ${updated.coinCost} xu (${updated.enabled ? 'Đang bật' : 'Tạm tắt'})`,
      details: updated as unknown as Record<string, unknown>,
      ipAddress: extractClientIp(req),
    });

    res.json({ ok: true, fare: updated });
  });

  router.post('/admin/shop', (req: Request, res: Response) => {
    const auth = requireSuperAdmin(req, res);
    if (!auth) return;
    const category = String(req.body?.category ?? 'SOUVENIR').trim().toUpperCase();
    if (!['OUTFIT', 'ACCESSORY', 'SOUVENIR', 'VEHICLE'].includes(category)) {
      res.status(400).json({ ok: false, message: 'Danh mục vật phẩm không hợp lệ.' });
      return;
    }
    const created = createShopCatalogItem(db, {
      itemId: String(req.body?.itemId ?? ''),
      name: String(req.body?.name ?? ''),
      category: category as 'OUTFIT' | 'ACCESSORY' | 'SOUVENIR' | 'VEHICLE',
      priceCoins: Number(req.body?.priceCoins ?? 0),
      description: String(req.body?.description ?? ''),
      culturalNote: req.body?.culturalNote ? String(req.body.culturalNote) : undefined,
      previewColor: req.body?.previewColor ? String(req.body.previewColor) : undefined,
    });
    if (!created.ok) {
      res.status(created.status).json({ ok: false, message: created.message });
      return;
    }
    recordAdminAuditLog(db, {
      actorUserId: auth.user.id,
      actorDisplayName: auth.user.display_name,
      actionType: 'ECONOMY_SHOP_ITEM_CREATED',
      summary: `Thêm vật phẩm cửa hàng: ${created.item?.name} (${created.item?.priceCoins} xu)`,
      details: (created.item ?? {}) as unknown as Record<string, unknown>,
      ipAddress: extractClientIp(req),
    });
    res.status(201).json(created);
  });

  router.put('/admin/shop/:itemId', (req: Request, res: Response) => {
    const auth = requireSuperAdmin(req, res);
    if (!auth) return;
    const itemId = String(req.params.itemId ?? '').trim();
    const updated = updateShopCatalogItem(db, itemId, {
      name: req.body?.name !== undefined ? String(req.body.name) : undefined,
      priceCoins: req.body?.priceCoins !== undefined ? Number(req.body.priceCoins) : undefined,
      description: req.body?.description !== undefined ? String(req.body.description) : undefined,
      culturalNote: req.body?.culturalNote !== undefined ? String(req.body.culturalNote) : undefined,
      enabled: req.body?.enabled !== undefined ? Boolean(req.body.enabled) : undefined,
    });
    if (!updated) {
      res.status(404).json({ ok: false, message: 'Không tìm thấy vật phẩm trong danh mục.' });
      return;
    }
    recordAdminAuditLog(db, {
      actorUserId: auth.user.id,
      actorDisplayName: auth.user.display_name,
      actionType: 'ECONOMY_SHOP_ITEM_UPDATED',
      summary: `Cập nhật vật phẩm ${updated.name}: ${updated.priceCoins} xu (${updated.enabled ? 'Hiển thị' : 'Đã ẩn'})`,
      details: updated as unknown as Record<string, unknown>,
      ipAddress: extractClientIp(req),
    });
    res.json({ ok: true, item: updated });
  });

  router.put('/admin/side-quests/:questId', (req: Request, res: Response) => {
    const auth = requireSuperAdmin(req, res);
    if (!auth) return;
    const questId = String(req.params.questId ?? '').trim();
    const enabled = Boolean(req.body?.enabled);
    const updated = toggleSideQuestEnabled(db, questId, enabled);
    if (!updated) {
      res.status(404).json({ ok: false, message: 'Không tìm thấy nhiệm vụ phụ.' });
      return;
    }
    recordAdminAuditLog(db, {
      actorUserId: auth.user.id,
      actorDisplayName: auth.user.display_name,
      actionType: 'ECONOMY_SIDE_QUEST_TOGGLED',
      summary: `${enabled ? 'Bật' : 'Tắt'} nhiệm vụ phụ ${questId}`,
      details: { questId, enabled },
      ipAddress: extractClientIp(req),
    });
    res.json({ ok: true, questId, enabled });
  });

  router.post('/admin/adjust-balance', (req: Request, res: Response) => {
    const auth = requireSuperAdmin(req, res);
    if (!auth) return;
    const targetUserId = String(req.body?.targetUserId ?? '').trim();
    const coinsDelta = Number(req.body?.coinsDelta ?? 0);
    const reason = String(req.body?.reason ?? '');
    const result = adminAdjustUserBalance(db, {
      actorUserId: auth.user.id,
      actorDisplayName: auth.user.display_name,
      targetUserId,
      coinsDelta,
      reason,
      ipAddress: extractClientIp(req),
    });
    if (!result.ok) {
      res.status(result.status).json({ ok: false, message: result.message });
      return;
    }
    res.json(result);
  });

  // ============================================================================
  // TEACHER READ-ONLY ECONOMY SUMMARY (V12.0 §12)
  // ============================================================================
  router.get('/teacher/overview', (req: Request, res: Response) => {
    const auth = requireTeacherOrAdmin(req, res);
    if (!auth) return;
    res.json({
      ok: true,
      ...getTeacherEconomyOverview(db, { id: auth.user.id, role: auth.user.role }),
    });
  });

  // ============================================================================
  // PATCH V15.1 — ĐẠI NỘI HUẾ TOUR SERVICES (Shared Wallet, Idempotent SQLite)
  // ============================================================================
  router.get('/hue03/tour-state', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    res.json({
      ok: true,
      tourState: getHue03TourState(db, auth.user.id),
      wallet: getUserWalletSnapshot(db, auth.user.id),
      catalog: getShopCatalogFromDb(db, { includeHidden: true, includeDisabled: false }).filter((i) =>
        ['CONICAL_HAT', 'AO_DAI_RENTAL', 'DRINK', 'TICKET'].includes(i.category),
      ),
    });
  });

  router.post('/hue03/claim-ticket', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    res.json(claimHue03FreeTicket(db, auth.user.id));
  });

  router.post('/hue03/rent-aodai', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const txId = String(req.body?.txId ?? '').trim();
    const itemId = String(req.body?.itemId ?? '').trim();
    const originalOutfitId = String(req.body?.originalOutfitId ?? 'uniform_default').trim();
    if (!txId || !itemId) {
      res.status(400).json({ ok: false, message: 'Thiếu mã giao dịch hoặc mẫu áo dài.' });
      return;
    }
    const result = rentHue03AoDai(db, { userId: auth.user.id, txId, itemId, originalOutfitId });
    if (!result.ok) {
      res.status(result.status).json({ ok: false, code: result.code, message: result.message });
      return;
    }
    res.json(result);
  });

  router.post('/hue03/return-aodai', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    res.json(returnHue03AoDai(db, auth.user.id));
  });

  router.post('/hue03/equip-hat', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const hatItemId = req.body?.hatItemId ? String(req.body.hatItemId).trim() : null;
    const result = equipHue03Hat(db, auth.user.id, hatItemId);
    if (!result.ok) {
      res.status(result.status).json({ ok: false, message: result.message });
      return;
    }
    res.json(result);
  });

  router.post('/hue03/buy-drink', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const txId = String(req.body?.txId ?? '').trim();
    const itemId = String(req.body?.itemId ?? '').trim();
    if (!txId || !itemId) {
      res.status(400).json({ ok: false, message: 'Thiếu mã giao dịch hoặc loại đồ uống.' });
      return;
    }
    const result = buyHue03VendingDrink(db, { userId: auth.user.id, txId, itemId });
    if (!result.ok) {
      res.status(result.status).json({ ok: false, code: result.code, message: result.message });
      return;
    }
    res.json(result);
  });

  router.post('/hue03/use-drink', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const itemId = String(req.body?.itemId ?? '').trim();
    const result = consumeHue03Drink(db, auth.user.id, itemId);
    if (!result.ok) {
      res.status(result.status).json({ ok: false, message: result.message });
      return;
    }
    res.json(result);
  });

  return router;
}