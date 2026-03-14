import mongoose from 'mongoose';

const deliveryProductSchema = new mongoose.Schema({
  product_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  product_name: { type: String, required: true },
  quantity: { type: Number, required: true, min: 1 },
  unit: { type: String, required: true }
}, { _id: false });

const deliveryOrderSchema = new mongoose.Schema({
  delivery_id: { type: String, unique: true },
  customer_name: { type: String, required: true, trim: true },
  contact_number: { type: String, trim: true, default: '' },
  delivery_address: { type: String, required: true, trim: true },
  warehouse: { type: String, required: true, trim: true },
  delivery_date: { type: Date, default: Date.now },
  status: { 
    type: String, 
    enum: ['Draft', 'Waiting', 'Ready', 'Packed', 'Done', 'Cancelled'], 
    default: 'Draft' 
  },
  products: [deliveryProductSchema],
  notes: { type: String, default: '' },
  created_at: { type: Date, default: Date.now }
});

// Auto-generate delivery_id before save
deliveryOrderSchema.pre('save', async function () {
  if (!this.delivery_id) {
    const count = await mongoose.model('DeliveryOrder').countDocuments();
    this.delivery_id = `DEL-${String(count + 1).padStart(4, '0')}`;
  }
});

export default mongoose.model('DeliveryOrder', deliveryOrderSchema);
