const express = require("express");
const router = express.Router();

const pagesController = require("../controllers/pagesController");

router.get("/v/:id", pagesController.viewer);
router.get("/g/:groupId", pagesController.viewer);
router.get("/scan", pagesController.viewer);
router.get("/gallery", pagesController.gallery);
router.get("/marker", pagesController.marker);
router.get("/admin", pagesController.admin);

module.exports = router;