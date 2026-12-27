import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {generateKeyPairSync, sign} from 'node:crypto';

test('history and credentials belong to the verified Google account across clients', async () => {
  const {privateKey, publicKey} = generateKeyPairSync('rsa', {modulusLength: 2048});
  const jwk = {...publicKey.export({format: 'jwk'}), kid: 'test', alg: 'RS256'};
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => Response.json({keys: [jwk]});
  try {
    const source = readFileSync(new URL('./steam-payments.mjs', import.meta.url), 'utf8')
      .replace("'./gis-sheets-worker.mjs'", JSON.stringify(new URL('./gis-sheets-worker.mjs', import.meta.url).href))
      .replace("import games from '../games/games.json';", 'const games = [{id: 1817190, name: "Miles Morales"}];');
    const {steamPaymentRoute} = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
    const db = new DatabaseSync(':memory:');
    db.exec(readFileSync(new URL('./steam-payments.sql', import.meta.url), 'utf8'));
    db.prepare('INSERT INTO steam_orders(id,owner,product_id,amount,status,request_id) VALUES(?,?,?,?,?,?)')
      .run('SG111111111111111111111111', '111', '1817190', 50000, 'PAID', 'test-one');
    db.prepare('INSERT INTO steam_orders(id,owner,product_id,amount,status,request_id) VALUES(?,?,?,?,?,?)')
      .run('SG222222222222222222222222', '222', '1817190', 50000, 'PENDING', 'test-two');
    db.prepare('INSERT INTO steam_stock(id,product_id,username,password,order_id) VALUES(?,?,?,?,?)')
      .run('stock-test', '1817190', 'test-account', 'test-password', 'SG111111111111111111111111');
    const env = {GOOGLE_CLIENT_ID: 'test-client', PAYMENT_ACCOUNT: 'test-bank', SEPAY_WEBHOOK_SECRET: 'test-secret',
      STEAM_DB: {prepare(sql) {return {bind(...args) {const stmt = db.prepare(sql); return {
        first: async () => stmt.get(...args), all: async () => ({results: stmt.all(...args)}), run: async () => stmt.run(...args)
      };}};}}};
    const token = sub => {
      const h = Buffer.from(JSON.stringify({alg: 'RS256', kid: 'test'})).toString('base64url');
      const p = Buffer.from(JSON.stringify({sub, aud: 'test-client', iss: 'accounts.google.com', exp: Math.floor(Date.now()/1000)+300})).toString('base64url');
      return h+'.'+p+'.'+sign('RSA-SHA256', Buffer.from(h+'.'+p), privateKey).toString('base64url');
    };
    const call = (sub, path, body = {}) => steamPaymentRoute(new Request('https://gamegiare.com/api/steam/'+path, {
      method: 'POST', headers: {Origin: 'https://gamegiare.com', Authorization: 'Bearer '+token(sub)}, body: JSON.stringify(body)
    }), env);
    await call('111','license-platforms',{orderId:'VTCH-TEST123',platform:'macos'});
    const platformList=await (await call('111','license-platforms')).json();
    assert.deepEqual(platformList.platforms,[{orderId:'VTCH-TEST123',platform:'macos'}]);
    assert.deepEqual((await (await call('222','license-platforms')).json()).platforms,[]);
    assert.equal((await call('111','license-platforms',{orderId:'VTCH-TEST123',platform:'invalid'})).status,400);
    await call('111','license-platforms',{orderId:'VTCH-TEST123',platform:'windows'});
    assert.equal((await (await call('111','license-platforms')).json()).platforms[0].platform,'macos');
    const first = await (await call('111', 'orders')).json();
    const secondClient = await (await call('111', 'orders')).json();
    assert.deepEqual(first, secondClient);
    assert.equal(first.orders.length, 1);
    assert.equal(first.orders[0].title, 'Miles Morales');
    assert.equal(first.orders[0].password, undefined);
    assert.equal((await (await call('222', 'orders')).json()).orders[0].id, 'SG222222222222222222222222');
    assert.equal((await call('222', 'order', {orderId: first.orders[0].id})).status, 404);
    assert.equal((await (await call('111', 'order', {orderId: first.orders[0].id})).json()).order.account, 'test-account');
    const pending = await (await call('222', 'order', {orderId: 'SG222222222222222222222222'})).json();
    assert.equal(pending.order.password, undefined);
    // Shared login names must not overwrite the provider slot attached to the paid order.
    db.prepare('UPDATE steam_stock SET id=? WHERE id=?').run('slot-combo-2','stock-test');
    let requestedYzid;
    globalThis.fetch=async (_url,options)=>{
      requestedYzid=new URLSearchParams(options.body).get('yzid');
      return Response.json({code:1,data:'TEST-CODE'});
    };
    const guard=await (await call('111','guard',{orderId:first.orders[0].id,account:'whkzw21078',gameId:'combo_31'})).json();
    assert.equal(guard.ok,true);
    assert.equal(requestedYzid,'9041');

    // Shared account reuse: even when all steam_stock rows for a product already have order_id assigned,
    // another buyer can still checkout and receive the shared account credentials after payment.
    const checkoutRes = await call('222', 'checkout', {gameId: '1817190', requestId: 'shared-account-test-123456'});
    assert.equal(checkoutRes.status, 200);
    const checkoutJson = await checkoutRes.json();
    assert.equal(checkoutJson.ok, true);
    db.prepare("UPDATE steam_orders SET status='PAID' WHERE id=?").run(checkoutJson.order.orderId);
    const sharedPaid = await (await call('222', 'order', {orderId: checkoutJson.order.orderId})).json();
    assert.equal(sharedPaid.order.status, 'PAID');
    assert.equal(sharedPaid.order.account, 'test-account');

    // D1-backed license_orders history & detail (cross-device key history)
    globalThis.fetch = async (url) => {
      if (String(url).includes('googleapis.com/oauth2/v3/certs')) return Response.json({keys: [jwk]});
      if (String(url).includes('action=check_order')) {
        return Response.json({success: true, status: 'PAID', orderId: 'VTCH-TEST99', amount: 100000, tier: 'lifetime', key: 'VTCH-AAAA-BBBB-CCCC'});
      }
      return Response.json({ok: false});
    };
    const saveLic = await (await call('111', 'license-orders', {
      orderId: 'VTCH-TEST99', plan: 'lifetime', amount: 100000, secretToken: '0123456789abcdef0123456789abcdef', platform: 'windows'
    })).json();
    assert.equal(saveLic.ok, true);
    const listLic = await (await call('111', 'license-orders')).json();
    assert.equal(listLic.ok, true);
    assert.equal(listLic.orders.length, 1);
    assert.equal(listLic.orders[0].id, 'VTCH-TEST99');
    assert.equal(listLic.orders[0].status, 'PAID');
    assert.equal(listLic.orders[0].key, 'VTCH-AAAA-BBBB-CCCC');
    assert.equal((await call('222', 'license-order', {orderId: 'VTCH-TEST99'})).status, 404);
    const detailLic = await (await call('111', 'license-order', {orderId: 'VTCH-TEST99'})).json();
    assert.equal(detailLic.order.key, 'VTCH-AAAA-BBBB-CCCC');

    // Temporarily locked combo_31 must be blocked at checkout with 423 PRODUCT_LOCKED.
    const lockedComboRes = await call('222', 'checkout', {gameId: 'combo_31', requestId: 'locked-combo-test-123456'});
    assert.equal(lockedComboRes.status, 423);
    assert.equal((await lockedComboRes.json()).error, 'PRODUCT_LOCKED');
    const lockedAliasRes = await call('222', 'checkout', {gameId: 'combo', requestId: 'locked-combo-alias-123456'});
    assert.equal(lockedAliasRes.status, 423);
    assert.equal((await lockedAliasRes.json()).error, 'PRODUCT_LOCKED');

  } finally { globalThis.fetch = originalFetch; }
});
