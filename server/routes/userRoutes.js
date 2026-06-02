const router = require("express").Router();
const { auth, adminOnly } = require("../middlewares/authMiddleware");
const userController = require("../controllers/userController");

router.use(auth, adminOnly);

router.get("/", userController.list);
router.get("/:id", userController.get);
router.post("/", userController.create);
router.put("/:id", userController.update);
router.delete("/:id", userController.remove);
router.patch("/:id/role", userController.updateRole);

module.exports = router;
