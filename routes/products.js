const router    = require('express').Router();
const Product   = require('../models/Product');
const adminAuth = require('../middleware/adminAuth');

// GET all active products (public)
router.get('/', async (req, res) => {
  try {
    const products = await Product.find({ active: true }).sort({ sortOrder: 1, createdAt: 1 });
    res.json(products);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Admin only below ─────────────────────────────────────────────

// GET all products (admin)
router.get('/all', adminAuth, async (req, res) => {
  try {
    const products = await Product.find().sort({ sortOrder: 1 });
    res.json(products);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST create product
router.post('/', adminAuth, async (req, res) => {
  try {
    const product = new Product(req.body);
    await product.save();
    res.status(201).json(product);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PUT update product
router.put('/:id', adminAuth, async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!product) return res.status(404).json({ error: 'Not found' });
    res.json(product);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE product
router.delete('/:id', adminAuth, async (req, res) => {
  try {
    await Product.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST seed default products (run once)
router.post('/seed', adminAuth, async (req, res) => {
  try {
    const existing = await Product.countDocuments();
    if (existing > 0) return res.json({ message: 'Already seeded' });

    await Product.insertMany([
      {
        nameAr: 'جيميني برو', nameEn: 'Gemini Pro',
        service: 'Google',
        descAr: 'ذكاء Google بين يديك – استمتع بأقوى نماذج الذكاء الاصطناعي',
        descEn: "Google's AI at your fingertips – enjoy the most powerful AI models",
        price: 7.500, currency: 'BHD',
        duration: '12 شهر', durationEn: '12 Months',
        badge: 'الأكثر طلبًا', badgeEn: 'Most Popular',
        imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8a/Google_Gemini_logo.svg/200px-Google_Gemini_logo.svg.png',
        bgGradient: 'linear-gradient(135deg,#1a237e,#0d0d22)',
        featured: true, sortOrder: 1,
      },
      {
        nameAr: 'تشات جي بي تي برو', nameEn: 'ChatGPT Pro',
        service: 'OpenAI',
        descAr: 'الذكاء الاصطناعي بين يديك – GPT-4o وأحدث النماذج',
        descEn: 'AI at your fingertips – GPT-4o and the latest models',
        price: 2.500, currency: 'BHD',
        duration: 'شهر كامل', durationEn: '1 Month',
        imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/04/ChatGPT_logo.svg/200px-ChatGPT_logo.svg.png',
        bgGradient: 'linear-gradient(135deg,#000,#1a1a1a)',
        featured: false, sortOrder: 2,
      },
      {
        nameAr: 'كانفا برو', nameEn: 'Canva Pro',
        service: 'Canva',
        descAr: 'صمم بدون حدود – قوالب احترافية وأدوات تصميم لا نهاية لها',
        descEn: 'Design without limits – professional templates and endless design tools',
        price: 1.900, currency: 'BHD',
        duration: 'مدى الحياة', durationEn: 'Lifetime',
        imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/bb/Canva_Logo.svg/200px-Canva_Logo.svg.png',
        bgGradient: 'linear-gradient(135deg,#8B5CF6,#06B6D4)',
        featured: false, sortOrder: 3,
      },
    ]);
    res.json({ message: 'Seeded successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
