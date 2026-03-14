import express from 'express';
import Product from '../models/Product.js';
import Receipt from '../models/Receipt.js';
import DeliveryOrder from '../models/DeliveryOrder.js';
import Transfer from '../models/Transfer.js';
import StockLedger from '../models/StockLedger.js';
import Adjustment from '../models/Adjustment.js';
import { verifyToken } from '../middleware/auth.js';

const router = express.Router();

router.use(verifyToken);

// GET /api/dashboard/summary
router.get('/summary', async (req, res) => {
  try {
    const products = await Product.find({});
    
    // Total Items = Count of distinct products
    const totalProducts = products.length;
    
    // Low Stock = products where stock_quantity <= reorder_level (and > 0)
    const lowStock = products.filter(p => p.stock_quantity > 0 && p.stock_quantity <= p.reorder_level).length;
    
    // Out Of Stock = products where stock_quantity = 0
    const outOfStock = products.filter(p => !p.stock_quantity || p.stock_quantity === 0).length;
    
    // Pending Receipts = only Draft receipts
    const pendingReceipts = await Receipt.countDocuments({ status: 'Draft' });
    
    // Pending Deliveries = only Draft delivery orders
    const pendingDeliveries = await DeliveryOrder.countDocuments({ status: 'Draft' });
    
    // Scheduled Transfers = only Draft transfers
    const scheduledTransfers = await Transfer.countDocuments({ status: 'Draft' });

    res.json({
      totalProducts,
      lowStock,
      outOfStock,
      pendingReceipts,
      pendingDeliveries,
      scheduledTransfers
    });
  } catch (error) {
    console.error('Dashboard Summary Error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/dashboard/activity
router.get('/activity', async (req, res) => {
  try {
    const { type, warehouse } = req.query;

    // 1) Fetch completed items from the stock ledger
    let ledgerQuery = {};
    if (type) ledgerQuery.type = type.toLowerCase();
    if (warehouse) {
      ledgerQuery.$or = [
        { from_location: { $regex: warehouse, $options: 'i' } },
        { to_location: { $regex: warehouse, $options: 'i' } },
        { reference: { $regex: warehouse, $options: 'i' } }
      ];
    }

    const ledgerEntries = await StockLedger.find(ledgerQuery)
      .sort({ date: -1 })
      .limit(10)
      .populate('product_id', 'name sku');

    const completedActivity = ledgerEntries.map(entry => {
      let source = entry.from_location || '-';
      let destination = entry.to_location || '-';
      
      if (entry.type === 'receipt') {
        source = 'Supplier';
        destination = entry.reference?.split(' to ')?.[1] || '-';
      } else if (entry.type === 'delivery') {
        source = 'Warehouse';
        destination = 'Customer';
      } else if (entry.type === 'adjustment') {
        source = 'Audit Check';
        destination = 'System Auto-Correction';
      }

      return {
        _id: entry._id,
        date: new Date(entry.date).toLocaleDateString(),
        document: entry.reference || 'SYS-GEN',
        type: entry.type.charAt(0).toUpperCase() + entry.type.slice(1),
        source,
        destination,
        quantity: entry.quantity,
        status: 'Done'
      };
    });

    // 2) Fetch Draft (pending) items from all operation collections
    const draftFilter = { status: 'Draft' };
    if (warehouse) {
      draftFilter.warehouse = { $regex: warehouse, $options: 'i' };
    }

    let draftActivity = [];

    if (!type || type === 'receipt') {
      const draftReceipts = await Receipt.find(draftFilter).sort({ created_at: -1 }).limit(5);
      draftReceipts.forEach(r => {
        const totalQty = r.products.reduce((sum, p) => sum + p.quantity, 0);
        draftActivity.push({
          _id: r._id,
          date: new Date(r.date || r.created_at).toLocaleDateString(),
          document: r.receipt_id || 'DRAFT',
          type: 'Receipt',
          source: r.supplier_name || 'Supplier',
          destination: r.warehouse || '-',
          quantity: totalQty,
          status: 'Draft'
        });
      });
    }

    if (!type || type === 'delivery') {
      const draftDeliveries = await DeliveryOrder.find(draftFilter).sort({ created_at: -1 }).limit(5);
      draftDeliveries.forEach(d => {
        const totalQty = d.products.reduce((sum, p) => sum + p.quantity, 0);
        draftActivity.push({
          _id: d._id,
          date: new Date(d.delivery_date || d.created_at).toLocaleDateString(),
          document: d.delivery_id || 'DRAFT',
          type: 'Delivery',
          source: d.warehouse || 'Warehouse',
          destination: d.customer_name || 'Customer',
          quantity: totalQty,
          status: 'Draft'
        });
      });
    }

    if (!type || type === 'transfer') {
      const draftTransfers = await Transfer.find(draftFilter).sort({ created_at: -1 }).limit(5);
      draftTransfers.forEach(t => {
        const totalQty = t.products.reduce((sum, p) => sum + p.quantity, 0);
        const fromLoc = t.products[0]?.from_location || '-';
        const toLoc = t.products[0]?.to_location || '-';
        draftActivity.push({
          _id: t._id,
          date: new Date(t.transfer_date || t.created_at).toLocaleDateString(),
          document: t.transfer_id || 'DRAFT',
          type: 'Transfer',
          source: fromLoc,
          destination: toLoc,
          quantity: totalQty,
          status: 'Draft'
        });
      });
    }

    if (!type || type === 'adjustment') {
      const draftAdjustments = await Adjustment.find(draftFilter).sort({ created_at: -1 }).limit(5);
      draftAdjustments.forEach(a => {
        const totalDiff = a.products.reduce((sum, p) => sum + Math.abs(p.counted_stock - p.system_stock), 0);
        draftActivity.push({
          _id: a._id,
          date: new Date(a.adjustment_date || a.created_at).toLocaleDateString(),
          document: a.adjustment_id || 'DRAFT',
          type: 'Adjustment',
          source: 'Audit Check',
          destination: a.warehouse || '-',
          quantity: totalDiff,
          status: 'Draft'
        });
      });
    }

    // 3) Merge: Draft items first (pending), then completed
    const allActivity = [...draftActivity, ...completedActivity].slice(0, 15);

    res.json(allActivity);
  } catch (error) {
    console.error('Dashboard Activity Error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/dashboard/weekly-stock-trend
router.get('/weekly-stock-trend', async (req, res) => {
  try {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const trendMap = {};
    
    // Initialize base structure for 7 days
    days.forEach(day => {
      trendMap[day] = { day, receipts: 0, deliveries: 0 };
    });

    // Get ledger data from the last 7 days
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

    const entries = await StockLedger.find({ date: { $gte: oneWeekAgo }});
    
    entries.forEach(entry => {
      const dayName = days[new Date(entry.date).getDay()];
      if (entry.type === 'receipt' || (entry.type === 'adjustment' && entry.quantity > 0)) {
        trendMap[dayName].receipts += entry.quantity;
      } else if (entry.type === 'delivery' || (entry.type === 'adjustment' && entry.quantity < 0)) {
        trendMap[dayName].deliveries += Math.abs(entry.quantity);
      }
    });

    // To ensure correct chronological order, we should theoretically sort it from (today - 7) up to today
    // But for a simple dashboard, mapping the static array works fine.
    res.json(Object.values(trendMap));
  } catch (error) {
    console.error('Dashboard Trend Error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/dashboard/category-distribution
router.get('/category-distribution', async (req, res) => {
  try {
    const products = await Product.find({});
    const distribution = {};
    
    products.forEach(p => {
      const productName = p.name || 'Unknown Product';
      if (!distribution[productName]) distribution[productName] = 0;
      distribution[productName] += (p.stock_quantity || 0);
    });

    // Sort by quantity so the biggest slices show up first
    const formattedData = Object.keys(distribution)
      .map(key => ({
        productName: key,
        quantity: distribution[key]
      }))
      .sort((a, b) => b.quantity - a.quantity);

    res.json(formattedData);
  } catch (error) {
    console.error('Dashboard Category Error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/dashboard/low-stock
router.get('/low-stock', async (req, res) => {
  try {
    // Find products where stock is below or equal to reorder level, ignoring out of stock
    const products = await Product.find({
      $expr: { $lte: ['$stock_quantity', '$reorder_level'] },
      stock_quantity: { $gt: 0 }
    }).select('name sku stock_quantity reorder_level warehouse_location');

    res.json(products);
  } catch (error) {
    console.error('Dashboard Low Stock Error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
