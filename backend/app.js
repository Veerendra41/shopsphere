import { Review } from './models.js';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { createHmac, timingSafeEqual } from 'node:crypto';
import express from 'express';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User, Product, Order, PointsTxn } from './models.js';

const app = express();
app.set('trust proxy', 1); // the real visitor IP behind Render, for the rate limit
app.use(helmet({
  crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' }, // bank payment popups
  contentSecurityPolicy: { directives: {
    'script-src': ["'self'", 'https://checkout.razorpay.com'],
    'script-src-attr': ["'unsafe-inline'"], // Angular loads its CSS with an onload attribute
    'frame-src': ["'self'", 'https://*.razorpay.com'],
    'connect-src': ["'self'", 'https://api.bigdatacloud.net', 'https://*.razorpay.com'],
    'img-src': ["'self'", 'data:', 'https:'] } } }));
app.use(express.json({ limit: '20kb' }));
app.use(['/api/auth/login', '/api/auth/register'], rateLimit({ windowMs: 15 * 60 * 1000, limit: 30,
  message: { message: 'Too many attempts. Try again in 15 minutes' } }));
const fail = (res, code, message) => res.status(code).json({ message });
const session = u => ({ name: u.name, role: u.role,
  token: jwt.sign({ id: u.id, role: u.role }, process.env.JWT_SECRET, { expiresIn: '1d' }) });

const auth = (req, res, next) => {
  try {
    req.user = jwt.verify(req.headers.authorization?.split(' ')[1], process.env.JWT_SECRET);
    next();
  } catch { fail(res, 401, 'Please log in'); }
};
const admin = (req, res, next) => req.user.role === 'admin' ? next() : fail(res, 403, 'Admins only');

app.post('/api/auth/register', async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || String(password || '').length < 8)
    return fail(res, 400, 'Enter a name, email and password of 8+ characters');
  if (await User.exists({ email: String(email).toLowerCase() })) return fail(res, 409, 'Email already registered');
  const user = await User.create({ name, email, password: await bcrypt.hash(String(password), 10) });
  res.status(201).json(session(user));
});
app.post('/api/auth/login', async (req, res) => {
  const user = await User.findOne({ email: String(req.body.email || '').toLowerCase() });
  if (!user || !await bcrypt.compare(String(req.body.password || ''), user.password))
    return fail(res, 401, 'Wrong email or password');
  res.json(session(user));
});

async function addPoints(user, order, points, reason) {
  await User.updateOne({ _id: user }, { $inc: { points } });
  await PointsTxn.create({ user, order, points, reason });
}
app.get('/api/rewards', auth, async (req, res) => res.json({
  balance: (await User.findById(req.user.id))?.points || 0,
  history: await PointsTxn.find({ user: req.user.id }).sort('-createdAt').limit(50) }));

app.get('/api/products/:id/reviews', async (req, res) =>
  res.json(await Review.find({ product: req.params.id }).select('name rating comment createdAt').sort('-createdAt').limit(50)));
app.post('/api/products/:id/reviews', auth, async (req, res) => {
  const rating = Number(req.body.rating), product = req.params.id;
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return fail(res, 400, 'Choose 1 to 5 stars');
  if (!await Order.exists({ user: req.user.id, status: 'Delivered', 'items.product': product }))
    return fail(res, 403, 'You can review this after it is delivered to you');
  const user = await User.findById(req.user.id);
  await Review.updateOne({ product, user: user._id },
    { name: user.name, rating, comment: String(req.body.comment || '').trim().slice(0, 500) }, { upsert: true });
  const [s] = await Review.aggregate([{ $match: { product: new mongoose.Types.ObjectId(product) } },
    { $group: { _id: null, avg: { $avg: '$rating' }, n: { $sum: 1 } } }]);
  await Product.updateOne({ _id: product }, { rating: Math.round(s.avg * 10) / 10, reviews: s.n });
  res.status(201).json({ message: 'Review saved' });
});

app.get('/api/products', async (req, res) => res.json(await Product.find()));
app.post('/api/products', auth, admin, async (req, res) => res.status(201).json(await Product.create(req.body)));
app.put('/api/products/:id', auth, admin, async (req, res) =>
  res.json(await Product.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })));
app.delete('/api/products/:id', auth, admin, async (req, res) => {
  await Product.findByIdAndDelete(req.params.id);
  res.status(204).end();
});

async function razorpayOrder(total) {
  const key = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString('base64');
  const r = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: { Authorization: `Basic ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount: Math.round(total * 100), currency: 'INR' }) });
  if (!r.ok) { console.error('Razorpay', r.status, await r.text()); throw new Error('Payment setup failed'); }
  return r.json();
}

app.post('/api/orders/:id/verify', auth, async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, user: req.user.id, status: { $ne: 'Cancelled' } });
  if (!order?.razorpayOrderId) return fail(res, 404, 'Order not found');
  const expected = createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(`${order.razorpayOrderId}|${req.body.razorpay_payment_id}`).digest('hex');
  const got = String(req.body.razorpay_signature || '');
  if (got.length !== expected.length || !timingSafeEqual(Buffer.from(got), Buffer.from(expected)))
    return fail(res, 400, 'Payment could not be verified');
  order.paymentStatus = 'Paid';
  order.razorpayPaymentId = req.body.razorpay_payment_id;
  res.json(await order.save());
});

app.post('/api/orders/:id/demo-pay', auth, async (req, res) => {
  if (process.env.PAYMENT_MODE !== 'demo') return fail(res, 404, 'Not available');
  const order = await Order.findOneAndUpdate(
    { _id: req.params.id, user: req.user.id, status: 'Placed', paymentMethod: 'Demo', paymentStatus: 'Pending' },
    { paymentStatus: 'Paid (Demo)' }, { new: true });
  return order ? res.json(order) : fail(res, 409, 'This order cannot be paid');
});

// Prices and stock come from the database, never from the browser
app.post('/api/orders', auth, async (req, res) => {
  const { items, address } = req.body;
  if (!Array.isArray(items) || !items.length || !String(address || '').trim() ||
      !items.every(i => Number.isInteger(i.qty) && i.qty > 0 && mongoose.isValidObjectId(i.id)))
    return fail(res, 400, 'Add items and a delivery address');
  const taken = [];
  const restore = () => Promise.all(taken.map(t => Product.updateOne({ _id: t.product }, { $inc: { stock: t.qty } })));
  let used = 0;
  try {
    for (const { id, qty, size } of items) {
      const p = await Product.findOneAndUpdate({ _id: id, stock: { $gte: qty } }, { $inc: { stock: -qty } });
      if (!p) { await restore(); return fail(res, 409, 'An item is out of stock'); }
      taken.push({ product: p._id, name: p.name, price: p.price, qty, size });
      if (p.category.trim().toLowerCase() === 'fashion' && !size) {
        await restore(); return fail(res, 400, 'Select a size for fashion items');
      }
    }
    const subtotal = taken.reduce((s, t) => s + t.price * t.qty, 0);
    // 1 point = Rs 1, up to 20% of the order
    const want = Math.min(Math.max(parseInt(req.body.points) || 0, 0), Math.floor(subtotal * 0.2));
    if (want) {
      if (!await User.findOneAndUpdate({ _id: req.user.id, points: { $gte: want } }, { $inc: { points: -want } })) {
        await restore(); return fail(res, 409, 'Not enough ★ Star Points');
      }
      used = want;
    }
    const total = subtotal - used;
    const online = req.body.payment === 'online';
    const demo = online && process.env.PAYMENT_MODE === 'demo';
    const rz = online && !demo ? await razorpayOrder(total) : null;
    const order = await Order.create({ user: req.user.id, items: taken, total, address, discount: used,
      paymentMethod: demo ? 'Demo' : online ? 'Online' : 'COD', razorpayOrderId: rz?.id });
    if (used) await PointsTxn.create({ user: req.user.id, order: order.id, points: -used, reason: 'Redeemed at checkout' });
    if (demo) return res.status(201).json({ orderId: order.id, demo: true });
    res.status(201).json(online
      ? { orderId: order.id, razorpayOrderId: rz.id, amount: rz.amount, keyId: process.env.RAZORPAY_KEY_ID }
      : order);
  } catch (e) {
    await restore();
    if (used) await User.updateOne({ _id: req.user.id }, { $inc: { points: used } });
    throw e;
  }
});
app.get('/api/orders/mine', auth, async (req, res) =>
  res.json(await Order.find({ user: req.user.id }).sort('-createdAt')));
app.get('/api/orders', auth, admin, async (req, res) =>
  res.json(await Order.find().populate('user', 'name email').sort('-createdAt')));
// The status condition makes sure stock is returned only once
const restock = order => Promise.all(order.items.map(i =>
  Product.updateOne({ _id: i.product }, { $inc: { stock: i.qty } })));
const setStatus = async (res, filter, status) => {
  const order = await Order.findOneAndUpdate(filter, { status }, { new: true, runValidators: true });
  if (!order) return fail(res, 409, 'This order can no longer be changed');
  if (status === 'Cancelled') {
    await restock(order);
    if (order.discount) await addPoints(order.user, order.id, order.discount, 'Refunded: order cancelled');
  }
  // Points are earned only after delivery, and never for unpaid online orders
  if (status === 'Delivered' && (order.paymentMethod === 'COD' || order.paymentStatus.startsWith('Paid'))) {
    const earned = Math.floor(order.total / 100);
    if (earned) {
      await addPoints(order.user, order.id, earned, 'Earned on delivered order');
      order.pointsEarned = earned;
      await order.save();
    }
  }
  res.json(order);
};
app.patch('/api/orders/:id', auth, admin, (req, res) =>
  setStatus(res, { _id: req.params.id, status: { $nin: ['Cancelled', 'Delivered'] } }, req.body.status));
app.post('/api/orders/:id/cancel', auth, (req, res) =>
  setStatus(res, { _id: req.params.id, user: req.user.id, status: 'Placed' }, 'Cancelled'));

app.use(express.static(import.meta.dirname + '/../shop-ui/dist/shop-ui/browser'));
// Angular site, with index.html for page URLs such as /cart
const site = import.meta.dirname + '/../shop-ui/dist/shop-ui/browser';
app.use(express.static(site));
app.use((req, res, next) => req.method === 'GET' && !req.path.startsWith('/api')
  ? res.sendFile('index.html', { root: site }, err => err && next()) : next());

app.use((err, req, res, next) => console.error(req.method, req.path, err) || fail(res, 400, 'Request could not be processed'));


export default app;
