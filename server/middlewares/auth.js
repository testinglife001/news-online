// 🚀 4. JWT AUTH MIDDLEWARE
// 📁 middlewares/auth.js
// 📁 middlewares/auth.js
const jwt = require("jsonwebtoken");

exports.auth = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ msg: "Unauthorized" });

  const decoded = jwt.verify(token, process.env.JWT_SECRET);
  req.userInfo = decoded;
  next();
};

exports.adminOnly = (req, res, next) => {
  if (req.userInfo?.role !== "admin") {
    return res.status(403).json({ msg: "Admin only access" });
  }
  next();
};
