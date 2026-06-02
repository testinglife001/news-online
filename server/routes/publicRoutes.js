const router = require("express").Router();
const c = require("../controllers/publicController");

router.get("/author/:name", c.getByAuthor);

module.exports = router;
