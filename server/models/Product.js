import mongoose from 'mongoose';

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  sku: { type: String, required: true, unique: true, trim: true },
  category: { type: String, required: true, trim: true },
  unit: { type: String, required: true, trim: true },
  stock_quantity: { type: Number, required: true, default: 0 },
  warehouse_location: { type: String, required: true, trim: true },
  reorder_level: { type: Number, required: true, default: 10 },
  created_at: { type: Date, default: Date.now }
});

export default mongoose.model('Product', productSchema);
