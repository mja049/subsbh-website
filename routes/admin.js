const router  = require('express').Router();
const jwt     = require('jsonwebtoken');
const adminAuth = require('../middleware/adminAuth');

// POST /api/admin/login
router.post('/login', (req, res) => {
  const { username, password } = req.body;
  if (
    username === process.env.ADMIN_USERNAME &&
    password === process.env.ADMIN_PASSWORD
  ) {
    const token = jwt.sign({ role: 'admin' }, process.env.JWT_SECRET, { expiresIn: '12h' });
    return res.json({ token });
  }
  res.status(401).json({ error: 'Invalid credentials' });
});

// GET /api/admin/me – verify token
router.get('/me', adminAuth, (req, res) => {
  res.json({ ok: true, role: req.admin.role });
});

module.exports = router;
