// 📁 routes/headerRoutes.js
const router = require("express").Router();
const nav = require("../controllers/headerController");
const auth = require("../middlewares/auth");

router.get("/header/navigation", nav.getHeaderNav);

router.put(
  "/header/navigation",
  auth.auth,
  auth.adminOnly,
  nav.updateHeaderNav
);

module.exports = router;
