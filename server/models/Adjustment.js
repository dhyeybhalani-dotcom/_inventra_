import mongoose from 'mongoose';

const adjustmentProductSchema = new mongoose.Schema({
  product_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  product_name: { type: String, required: true },
  system_stock: { type: Number, required: true },
  counted_stock: { type: Number, required: true, min: 0 }
}, { _id: false });

const adjustmentSchema = new mongoose.Schema({
  adjustment_id: { type: String, unique: true },
  warehouse: { type: String, required: true, trim: true },
  adjustment_date: { type: Date, default: Date.now },
  reason: { type: String, default: '' },
  status: { 
    type: String, 
    enum: ['Draft', 'Waiting', 'Ready', 'Done', 'Cancelled'], 
    default: 'Draft' 
  },
  products: [adjustmentProductSchema],
  notes: { type: String, default: '' },
  created_at: { type: Date, default: Date.now }
});

// Auto-generate adjustment_id before save
adjustmentSchema.pre('save', async function () {
  if (!this.adjustment_id) {
    const count = await mongoose.model('Adjustment').countDocuments();
    this.adjustment_id = `ADJ-${String(count + 1).padStart(4, '0')}`;
  }
});

export default mongoose.model('Adjustment', adjustmentSchema);
