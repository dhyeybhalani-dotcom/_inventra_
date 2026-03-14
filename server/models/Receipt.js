import mongoose from 'mongoose';

const receiptProductSchema = new mongoose.Schema({
  product_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  product_name: { type: String, required: true },
  quantity: { type: Number, required: true, min: 1 },
  unit: { type: String, required: true }
}, { _id: false });

const receiptSchema = new mongoose.Schema({
  receipt_id: { type: String, unique: true },
  supplier_name: { type: String, required: true, trim: true },
  warehouse: { type: String, required: true, trim: true },
  date: { type: Date, default: Date.now },
  status: { type: String, enum: ['Draft', 'Waiting', 'Ready', 'Done', 'Cancelled'], default: 'Draft' },
  products: [receiptProductSchema],
  notes: { type: String, default: '' },
  created_at: { type: Date, default: Date.now }
});

// Auto-generate receipt_id before save
receiptSchema.pre('save', async function () {
  if (!this.receipt_id) {
    const count = await mongoose.model('Receipt').countDocuments();
    this.receipt_id = `REC-${String(count + 1).padStart(4, '0')}`;
  }
});

export default mongoose.model('Receipt', receiptSchema);
