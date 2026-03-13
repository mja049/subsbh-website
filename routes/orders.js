const router    = require('express').Router();
const Order     = require('../models/Order');
const Product   = require('../models/Product');
const adminAuth = require('../middleware/adminAuth');

// POST create new order (public – called from checkout)
router.post('/', async (req, res) => {
  try {
    const { customerName, customerPhone, customerEmail, productId } = req.body;

    if (!customerName || !customerPhone || !productId) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const product = await Product.findById(productId);
    if (!product || !product.active) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const order = new Order({
      customerName,
      customerPhone,
      customerEmail: customerEmail || '',
      productId: product._id,
      productName: product.nameEn,
      productPrice: product.price,
      currency: product.currency,
      duration: product.duration,
    });
    await order.save();

    res.status(201).json({ orderId: order._id, orderNumber: order.orderNumber });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET single order status (public – for success page polling)
router.get('/:id/status', async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).select('orderNumber paymentStatus status productName productPrice currency');
    if (!order) return res.status(404).json({ error: 'Not found' });
    res.json(order);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Admin only ───────────────────────────────────────────────────

// GET all orders (admin)
router.get('/', adminAuth, async (req, res) => {
  try {
    const { status, paymentStatus, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (paymentStatus) filter.paymentStatus = paymentStatus;

    const [orders, total] = await Promise.all([
      Order.find(filter).sort({ createdAt: -1 }).limit(+limit).skip((+page - 1) * +limit),
      Order.countDocuments(filter),
    ]);
    res.json({ orders, total, page: +page, pages: Math.ceil(total / +limit) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET stats (admin)
router.get('/stats/summary', adminAuth, async (req, res) => {
  try {
    const [total, paid, pending, delivered, revenue] = await Promise.all([
      Order.countDocuments(),
      Order.countDocuments({ paymentStatus: 'paid' }),
      Order.countDocuments({ paymentStatus: 'pending' }),
      Order.countDocuments({ status: 'delivered' }),
      Order.aggregate([
        { $match: { paymentStatus: 'paid' } },
        { $group: { _id: null, total: { $sum: '$productPrice' } } },
      ]),
    ]);
    res.json({
      totalOrders: total,
      paidOrders: paid,
      pendingOrders: pending,
      deliveredOrders: delivered,
      totalRevenue: revenue[0]?.total || 0,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH update order (admin – change status, add delivery note)
router.patch('/:id', adminAuth, async (req, res) => {
  try {
    const allowed = ['status', 'deliveryNote', 'adminNotes', 'paymentStatus'];
    const update = {};
    allowed.forEach(k => { if (req.body[k] !== undefined) update[k] = req.body[k]; });

    const order = await Order.findByIdAndUpdate(req.params.id, update, { new: true });
    if (!order) return res.status(404).json({ error: 'Not found' });
    res.json(order);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
