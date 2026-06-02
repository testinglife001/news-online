// 📁 controllers/headerController.js
const Header = require("../models/Header");

/* ================= PUBLIC ================= */
exports.getHeaderNav = async (req, res) => {
  const nav = await Header.findOne({ location: "header" });
  res.json(nav?.items || []);
};

/* ================= ADMIN ================= */
exports.updateHeaderNav = async (req, res) => {
  let nav = await Header.findOne({ location: "header" });

  if (!nav) {
    nav = await Header.create({
      location: "header",
      items: req.body.items
    });
  } else {
    nav.items = req.body.items;
    await nav.save();
  }

  res.json({ message: "Header updated" });
};
