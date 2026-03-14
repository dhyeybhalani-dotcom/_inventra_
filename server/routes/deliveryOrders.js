import express from 'express';
import DeliveryOrder from '../models/DeliveryOrder.js';
import Product from '../models/Product.js';
import StockLedger from '../models/StockLedger.js';

const router = express.Router();

// POST /api/delivery-orders — Create a new delivery order
router.post('/', async (req, res) => {
  try {
    const { customer_name, contact_number, delivery_address, warehouse, delivery_date, products, notes } = req.body;

    if (!customer_name || !delivery_address || !warehouse || !products || products.length === 0) {
      return res.status(400).json({ error: 'Customer, address, warehouse, and products are required.' });
    }

    const order = new DeliveryOrder({
      customer_name, contact_number, delivery_address, warehouse,
      delivery_date: delivery_date || Date.now(),
      products, notes,
      status: 'Draft'
    });
    
    await order.save();
    res.status(201).json(order);
  } catch (error) {
    console.error('Create Delivery Error:', error);
    res.status(500).json({ error: 'Server error', details: error.message });
  }
});

// GET /api/delivery-orders — List all with search, filters, pagination
router.get('/', async (req, res) => {
  try {
    const { search, status, warehouse, page = 1, limit = 8 } = req.query;
    const query = {};

    if (search) {
      query.$or = [
        { customer_name: { $regex: search, $options: 'i' } },
        { delivery_id: { $regex: search, $options: 'i' } },
        { 'products.product_name': { $regex: search, $options: 'i' } }
      ];
    }
    if (status && status !== 'All') query.status = status;
    if (warehouse && warehouse !== 'All') query.warehouse = warehouse;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await DeliveryOrder.countDocuments(query);
    const orders = await DeliveryOrder.find(query)
      .sort({ created_at: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const warehouses = await DeliveryOrder.distinct('warehouse');

    res.json({
      orders, warehouses,
      pagination: { total, page: parseInt(page), limit: parseInt(limit), totalPages: Math.ceil(total / parseInt(limit)) }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/delivery-orders/:id
router.get('/:id', async (req, res) => {
  try {
    const order = await DeliveryOrder.findById(req.params.id);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    res.json(order);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/delivery-orders/:id — Update (only non-validated)
router.put('/:id', async (req, res) => {
  try {
    const order = await DeliveryOrder.findById(req.params.id);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    if (order.status === 'Done') return res.status(400).json({ error: 'Cannot edit a validated order.' });

    const { customer_name, contact_number, delivery_address, warehouse, delivery_date, products, notes, status } = req.body;
    if (customer_name) order.customer_name = customer_name;
    if (contact_number !== undefined) order.contact_number = contact_number;
    if (delivery_address) order.delivery_address = delivery_address;
    if (warehouse) order.warehouse = warehouse;
    if (delivery_date) order.delivery_date = delivery_date;
    if (products) order.products = products;
    if (notes !== undefined) order.notes = notes;
    if (status && status !== 'Done') order.status = status;

    await order.save();
    res.json(order);
  } catch (error) {
    console.error('Update Delivery Error:', error);
    res.status(500).json({ error: 'Server error', details: error.message });
  }
});

// DELETE /api/delivery-orders/:id — Only Draft
router.delete('/:id', async (req, res) => {
  try {
    const order = await DeliveryOrder.findById(req.params.id);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    if (order.status !== 'Draft') return res.status(400).json({ error: 'Only Draft orders can be deleted. Cancel instead.' });

    await DeliveryOrder.findByIdAndDelete(req.params.id);
    res.json({ message: 'Order deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/delivery-orders/:id/validate — Validate order → decrease stock + ledger
router.post('/:id/validate', async (req, res) => {
  try {
    const order = await DeliveryOrder.findById(req.params.id);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    if (order.status === 'Done') return res.status(400).json({ error: 'Order already validated.' });
    if (order.status === 'Cancelled') return res.status(400).json({ error: 'Cannot validate a cancelled order.' });

    // Pre-check all stock availability before making any updates
    for (const item of order.products) {
      const product = await Product.findById(item.product_id);
      if (!product) return res.status(400).json({ error: `Product not found: ${item.product_name}` });
      if (product.stock_quantity < item.quantity) {
        return res.status(400).json({ 
          error: `Insufficient stock for ${item.product_name}. Available: ${product.stock_quantity}, Required: ${item.quantity}` 
        });
      }
    }

    // Now safely update stock for each product and create ledger entries
    for (const item of order.products) {
      const product = await Product.findById(item.product_id);
      
      product.stock_quantity -= item.quantity;
      await product.save();

      await new StockLedger({
        product_id: item.product_id,
        type: 'delivery',
        quantity: -item.quantity,  // Negative quantity for delivery
        reference: `Delivery Order ${order.delivery_id} to ${order.customer_name}`
      }).save();
    }

    order.status = 'Done';
    await order.save();

    res.json({ message: 'Delivery Order validated. Stock updated.', order });
  } catch (error) {
    console.error('Validate Delivery Error:', error);
    res.status(500).json({ error: 'Server error', details: error.message });
  }
});

export default router;
