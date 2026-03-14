import mongoose from 'mongoose';

const transferProductSchema = new mongoose.Schema({
  product_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  product_name: { type: String, required: true },
  quantity: { type: Number, required: true, min: 1 },
  unit: { type: String, required: true },
  from_location: { type: String, required: true },
  to_location: { type: String, required: true }
}, { _id: false });

const transferSchema = new mongoose.Schema({
  transfer_id: { type: String, unique: true },
  warehouse: { type: String, required: true, trim: true },
  transfer_date: { type: Date, default: Date.now },
  status: { 
    type: String, 
    enum: ['Draft', 'Waiting', 'Ready', 'Done', 'Cancelled'], 
    default: 'Draft' 
  },
  products: [transferProductSchema],
  notes: { type: String, default: '' },
  created_at: { type: Date, default: Date.now }
});

// Auto-generate transfer_id before save
transferSchema.pre('save', async function () {
  if (!this.transfer_id) {
    const count = await mongoose.model('Transfer').countDocuments();
    this.transfer_id = `TRF-${String(count + 1).padStart(4, '0')}`;
  }
});

export default mongoose.model('Transfer', transferSchema);
