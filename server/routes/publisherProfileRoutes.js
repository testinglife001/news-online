const router = require("express").Router();
const controller = require("../controllers/publisherProfileController");
const { auth, adminOnly } = require("../middlewares/authMiddleware");
const { validateObjectIdParam } = require("../middlewares/objectId");

router.get("/", auth, adminOnly, controller.listPublisherProfiles);
router.get("/:id", auth, adminOnly, validateObjectIdParam("id"), controller.getPublisherProfile);
router.post("/", auth, adminOnly, controller.createPublisherProfile);
router.put("/:id", auth, adminOnly, validateObjectIdParam("id"), controller.updatePublisherProfile);
router.delete("/:id", auth, adminOnly, validateObjectIdParam("id"), controller.deletePublisherProfile);

module.exports = router;
