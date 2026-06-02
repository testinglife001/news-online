const router = require("express").Router();
const upload = require("../controllers/uploadController");

router.post("/upload", upload.uploadMiddleware, upload.uploadImage);

module.exports = router;
