import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import { createApiApp } from '../../server/app.ts';
import { createDatabase } from '../../server/db.ts';
import { generateId, generateSessionToken, hashPassword, hashToken } from '../../server/security.ts';

async function startServer() {
  const db = createDatabase(':memory:');
  const app = createApiApp(db, { loginMaxAttempts: 50, registerMaxAttempts: 50 });
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const addr = server.address();
  if (!addr || typeof addr === 'string') throw new Error('Port bind failed');
  return {
    db,
    baseUrl: `http://127.0.0.1:${addr.port}`,
    close: async () => {
      await new Promise<void>((resolve) => server.close(() => resolve()));
      db.close();
    },
  };
}

async function reqJson(baseUrl: string, p: string, method = 'GET', body?: unknown, token?: string) {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${p}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, data: await res.json() };
}

test('PATCH V15.1 E2E (Scenarios 1–14): HUE-03 Hats, 7 Áo dài rentals/return, Free Ticket, Vending Drinks, Insufficient Coins & Reload Persistence', async () => {
  const srv = await startServer();
  try {
    const nowIso = new Date().toISOString();
    const userId = generateId('usr');
    const token = generateSessionToken();
    srv.db
      .prepare(
        `INSERT INTO users (id, login_identifier, email, display_name, password_hash, role, account_status, character_created, school_intro_completed, passport_received, created_at, updated_at)
         VALUES (?, 'hue03_tour_stu', 'hue03_tour@fpt.edu.vn', 'Trần Gia Hân', ?, 'STUDENT', 'ACTIVE', 1, 1, 1, ?, ?)`,
      )
      .run(userId, hashPassword('Student@2027'), nowIso, nowIso);
    srv.db
      .prepare(`INSERT INTO sessions (id, user_id, token_hash, role, expires_at, created_at) VALUES (?, ?, ?, 'STUDENT', ?, ?)`)
      .run(generateId('ses'), userId, hashToken(token), new Date(Date.now() + 3600_000).toISOString(), nowIso);

    // Initial state: 200 Xu welcome balance, 3 hats, 7 áo dài, 3 drinks, 1 free ticket
    const init = await reqJson(srv.baseUrl, '/api/economy/hue03/tour-state', 'GET', undefined, token);
    assert.equal(init.status, 200);
    assert.equal(init.data.wallet.heritageCoins, 200);
    const catalog = init.data.catalog as Array<{ category: string; itemId: string; priceCoins: number }>;
    assert.equal(catalog.filter((c) => c.category === 'CONICAL_HAT').length, 3);
    assert.equal(catalog.filter((c) => c.category === 'AO_DAI_RENTAL').length, 7);
    assert.equal(catalog.filter((c) => c.category === 'DRINK').length, 3);

    // Scenario 3: Buy & equip Nón bài thơ (40 xu) -> 160 xu
    const buyHat = await reqJson(
      srv.baseUrl,
      '/api/economy/purchase',
      'POST',
      { txId: 'v151_hat_1', kind: 'SHOP_ITEM', itemId: 'hat_non_bai_tho' },
      token,
    );
    assert.equal(buyHat.status, 200);
    assert.equal(buyHat.data.wallet.heritageCoins, 160);

    const equipHat = await reqJson(
      srv.baseUrl,
      '/api/economy/hue03/equip-hat',
      'POST',
      { hatItemId: 'hat_non_bai_tho' },
      token,
    );
    assert.equal(equipHat.status, 200);
    assert.equal(equipHat.data.tourState.equippedHatId, 'hat_non_bai_tho');

    // Scenario 4 & 5: Rent Áo dài tím Huế (50 xu) -> 110 xu, idempotent on double-click
    const rent1 = await reqJson(
      srv.baseUrl,
      '/api/economy/hue03/rent-aodai',
      'POST',
      { txId: 'v151_rent_1', itemId: 'aodai_tim_hue', originalOutfitId: 'uniform_default' },
      token,
    );
    assert.equal(rent1.status, 200);
    assert.equal(rent1.data.wallet.heritageCoins, 110);
    assert.equal(rent1.data.tourState.rentedAoDaiId, 'aodai_tim_hue');
    assert.equal(rent1.data.tourState.originalOutfitId, 'uniform_default');

    const rentDup = await reqJson(
      srv.baseUrl,
      '/api/economy/hue03/rent-aodai',
      'POST',
      { txId: 'v151_rent_1', itemId: 'aodai_tim_hue', originalOutfitId: 'uniform_default' },
      token,
    );
    assert.equal(rentDup.status, 200);
    assert.equal(rentDup.data.wallet.heritageCoins, 110, 'Duplicate txId must never double-deduct Xu');

    // Scenario 7: Claim Free Learning Ticket (0 xu) once
    const t1 = await reqJson(srv.baseUrl, '/api/economy/hue03/claim-ticket', 'POST', {}, token);
    assert.equal(t1.status, 200);
    assert.equal(t1.data.alreadyClaimed, false);
    assert.equal(t1.data.tourState.ticketClaimed, true);
    assert.equal(t1.data.wallet.heritageCoins, 110);

    const t2 = await reqJson(srv.baseUrl, '/api/economy/hue03/claim-ticket', 'POST', {}, token);
    assert.equal(t2.data.alreadyClaimed, true);

    // Scenario 8: Buy vending machine drink (Nước trái cây 15 xu) -> 95 xu & drink it
    const drinkBuy = await reqJson(
      srv.baseUrl,
      '/api/economy/hue03/buy-drink',
      'POST',
      { txId: 'v151_drink_1', itemId: 'drink_nuoc_trai_cay' },
      token,
    );
    assert.equal(drinkBuy.status, 200);
    assert.equal(drinkBuy.data.wallet.heritageCoins, 95);
    assert.equal(drinkBuy.data.tourState.drinks.drink_nuoc_trai_cay, 1);

    const drinkUse = await reqJson(
      srv.baseUrl,
      '/api/economy/hue03/use-drink',
      'POST',
      { itemId: 'drink_nuoc_trai_cay' },
      token,
    );
    assert.equal(drinkUse.status, 200);
    assert.equal(drinkUse.data.tourState.drinks.drink_nuoc_trai_cay, undefined);

    // Scenario 9: Insufficient coins guard (95 xu cannot buy 110 xu Nhật Bình outfit)
    const tooExpensive = await reqJson(
      srv.baseUrl,
      '/api/economy/purchase',
      'POST',
      { txId: 'v151_over_budget', kind: 'SHOP_ITEM', itemId: 'item_ao_nhat_binh_mini' },
      token,
    );
    assert.equal(tooExpensive.status, 400);
    assert.equal(tooExpensive.data.code, 'INSUFFICIENT_COINS');

    // Scenario 10: Reload persistence check (re-fetch tour-state)
    const reloaded = await reqJson(srv.baseUrl, '/api/economy/hue03/tour-state', 'GET', undefined, token);
    assert.equal(reloaded.data.wallet.heritageCoins, 95);
    assert.equal(reloaded.data.tourState.rentedAoDaiId, 'aodai_tim_hue');
    assert.equal(reloaded.data.tourState.equippedHatId, 'hat_non_bai_tho');
    assert.equal(reloaded.data.tourState.ticketClaimed, true);

    // Scenario 12: Return Áo dài -> restores original FPT uniform
    const returned = await reqJson(srv.baseUrl, '/api/economy/hue03/return-aodai', 'POST', {}, token);
    assert.equal(returned.status, 200);
    assert.equal(returned.data.restoredOutfitId, 'uniform_default');
    assert.equal(returned.data.tourState.rentedAoDaiId, null);
  } finally {
    await srv.close();
  }
});