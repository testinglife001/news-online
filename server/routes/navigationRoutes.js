// 📁 routes/navigationRoutes.js
// 📁 routes/navigationRoutes.js
// 🟥 3️⃣ Routes
// 📁 routes/navigationRoutes.js

const router = require("express").Router();
const ctrl = require("../controllers/navigationController");
const auth = require("../middlewares/authMiddleware");

router.get("/navigation", ctrl.getNavigation);
router.put("/navigation", auth.auth, auth.adminOnly, ctrl.updateNavigation);

module.exports = router;

/*
const router = require("express").Router();
const nav = require("../controllers/navigationController");
const auth = require("../middlewares/auth");

router.get("/navigation/header", nav.getHeaderNav);

router.put(
  "/navigation/header",
  auth.auth,
  auth.adminOnly,
  nav.updateHeaderNav
);

module.exports = router;
*/
