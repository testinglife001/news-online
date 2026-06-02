// 📁 controllers/navigationController.js

const Navigation = require("../models/Navigation");

/* ===============================
   GET NAVIGATION (PUBLIC)
================================ */
exports.getNavigation = async (req, res) => {
  const nav = await Navigation.findOne().lean();

  if (!nav) return res.json({ items: [] });

  nav.items.sort((a, b) => a.order - b.order);

  res.json(nav.items);
};

/* ===============================
   ADMIN UPDATE
================================ */
exports.updateNavigation = async (req, res) => {
  const { items } = req.body;

  let nav = await Navigation.findOne();
  if (!nav) nav = new Navigation();

  nav.items = items;
  await nav.save();

  res.json({ message: "Navigation updated", nav });
};

