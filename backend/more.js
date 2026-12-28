import mongoose from 'mongoose';
import { Product } from './models.js';

await mongoose.connect(process.env.MONGO_URI);
for (const [name, category, price] of [
  ['Denim Jacket', 'Fashion', 3499], ['Cotton T-Shirt', 'Fashion', 799],
  ['Summer Dress', 'Fashion', 1999], ['Running Shoes', 'Fashion', 2999],
  ['Bluetooth Speaker', 'Electronics', 2499], ['Mechanical Keyboard', 'Electronics', 4499],
  ['Wall Clock', 'Home', 999], ['Cushion Set', 'Home', 1199],
  ['Leather Wallet', 'Accessories', 899], ['Sunglasses', 'Accessories', 1499]
]) {
  await Product.updateOne({ name }, { $setOnInsert: { name, category, price, stock: 20,
    image: `https://placehold.co/600x750/f1f2f4/1b2430?text=${encodeURIComponent(name)}`,
    description: `${name} from the ShopSphere collection.` } }, { upsert: true });
}
console.log('Products added');
await mongoose.disconnect();
