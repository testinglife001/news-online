const router = require("express").Router();
const controller = require("../controllers/editorProfileController");
const { auth } = require("../middlewares/authMiddleware");

router.get("/profiles", auth, controller.getEditorProfiles);

module.exports = router;
