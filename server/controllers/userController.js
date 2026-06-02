const User = require("../models/User");
const bcrypt = require("bcrypt");

exports.list = async (req, res) => {
  try {
    const { page = 1, limit = 20, search, role } = req.query;
    const query = {};
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ];
    }
    if (role) query.role = role;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [users, total] = await Promise.all([
      User.find(query).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)).select("-password"),
      User.countDocuments(query),
    ]);
    res.json({
      success: true,
      data: users,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    console.error("User list error:", error);
    res.status(500).json({ success: false, message: "Failed to load users" });
  }
};

exports.get = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("-password");
    if (!user) return res.status(404).json({ success: false, message: "User not found" });
    res.json({ success: true, data: user });
  } catch (error) {
    console.error("User get error:", error);
    res.status(500).json({ success: false, message: "Failed to load user" });
  }
};

exports.create = async (req, res) => {
  try {
    const { name, email, password, role, image, category } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: "Name, email, and password required" });
    }
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ success: false, message: "Email already in use" });
    }
    const user = await User.create({ name, email, password, role: role || "user", image, category });
    const { password: _, ...safe } = user.toObject();
    res.status(201).json({ success: true, data: safe });
  } catch (error) {
    console.error("User create error:", error);
    res.status(500).json({ success: false, message: "Failed to create user" });
  }
};

exports.update = async (req, res) => {
  try {
    const { name, email, password, role, image, category } = req.body;
    const update = {};
    if (name !== undefined) update.name = name;
    if (email !== undefined) update.email = email;
    if (role !== undefined) update.role = role;
    if (image !== undefined) update.image = image;
    if (category !== undefined) update.category = category;

    if (password) {
      update.password = await bcrypt.hash(password, 12);
    }

    const user = await User.findByIdAndUpdate(req.params.id, update, { new: true }).select("-password");
    if (!user) return res.status(404).json({ success: false, message: "User not found" });
    res.json({ success: true, data: user });
  } catch (error) {
    console.error("User update error:", error);
    res.status(500).json({ success: false, message: "Failed to update user" });
  }
};

exports.remove = async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: "User not found" });
    res.json({ success: true, message: "User deleted" });
  } catch (error) {
    console.error("User delete error:", error);
    res.status(500).json({ success: false, message: "Failed to delete user" });
  }
};

exports.updateRole = async (req, res) => {
  try {
    const { role } = req.body;
    if (!["admin", "author", "user"].includes(role)) {
      return res.status(400).json({ success: false, message: "Invalid role" });
    }
    const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true }).select("-password");
    if (!user) return res.status(404).json({ success: false, message: "User not found" });
    res.json({ success: true, data: user });
  } catch (error) {
    console.error("User role update error:", error);
    res.status(500).json({ success: false, message: "Failed to update role" });
  }
};
