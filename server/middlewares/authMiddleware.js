const jwt = require("jsonwebtoken");
const User = require("../models/User");

exports.auth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ success: false, message: "No token provided" });
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select("-password");

    if (!user) {
      return res.status(401).json({ success: false, message: "User not found" });
    }

    req.userInfo = user;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: "Unauthorized" });
  }
};

exports.adminOnly = (req, res, next) => {
  if (!req.userInfo) {
    return res.status(401).json({ success: false, message: "Unauthorized" });
  }

  if (req.userInfo.role !== "admin") {
    return res.status(403).json({ success: false, message: "Admin only access" });
  }

  next();
};

exports.authorOnly = (req, res, next) => {
  if (!req.userInfo) {
    return res.status(401).json({ success: false, message: "Unauthorized" });
  }

  if (req.userInfo.role !== "author" && req.userInfo.role !== "admin") {
    return res.status(403).json({ success: false, message: "Author or Admin access only" });
  }

  next();
};
