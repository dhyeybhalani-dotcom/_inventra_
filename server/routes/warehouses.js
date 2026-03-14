import express from 'express';
import Warehouse from '../models/Warehouse.js';
import { verifyToken, requireRole } from '../middleware/auth.js';

const router = express.Router();

// All warehouse routes require authentication
router.use(verifyToken);

// POST /api/warehouses — Only Admin or Inventory Manager can create
router.post('/', requireRole(['Admin', 'Inventory Manager']), async (req, res) => {
  try {
    const { name, code, location, manager, contact, status } = req.body;
    
    if (!name || !code || !location || !manager || !contact) {
       return res.status(400).json({ error: 'Please provide all required fields.' });
    }
    
    const existing = await Warehouse.findOne({ code });
    if (existing) {
       return res.status(400).json({ error: 'A warehouse with this code already exists.' });
    }

    const warehouse = new Warehouse({ name, code, location, manager, contact, status });
    await warehouse.save();
    res.status(201).json(warehouse);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/warehouses — Anyone logged in can view
router.get('/', async (req, res) => {
  try {
    const { search, page = 1, limit = 8 } = req.query;
    const query = {};

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { code: { $regex: search, $options: 'i' } }
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Warehouse.countDocuments(query);
    const warehouses = await Warehouse.find(query)
       .sort({ created_at: -1 })
       .skip(skip)
       .limit(parseInt(limit));

    res.json({
       warehouses,
       pagination: { total, page: parseInt(page), limit: parseInt(limit), totalPages: Math.ceil(total / parseInt(limit)) }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/warehouses/:id
router.get('/:id', async (req, res) => {
  try {
    const w = await Warehouse.findById(req.params.id);
    if (!w) return res.status(404).json({ error: 'Warehouse not found' });
    res.json(w);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/warehouses/:id — Only Admin or Inventory Manager
router.put('/:id', requireRole(['Admin', 'Inventory Manager']), async (req, res) => {
  try {
    const { name, code, location, manager, contact, status } = req.body;
    
    if (code) {
       const existing = await Warehouse.findOne({ code, _id: { $ne: req.params.id }});
       if (existing) return res.status(400).json({ error: 'Another warehouse with this code already exists.' });
    }

    const w = await Warehouse.findByIdAndUpdate(
       req.params.id,
       { name, code, location, manager, contact, status },
       { new: true, runValidators: true }
    );
    if (!w) return res.status(404).json({ error: 'Warehouse not found' });
    res.json(w);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/warehouses/:id — Only Admin or Inventory Manager
router.delete('/:id', requireRole(['Admin', 'Inventory Manager']), async (req, res) => {
  try {
    const w = await Warehouse.findByIdAndDelete(req.params.id);
    if (!w) return res.status(404).json({ error: 'Warehouse not found' });
    res.json({ message: 'Warehouse deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
