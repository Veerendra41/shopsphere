import mongoose from 'mongoose';
const { Schema, model } = mongoose;

export const User = model('User', new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['customer', 'admin'], default: 'customer' },
  points: { type: Number, default: 0, min: 0 },
  resetHash: String,
  resetExpires: Date,
  resetAttempts: Number
}));

export const Product = model('Product', new Schema({
  name: { type: String, required: true },
  category: { type: String, required: true },
  price: { type: Number, required: true, min: 0 },
  stock: { type: Number, default: 0, min: 0 },
  image: String,
  description: String,
  rating: { type: Number, default: 0 },
  reviews: { type: Number, default: 0 }
}));

export const Order = model('Order', new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  items: [{ product: Schema.Types.ObjectId, name: String, price: Number, qty: Number, size: String }],
  total: Number,
  address: { type: String, required: true },
  paymentMethod: { type: String, default: 'COD' },
  paymentStatus: { type: String, default: 'Pending' },
  razorpayOrderId: String,
  discount: { type: Number, default: 0 },
  pointsEarned: { type: Number, default: 0 },
  razorpayPaymentId: String,
  courier: { lat: Number, lng: Number, at: Date },
  status: { type: String, enum: ['Placed', 'Shipped', 'Delivered', 'Cancelled'], default: 'Placed' }
}, { timestamps: true }));

export const PointsTxn = model('PointsTxn', new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  order: { type: Schema.Types.ObjectId, ref: 'Order' },
  points: Number,
  reason: String
}, { timestamps: true }));

const review = new Schema({
  product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  name: String,
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, maxlength: 500 }
}, { timestamps: true });
review.index({ product: 1, user: 1 }, { unique: true });
export const Review = model('Review', review);
