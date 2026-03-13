/**
 * Payment route – Tap Payments (BenefitPay Bahrain)
 * Docs: https://developers.tap.company/reference/create-a-charge
 *
 * BenefitPay source ID: src_bh.benefitpay
 */
const router = require('express').Router();
const axios  = require('axios');
const Order  = require('../models/Order');

const TAP_BASE = 'https://api.tap.company/v2';

// POST /api/payment/initiate
// Called after order is created – initiates Tap charge and returns redirect URL
router.post('/initiate', async (req, res) => {
  try {
    const { orderId } = req.body;
    if (!orderId) return res.status(400).json({ error: 'orderId required' });

    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    if (order.paymentStatus === 'paid') return res.status(400).json({ error: 'Already paid' });

    const siteUrl = process.env.SITE_URL || 'http://localhost:3000';

    // Parse phone – strip leading 0 or country code
    let phone = order.customerPhone.replace(/\D/g, '');
    if (phone.startsWith('973')) phone = phone.slice(3);
    if (phone.startsWith('0'))   phone = phone.slice(1);

    const payload = {
      amount:            order.productPrice,
      currency:          order.currency || 'BHD',
      customer_initiated: true,
      threeDSecure:      true,
      save_card:         false,
      description:       `${order.productName} – ${order.duration || ''}`,
      metadata:          { orderId: order._id.toString(), orderNumber: order.orderNumber },
      reference: {
        transaction: order.orderNumber,
        order:       order.orderNumber,
      },
      customer: {
        first_name: order.customerName.split(' ')[0],
        last_name:  order.customerName.split(' ').slice(1).join(' ') || '-',
        phone:      { country_code: '973', number: phone },
        ...(order.customerEmail ? { email: order.customerEmail } : {}),
      },
      source: { id: 'src_bh.benefitpay' },   // BenefitPay Bahrain
      post:     { url: `${siteUrl}/api/payment/webhook` },
      redirect: { url: `${siteUrl}/success.html?orderId=${order._id}` },
    };

    const { data } = await axios.post(`${TAP_BASE}/charges`, payload, {
      headers: {
        Authorization: `Bearer ${process.env.TAP_SECRET_KEY}`,
        'Content-Type': 'application/json',
      },
    });

    // Save charge ID on order
    order.tapChargeId  = data.id;
    order.tapResponse  = data;
    order.paymentStatus = 'pending';
    await order.save();

    // Return redirect URL to frontend
    const redirectUrl = data.transaction?.url || data.redirect?.url;
    if (!redirectUrl) throw new Error('No redirect URL from Tap');

    res.json({ redirectUrl, chargeId: data.id });
  } catch (err) {
    console.error('Payment initiation error:', err.response?.data || err.message);
    res.status(500).json({ error: err.response?.data?.message || err.message });
  }
});

// POST /api/payment/webhook  – Tap sends payment result here
router.post('/webhook', async (req, res) => {
  try {
    const charge = req.body;
    if (!charge || !charge.id) return res.sendStatus(400);

    const order = await Order.findOne({ tapChargeId: charge.id });
    if (!order) {
      console.warn('Webhook: order not found for charge', charge.id);
      return res.sendStatus(200); // ack anyway
    }

    const tapStatus = charge.status?.toLowerCase();

    if (tapStatus === 'captured' || tapStatus === 'authorized') {
      order.paymentStatus = 'paid';
      if (order.status === 'new') order.status = 'processing';
    } else if (tapStatus === 'failed' || tapStatus === 'declined' || tapStatus === 'cancelled') {
      order.paymentStatus = 'failed';
    } else if (tapStatus === 'refunded') {
      order.paymentStatus = 'refunded';
    }

    order.tapResponse = charge;
    await order.save();

    res.sendStatus(200);
  } catch (err) {
    console.error('Webhook error:', err.message);
    res.sendStatus(500);
  }
});

// GET /api/payment/verify/:chargeId – Frontend polls to confirm payment
router.get('/verify/:chargeId', async (req, res) => {
  try {
    const { data } = await axios.get(`${TAP_BASE}/charges/${req.params.chargeId}`, {
      headers: { Authorization: `Bearer ${process.env.TAP_SECRET_KEY}` },
    });

    const order = await Order.findOne({ tapChargeId: data.id });
    if (!order) return res.status(404).json({ error: 'Order not found' });

    res.json({
      status:       data.status,
      orderNumber:  order.orderNumber,
      productName:  order.productName,
      amount:       order.productPrice,
      currency:     order.currency,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
