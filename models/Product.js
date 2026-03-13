const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  nameAr:      { type: String, required: true },   // e.g. "جيميني برو"
  nameEn:      { type: String, required: true },   // e.g. "Gemini Pro"
  descAr:      { type: String },
  descEn:      { type: String },
  service:     { type: String },                   // e.g. "Google"
  price:       { type: Number, required: true },   // in BHD
  currency:    { type: String, default: 'BHD' },
  duration:    { type: String },                   // "12 شهر" | "مدى الحياة" | "شهر"
  durationEn:  { type: String },                   // "12 Months" | "Lifetime" | "1 Month"
  badge:       { type: String, default: '' },      // "الأكثر طلبًا" etc
  badgeEn:     { type: String, default: '' },
  icon:        { type: String, default: '📦' },    // emoji fallback
  imageUrl:    { type: String, default: '' },
  bgGradient:  { type: String, default: '' },      // CSS gradient for card
  active:      { type: Boolean, default: true },
  featured:    { type: Boolean, default: false },
  sortOrder:   { type: Number, default: 0 },
}, { timestamps: true });

module.exports = mongoose.model('Product', productSchema);
