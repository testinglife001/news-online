const router = require("express").Router();
const ai = require("../controllers/editorAiController");
const { auth, authorOnly, adminOnly } = require("../middlewares/authMiddleware");

router.post("/editor/generate", auth, authorOnly, ai.generate);
router.post("/editor/summarize", auth, authorOnly, ai.summarize);
router.post("/editor/rewrite", auth, authorOnly, ai.rewrite);
router.post("/editor/grammar", auth, authorOnly, ai.grammar);
router.post("/editor/seo", auth, authorOnly, ai.seo);
router.get("/editor/history", auth, authorOnly, ai.history);
router.get("/editor/stats", auth, adminOnly, ai.stats);

module.exports = router;
