import express from 'express';
import Adjustment from '../models/Adjustment.js';
import Product from '../models/Product.js';
import StockLedger from '../models/StockLedger.js';

const router = express.Router();

// POST /api/adjustments — Create new adjustment
router.post('/', async (req, res) => {
  try {
    const { warehouse, adjustment_date, reason, products, notes } = req.body;

    if (!warehouse || !products || products.length === 0) {
      return res.status(400).json({ error: 'Warehouse and products are required.' });
    }

    const adjustment = new Adjustment({
      warehouse,
      adjustment_date: adjustment_date || Date.now(),
      reason, products, notes,
      status: 'Draft'
    });
    
    await adjustment.save();
    res.status(201).json(adjustment);
  } catch (error) {
    console.error('Create Adjustment Error:', error);
    res.status(500).json({ error: 'Server error', details: error.message });
  }
});

// GET /api/adjustments — List all with search, filters, pagination
router.get('/', async (req, res) => {
  try {
    const { search, status, warehouse, page = 1, limit = 8 } = req.query;
    const query = {};

    if (search) {
      query.$or = [
        { adjustment_id: { $regex: search, $options: 'i' } },
        { 'products.product_name': { $regex: search, $options: 'i' } },
        { reason: { $regex: search, $options: 'i' } }
      ];
    }
    if (status && status !== 'All') query.status = status;
    if (warehouse && warehouse !== 'All') query.warehouse = warehouse;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Adjustment.countDocuments(query);
    const adjustments = await Adjustment.find(query)
      .sort({ created_at: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const warehouses = await Adjustment.distinct('warehouse');

    res.json({
      adjustments, warehouses,
      pagination: { total, page: parseInt(page), limit: parseInt(limit), totalPages: Math.ceil(total / parseInt(limit)) }
    });
  } catch (error) {
    console.error('Fetch Adjustments Error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/adjustments/:id
router.get('/:id', async (req, res) => {
  try {
    const adjustment = await Adjustment.findById(req.params.id);
    if (!adjustment) return res.status(404).json({ error: 'Adjustment not found' });
    res.json(adjustment);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/adjustments/:id — Update (only non-validated)
router.put('/:id', async (req, res) => {
  try {
    const adjustment = await Adjustment.findById(req.params.id);
    if (!adjustment) return res.status(404).json({ error: 'Adjustment not found' });
    if (adjustment.status === 'Done') return res.status(400).json({ error: 'Cannot edit a validated adjustment.' });

    const { warehouse, adjustment_date, reason, products, notes, status } = req.body;
    if (warehouse) adjustment.warehouse = warehouse;
    if (adjustment_date) adjustment.adjustment_date = adjustment_date;
    if (reason !== undefined) adjustment.reason = reason;
    if (products) adjustment.products = products;
    if (notes !== undefined) adjustment.notes = notes;
    if (status && status !== 'Done') adjustment.status = status;

    await adjustment.save();
    res.json(adjustment);
  } catch (error) {
    console.error('Update Adjustment Error:', error);
    res.status(500).json({ error: 'Server error', details: error.message });
  }
});

// DELETE /api/adjustments/:id — Only Draft
router.delete('/:id', async (req, res) => {
  try {
    const adjustment = await Adjustment.findById(req.params.id);
    if (!adjustment) return res.status(404).json({ error: 'Adjustment not found' });
    if (adjustment.status !== 'Draft') return res.status(400).json({ error: 'Only Draft adjustments can be deleted. Cancel instead.' });

    await Adjustment.findByIdAndDelete(req.params.id);
    res.json({ message: 'Adjustment deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/adjustments/:id/validate — Validate adjustment → update product quantity + ledger
router.post('/:id/validate', async (req, res) => {
  try {
    const adjustment = await Adjustment.findById(req.params.id);
    if (!adjustment) return res.status(404).json({ error: 'Adjustment not found' });
    if (adjustment.status === 'Done') return res.status(400).json({ error: 'Adjustment already validated.' });
    if (adjustment.status === 'Cancelled') return res.status(400).json({ error: 'Cannot validate a cancelled adjustment.' });

    for (const item of adjustment.products) {
      const product = await Product.findById(item.product_id);
      if (!product) continue;
      
      const difference = item.counted_stock - product.stock_quantity;
      
      // Update the product's actual stock quantity
      product.stock_quantity = item.counted_stock;
      await product.save();

      // Create StockLedger entry showing the movement (difference)
      // Positive diff = stock added, Negative diff = stock removed
      if (difference !== 0) {
        await new StockLedger({
          product_id: item.product_id,
          type: 'adjustment',
          quantity: difference,
          reference: `Adjustment ${adjustment.adjustment_id} - ${adjustment.reason}`
        }).save();
      }
    }

    adjustment.status = 'Done';
    await adjustment.save();

    res.json({ message: 'Adjustment validated. Stock updated.', adjustment });
  } catch (error) {
    console.error('Validate Adjustment Error:', error);
    res.status(500).json({ error: 'Server error', details: error.message });
  }
});

export default router;
