const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  orderNumber: { type: String, unique: true },   // e.g. SBH-0001

  // Customer info
  customerName:  { type: String, required: true },
  customerPhone: { type: String, required: true },
  customerEmail: { type: String, default: '' },

  // Product
  productId:     { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
  productName:   { type: String, required: true },
  productPrice:  { type: Number, required: true },
  currency:      { type: String, default: 'BHD' },
  duration:      { type: String },              // e.g. "12 شهر", "مدى الحياة"

  // Payment
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'failed', 'refunded'],
    default: 'pending'
  },
  tapChargeId:   { type: String, default: '' },  // Tap Payments charge ID
  tapResponse:   { type: Object, default: {} },   // full Tap response

  // Fulfillment
  status: {
    type: String,
    enum: ['new', 'processing', 'delivered', 'cancelled'],
    default: 'new'
  },
  deliveryNote: { type: String, default: '' },    // account details sent to customer
  adminNotes:   { type: String, default: '' },

}, { timestamps: true });

// Auto-generate order number
orderSchema.pre('save', async function(next) {
  if (!this.orderNumber) {
    const count = await mongoose.model('Order').countDocuments();
    this.orderNumber = `SBH-${String(count + 1).padStart(4, '0')}`;
  }
  next();
});

module.exports = mongoose.model('Order', orderSchema);
