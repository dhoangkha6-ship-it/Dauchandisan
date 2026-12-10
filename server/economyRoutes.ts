import { Router, type Request, type Response } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { authenticateBearerRequest, type AuthContext } from './authRoutes.ts';
import {
  buyHue03VendingDrink,
  claimHue03FreeTicket,
  consumeHue03Drink,
  DEFAULT_ECONOMY_REWARDS,
  ensureEconomySchema,
  equipHue03Hat,
  getHue03TourState,
  getUserWalletSnapshot,
  grantEconomyReward,
  HERITAGE_SHOP_CATALOG,
  refundFailedTransportOnce,
  rentHue03AoDai,
  returnHue03AoDai,
  spendHeritageCoins,
  TRANSPORT_COIN_COSTS,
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

  /** GET /api/economy/wallet — Authenticated user's persisted Điểm Di sản, Xu Di sản, inventory & history */
  router.get('/wallet', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const wallet = getUserWalletSnapshot(db, auth.user.id);
    res.json({ ok: true, wallet, transportCosts: TRANSPORT_COIN_COSTS });
  });

  /** GET /api/economy/shop — Cosmetic & souvenir shop catalog with owned status */
  router.get('/shop', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const wallet = getUserWalletSnapshot(db, auth.user.id);
    const ownedSet = new Set(wallet.ownedItemIds);
    res.json({
      ok: true,
      heritageCoins: wallet.heritageCoins,
      items: HERITAGE_SHOP_CATALOG.map((item) => ({
        ...item,
        owned: ownedSet.has(item.itemId),
      })),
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

    const txId = String(req.body?.txId ?? '').trim();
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
    });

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
  // PATCH V15.1 — ĐẠI NỘI HUẾ TOUR SERVICES (Shared Wallet, Idempotent SQLite)
  // ============================================================================
  router.get('/hue03/tour-state', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    res.json({
      ok: true,
      tourState: getHue03TourState(db, auth.user.id),
      wallet: getUserWalletSnapshot(db, auth.user.id),
      catalog: HERITAGE_SHOP_CATALOG.filter((i) =>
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