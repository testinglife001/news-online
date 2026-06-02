const express = require("express");
const { indexNowStatus, submitIndexing } = require("../controllers/indexing.controller");

const router = express.Router();

router.get("/status", indexNowStatus);
router.post("/", submitIndexing);
router.post("/submit", submitIndexing);

module.exports = router;
