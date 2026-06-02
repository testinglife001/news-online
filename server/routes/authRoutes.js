// routes/authRoutes.js

const authController = require('../controllers/authController');
const { authLimiter } = require('../middlewares/rateLimiter');

const router = require('express').Router();

router.post('/login', authLimiter, authController.login );
router.post('/register', authLimiter, authController.register );
router.post('/forgot-password', authLimiter, authController.forgotPassword);
router.post('/reset-password', authLimiter, authController.resetPassword);

// routes/authRoutes.js
const authMiddleware = require("../middlewares/authMiddleware");

router.get("/me", authMiddleware.auth, (req, res) => {
  res.json({ user: req.userInfo });
});


module.exports = router;
