import express from 'express';
import Receipt from '../models/Receipt.js';
import Product from '../models/Product.js';
import StockLedger from '../models/StockLedger.js';

const router = express.Router();

// POST /api/receipts — Create new receipt
router.post('/', async (req, res) => {
  try {
    const { supplier_name, warehouse, date, products, notes } = req.body;

    if (!supplier_name || !warehouse || !products || products.length === 0) {
      return res.status(400).json({ error: 'Supplier, warehouse, and at least one product are required.' });
    }

    const receipt = new Receipt({
      supplier_name, warehouse,
      date: date || Date.now(),
      products, notes,
      status: 'Draft'
    });
    console.log('Attempting to save receipt:', receipt);
    await receipt.save();
    console.log('Saved successfully!');

    res.status(201).json(receipt);
  } catch (error) {
    console.error('Explicit API Error:', error);
    res.status(500).json({ error: 'Server error', details: error.message });
  }
});

// GET /api/receipts — List all with search, filters, pagination
router.get('/', async (req, res) => {
  try {
    const { search, status, warehouse, page = 1, limit = 8 } = req.query;
    const query = {};

    if (search) {
      query.$or = [
        { supplier_name: { $regex: search, $options: 'i' } },
        { receipt_id: { $regex: search, $options: 'i' } },
        { 'products.product_name': { $regex: search, $options: 'i' } }
      ];
    }
    if (status && status !== 'All') query.status = status;
    if (warehouse && warehouse !== 'All') query.warehouse = warehouse;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Receipt.countDocuments(query);
    const receipts = await Receipt.find(query)
      .sort({ created_at: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const warehouses = await Receipt.distinct('warehouse');

    res.json({
      receipts, warehouses,
      pagination: { total, page: parseInt(page), limit: parseInt(limit), totalPages: Math.ceil(total / parseInt(limit)) }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/receipts/:id
router.get('/:id', async (req, res) => {
  try {
    const receipt = await Receipt.findById(req.params.id);
    if (!receipt) return res.status(404).json({ error: 'Receipt not found' });
    res.json(receipt);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/receipts/:id — Update (only Draft/Waiting)
router.put('/:id', async (req, res) => {
  try {
    const receipt = await Receipt.findById(req.params.id);
    if (!receipt) return res.status(404).json({ error: 'Receipt not found' });
    if (receipt.status === 'Done') return res.status(400).json({ error: 'Cannot edit a validated receipt.' });

    const { supplier_name, warehouse, date, products, notes, status } = req.body;
    if (supplier_name) receipt.supplier_name = supplier_name;
    if (warehouse) receipt.warehouse = warehouse;
    if (date) receipt.date = date;
    if (products) receipt.products = products;
    if (notes !== undefined) receipt.notes = notes;
    if (status && status !== 'Done') receipt.status = status;

    await receipt.save();
    res.json(receipt);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/receipts/:id — Only Draft
router.delete('/:id', async (req, res) => {
  try {
    const receipt = await Receipt.findById(req.params.id);
    if (!receipt) return res.status(404).json({ error: 'Receipt not found' });
    if (receipt.status === 'Done') return res.status(400).json({ error: 'Cannot delete a validated receipt.' });

    await Receipt.findByIdAndDelete(req.params.id);
    res.json({ message: 'Receipt deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/receipts/:id/validate — Validate receipt → increase stock + ledger
router.post('/:id/validate', async (req, res) => {
  try {
    const receipt = await Receipt.findById(req.params.id);
    if (!receipt) return res.status(404).json({ error: 'Receipt not found' });
    if (receipt.status === 'Done') return res.status(400).json({ error: 'Receipt already validated.' });
    if (receipt.status === 'Cancelled') return res.status(400).json({ error: 'Cannot validate a cancelled receipt.' });

    // Update stock for each product and create ledger entries
    for (const item of receipt.products) {
      const product = await Product.findById(item.product_id);
      if (product) {
        product.stock_quantity += item.quantity;
        await product.save();

        await new StockLedger({
          product_id: item.product_id,
          type: 'receipt',
          quantity: item.quantity,
          reference: `Receipt ${receipt.receipt_id} from ${receipt.supplier_name}`
        }).save();
      }
    }

    receipt.status = 'Done';
    await receipt.save();

    res.json({ message: 'Receipt validated. Stock updated.', receipt });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
