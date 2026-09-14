const express = require("express");
const router = express.Router();

const qrController = require("../controllers/qrController");
const { asyncHandler } = require("../lib/utils");

router.get("/qr/:id", asyncHandler(qrController.getQr));
router.get("/group-qr/:groupId", asyncHandler(qrController.getGroupQr));

module.exports = router;