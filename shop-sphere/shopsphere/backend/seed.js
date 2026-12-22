import mongoose from 'mongoose';
import { Product } from './models.js';
await mongoose.connect(process.env.MONGO_URI);
await Product.deleteMany();
await Product.insertMany([
  ['Linen Overshirt', 'Fashion', 2499], ['Leather Sneakers', 'Fashion', 3999],
  ['Wireless Headphones', 'Electronics', 5999], ['Smart Watch', 'Electronics', 7499],
  ['Ceramic Vase', 'Home', 1299], ['Desk Lamp', 'Home', 1899]
].map(([name, category, price]) => ({ name, category, price, stock: 20,
  image: `https://placehold.co/600x750/f1f2f4/1b2430?text=${encodeURIComponent(name)}`,
  description: `${name} from the ShopSphere collection.` })));
console.log('Sample products added');
await mongoose.disconnect();
