const express = require("express");
const router = express.Router();

const itemsController = require("../controllers/itemsController");
const { requireAuth, optionalAuth } = require("../lib/auth");
const { getUploader } = require("../lib/upload");
const { asyncHandler } = require("../lib/utils");
const { validate, uploadBodySchema, itemPatchSchema } = require("../lib/validation");

const upload = getUploader();

router.post("/upload", requireAuth, upload.single("gif"), validate(uploadBodySchema), asyncHandler(itemsController.uploadItem));
router.get("/item/:id", optionalAuth, asyncHandler(itemsController.getItem));
router.get("/group/:groupId", optionalAuth, asyncHandler(itemsController.getGroup));
router.get("/items", requireAuth, asyncHandler(itemsController.listItems));
router.patch("/items/:id", requireAuth, validate(itemPatchSchema), asyncHandler(itemsController.patchItem));
router.delete("/items/:id", requireAuth, asyncHandler(itemsController.deleteItem));

module.exports = router;