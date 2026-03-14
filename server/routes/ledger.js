import express from 'express';
import StockLedger from '../models/StockLedger.js';
import Product from '../models/Product.js';

const router = express.Router();

// GET /api/stock-ledger — Fetch all ledger entries with filters
router.get('/', async (req, res) => {
  try {
    const { search, type, startDate, endDate, page = 1, limit = 10 } = req.query;
    const query = {};

    if (search) {
      // Find matching products first to filter ledger by product_id
      const products = await Product.find({ 
        $or: [
          { name: { $regex: search, $options: 'i' } },
          { sku: { $regex: search, $options: 'i' } }
        ]
      }, '_id');
      
      const productIds = products.map(p => p._id);
      
      query.$or = [
        { product_id: { $in: productIds } },
        { reference: { $regex: search, $options: 'i' } }
      ];
    }

    if (type && type !== 'All') {
      query.type = type.toLowerCase();
    }

    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.date.$lte = end;
      }
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await StockLedger.countDocuments(query);
    
    // Populate product details
    const entries = await StockLedger.find(query)
      .sort({ date: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .populate('product_id', 'name sku');

    res.json({
      entries,
      pagination: { 
        total, 
        page: parseInt(page), 
        limit: parseInt(limit), 
        totalPages: Math.ceil(total / parseInt(limit)) 
      }
    });
  } catch (error) {
    console.error('Fetch Ledger Error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/stock-ledger/:id — Fetch a single ledger entry detail
router.get('/:id', async (req, res) => {
  try {
    const entry = await StockLedger.findById(req.params.id)
      .populate('product_id', 'name sku category unit');
      
    if (!entry) return res.status(404).json({ error: 'Ledger entry not found' });
    res.json(entry);
  } catch (error) {
    console.error('Fetch Ledger Entry Error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/stock-ledger/product/:productId — Fetch ledger history for a specific product
router.get('/product/:productId', async (req, res) => {
  try {
    const entries = await StockLedger.find({ product_id: req.params.productId })
      .sort({ date: -1 })
      .populate('product_id', 'name sku');
      
    res.json(entries);
  } catch (error) {
    console.error('Fetch Product Ledger Error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
