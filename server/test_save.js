import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Receipt from './models/Receipt.js';

dotenv.config();

mongoose.connect(process.env.MONGODB_URI)
  .then(async () => {
    try {
      console.log('Connected');
      const receipt = new Receipt({
        supplier_name: 'Test',
        warehouse: 'Test WH',
        date: new Date(),
        products: [{
          product_id: new mongoose.Types.ObjectId(),
          product_name: 'Test Product',
          quantity: 5,
          unit: 'pcs'
        }],
        notes: 'Test',
        status: 'Draft'
      });
      await receipt.save();
      console.log('Saved:', receipt);
    } catch (err) {
      console.error('Save Error:', err);
    }
    process.exit(0);
  });
