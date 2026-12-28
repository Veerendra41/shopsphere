import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import app from '../app.js';
import { Product, Order } from '../models.js';

let server, base, token, userId, shoe, lamp;
const call = async (path, body, auth = token) => {
  const r = await fetch(base + path, { method: body ? 'POST' : 'GET', body: body && JSON.stringify(body),
    headers: { 'Content-Type': 'application/json', ...(auth && { Authorization: `Bearer ${auth}` }) } });
  return { status: r.status, data: await r.json() };
};
const order = (p, qty, extra = {}) => call('/api/orders', { items: [{ id: p.id, qty, ...extra }], address: 'Test' });
const stock = async p => (await Product.findById(p.id)).stock;

before(async () => {
  // These tests delete the database, so only a *_test database is allowed
  if (!process.env.MONGO_URI?.endsWith('_test')) throw new Error('MONGO_URI must end with _test');
  process.env.RAZORPAY_KEY_SECRET = 'test-secret';
  await mongoose.connect(process.env.MONGO_URI);
  await mongoose.connection.dropDatabase();
  lamp = await Product.create({ name: 'Lamp', category: 'Home', price: 100, stock: 5 });
  shoe = await Product.create({ name: 'Sneaker', category: 'Fashion', price: 200, stock: 5 });
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
  const r = await call('/api/auth/register', { name: 'T', email: 't@test.com', password: 'Password123' });
  token = r.data.token;
  userId = JSON.parse(Buffer.from(token.split('.')[1], 'base64url')).id;
});
after(async () => { server?.close(); await mongoose.disconnect(); });

test('rejects a short password', async () => {
  const r = await call('/api/auth/register', { name: 'A', email: 'a@test.com', password: '123' });
  assert.equal(r.status, 400);
});
test('customer cannot add products', async () => {
  assert.equal((await call('/api/products', { name: 'X' })).status, 403);
});
test('price comes from the database, and cancel restores stock once', async () => {
  const r = await order(lamp, 2, { price: 1 });
  assert.equal(r.data.total, 200);
  assert.equal(await stock(lamp), 3);
  assert.equal((await call(`/api/orders/${r.data._id}/cancel`, {})).status, 200);
  assert.equal((await call(`/api/orders/${r.data._id}/cancel`, {})).status, 409);
  assert.equal(await stock(lamp), 5);
});
test('cannot order more than the stock', async () => {
  assert.equal((await order(lamp, 99)).status, 409);
  assert.equal(await stock(lamp), 5);
});
test('fashion items need a size', async () => {
  assert.equal((await order(shoe, 1)).status, 400);
  assert.equal(await stock(shoe), 5);
});
test('rejects a fake payment signature', async () => {
  const o = await Order.create({ user: userId, address: 'Test', total: 100, razorpayOrderId: 'order_x' });
  const r = await call(`/api/orders/${o.id}/verify`, { razorpay_payment_id: 'pay_x', razorpay_signature: 'fake' });
  assert.equal(r.status, 400);
  assert.equal((await Order.findById(o.id)).paymentStatus, 'Pending');
});
