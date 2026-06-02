const express = require("express");
const controller = require("../controllers/seoImage.controller");

const router = express.Router();

router.get("/", controller.listImages);
router.get("/:idOrPublicId", controller.getImage);
router.post("/webhook/cloudinary", controller.handleCloudinaryWebhook);

router.post("/upload", controller.uploadMiddleware, controller.uploadImage);
router.post("/", controller.createImage);
router.post("/ai", controller.generateImageAiSeo);
router.patch("/:id", controller.updateImage);
router.delete("/:id", controller.deleteImage);
router.post("/:id/schema", controller.generateImageSchema);
router.post("/:id/cloudinary/sync", controller.syncImageCloudinaryMetadata);

module.exports = router;
