const express = require("express");
const controller = require("../controllers/image.controller");

const router = express.Router();

router.post("/upload", controller.uploadMiddleware, controller.uploadImage);
router.get("/", controller.listImages);
router.get("/:idOrPublicId", controller.getImage);
router.put("/:id", controller.updateImage);
router.patch("/:id", controller.updateImage);
router.delete("/:id", controller.deleteImage);
router.post("/:id/embed-metadata", controller.embedImageMetadata);
router.post("/:id/sync-cloudinary", controller.syncImageCloudinaryMetadata);

module.exports = router;
