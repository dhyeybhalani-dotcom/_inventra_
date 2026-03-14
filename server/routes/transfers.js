import express from 'express';
import Transfer from '../models/Transfer.js';
import Product from '../models/Product.js';
import StockLedger from '../models/StockLedger.js';

const router = express.Router();

// POST /api/transfers — Create new transfer
router.post('/', async (req, res) => {
  try {
    const { warehouse, transfer_date, products, notes } = req.body;

    if (!warehouse || !products || products.length === 0) {
      return res.status(400).json({ error: 'Warehouse and products are required.' });
    }

    const transfer = new Transfer({
      warehouse,
      transfer_date: transfer_date || Date.now(),
      products, notes,
      status: 'Draft'
    });
    
    await transfer.save();
    res.status(201).json(transfer);
  } catch (error) {
    console.error('Create Transfer Error:', error);
    res.status(500).json({ error: 'Server error', details: error.message });
  }
});

// GET /api/transfers — List all with search, filters, pagination
router.get('/', async (req, res) => {
  try {
    const { search, status, warehouse, page = 1, limit = 8 } = req.query;
    const query = {};

    if (search) {
      query.$or = [
        { transfer_id: { $regex: search, $options: 'i' } },
        { 'products.product_name': { $regex: search, $options: 'i' } },
        { 'products.from_location': { $regex: search, $options: 'i' } },
        { 'products.to_location': { $regex: search, $options: 'i' } }
      ];
    }
    if (status && status !== 'All') query.status = status;
    if (warehouse && warehouse !== 'All') query.warehouse = warehouse;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Transfer.countDocuments(query);
    const transfers = await Transfer.find(query)
      .sort({ created_at: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const warehouses = await Transfer.distinct('warehouse');

    res.json({
      transfers, warehouses,
      pagination: { total, page: parseInt(page), limit: parseInt(limit), totalPages: Math.ceil(total / parseInt(limit)) }
    });
  } catch (error) {
    console.error('Fetch Transfers Error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/transfers/:id
router.get('/:id', async (req, res) => {
  try {
    const transfer = await Transfer.findById(req.params.id);
    if (!transfer) return res.status(404).json({ error: 'Transfer not found' });
    res.json(transfer);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/transfers/:id — Update (only non-validated)
router.put('/:id', async (req, res) => {
  try {
    const transfer = await Transfer.findById(req.params.id);
    if (!transfer) return res.status(404).json({ error: 'Transfer not found' });
    if (transfer.status === 'Done') return res.status(400).json({ error: 'Cannot edit a validated transfer.' });

    const { warehouse, transfer_date, products, notes, status } = req.body;
    if (warehouse) transfer.warehouse = warehouse;
    if (transfer_date) transfer.transfer_date = transfer_date;
    if (products) transfer.products = products;
    if (notes !== undefined) transfer.notes = notes;
    if (status && status !== 'Done') transfer.status = status;

    await transfer.save();
    res.json(transfer);
  } catch (error) {
    console.error('Update Transfer Error:', error);
    res.status(500).json({ error: 'Server error', details: error.message });
  }
});

// DELETE /api/transfers/:id — Only Draft
router.delete('/:id', async (req, res) => {
  try {
    const transfer = await Transfer.findById(req.params.id);
    if (!transfer) return res.status(404).json({ error: 'Transfer not found' });
    if (transfer.status !== 'Draft') return res.status(400).json({ error: 'Only Draft transfers can be deleted. Cancel instead.' });

    await Transfer.findByIdAndDelete(req.params.id);
    res.json({ message: 'Transfer deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/transfers/:id/validate — Validate transfer → update product location + ledger without changing total stock
router.post('/:id/validate', async (req, res) => {
  try {
    const transfer = await Transfer.findById(req.params.id);
    if (!transfer) return res.status(404).json({ error: 'Transfer not found' });
    if (transfer.status === 'Done') return res.status(400).json({ error: 'Transfer already validated.' });
    if (transfer.status === 'Cancelled') return res.status(400).json({ error: 'Cannot validate a cancelled transfer.' });

    // Pre-check stock limits and locations
    for (const item of transfer.products) {
      if (item.from_location.toLowerCase() === item.to_location.toLowerCase()) {
        return res.status(400).json({ error: `Source and destination cannot be the same for ${item.product_name}` });
      }

      const product = await Product.findById(item.product_id);
      if (!product) return res.status(400).json({ error: `Product not found: ${item.product_name}` });
      if (product.stock_quantity < item.quantity) {
        return res.status(400).json({ 
          error: `Insufficient stock at source location for ${item.product_name}. Available: ${product.stock_quantity}, Requested: ${item.quantity}` 
        });
      }
    }

    // Process the validated transfer
    for (const item of transfer.products) {
      const product = await Product.findById(item.product_id);
      
      // Update the product's primary location
      // Total quantity doesn't change, we just update the location string
      product.warehouse_location = item.to_location;
      await product.save();

      // Create StockLedger entry showing the movement
      await new StockLedger({
        product_id: item.product_id,
        type: 'transfer',
        quantity: item.quantity,
        from_location: item.from_location,
        to_location: item.to_location,
        reference: `Internal Transfer ${transfer.transfer_id}`
      }).save();
    }

    transfer.status = 'Done';
    await transfer.save();

    res.json({ message: 'Transfer validated. Locations updated.', transfer });
  } catch (error) {
    console.error('Validate Transfer Error:', error);
    res.status(500).json({ error: 'Server error', details: error.message });
  }
});

export default router;
