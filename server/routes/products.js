import express from 'express';
import Product from '../models/Product.js';
import StockLedger from '../models/StockLedger.js';

const router = express.Router();

// POST /api/products — Create product + initial stock ledger entry
router.post('/', async (req, res) => {
  try {
    const { name, sku, category, unit, stock_quantity, warehouse_location, reorder_level } = req.body;

    if (!name || !sku || !category || !unit || !warehouse_location) {
      return res.status(400).json({ error: 'Name, SKU, category, unit, and warehouse location are required.' });
    }

    const existing = await Product.findOne({ sku });
    if (existing) {
      return res.status(400).json({ error: 'A product with this SKU already exists.' });
    }

    const product = new Product({
      name, sku, category, unit,
      stock_quantity: stock_quantity || 0,
      warehouse_location,
      reorder_level: reorder_level || 10
    });
    await product.save();

    // Create initial stock ledger entry
    if (stock_quantity && stock_quantity > 0) {
      await new StockLedger({
        product_id: product._id,
        type: 'initial',
        quantity: stock_quantity,
        reference: `Initial stock for ${sku}`
      }).save();
    }

    res.status(201).json(product);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/products — List with search, category filter, pagination
router.get('/', async (req, res) => {
  try {
    const { search, category, page = 1, limit = 10 } = req.query;
    const query = {};

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { sku: { $regex: search, $options: 'i' } }
      ];
    }

    if (category && category !== 'All') {
      query.category = category;
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Product.countDocuments(query);
    const products = await Product.find(query)
      .sort({ created_at: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    // Get unique categories for filter dropdown
    const categories = await Product.distinct('category');

    res.json({
      products,
      categories,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/products/:id — Single product
router.get('/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ error: 'Product not found' });
    res.json(product);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/products/:id — Update product
router.put('/:id', async (req, res) => {
  try {
    const { name, sku, category, unit, stock_quantity, warehouse_location, reorder_level } = req.body;

    // Check SKU uniqueness (exclude current product)
    if (sku) {
      const existing = await Product.findOne({ sku, _id: { $ne: req.params.id } });
      if (existing) {
        return res.status(400).json({ error: 'A different product with this SKU already exists.' });
      }
    }

    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { name, sku, category, unit, stock_quantity, warehouse_location, reorder_level },
      { new: true, runValidators: true }
    );

    if (!product) return res.status(404).json({ error: 'Product not found' });
    res.json(product);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/products/:id — Delete product + its ledger entries
router.delete('/:id', async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ error: 'Product not found' });

    // Clean up stock ledger entries
    await StockLedger.deleteMany({ product_id: req.params.id });

    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
