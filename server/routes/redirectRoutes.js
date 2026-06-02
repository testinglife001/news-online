const router = require("express").Router();
const { auth, adminOnly } = require("../middlewares/authMiddleware");
const controller = require("../controllers/redirectController");

router.use(auth, adminOnly);

router.get("/", controller.list);
router.get("/:id", controller.get);
router.post("/", controller.create);
router.put("/:id", controller.update);
router.delete("/:id", controller.remove);
router.post("/import", controller.importCsv);
router.get("/export/csv", controller.exportCsv);

module.exports = router;
