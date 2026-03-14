import mongoose from 'mongoose';

const stockLedgerSchema = new mongoose.Schema({
  product_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  type: { type: String, enum: ['initial', 'receipt', 'delivery', 'transfer', 'adjustment'], required: true },
  quantity: { type: Number, required: true },
  from_location: { type: String, default: '' },
  to_location: { type: String, default: '' },
  reference: { type: String, default: '' },
  date: { type: Date, default: Date.now }
});

export default mongoose.model('StockLedger', stockLedgerSchema);
