// 📁 routes/breakingRoutes.js
const router = require("express").Router();
const ctrl = require("../controllers/breakingController");
const auth = require("../middlewares/auth");

router.get("/breaking", ctrl.getBreaking);

router.post("/breaking", auth.auth, auth.adminOnly, ctrl.createBreaking);
router.put("/breaking/:id", auth.auth, auth.adminOnly, ctrl.updateBreaking);
router.delete("/breaking/:id", auth.auth, auth.adminOnly, ctrl.deleteBreaking);

module.exports = router;