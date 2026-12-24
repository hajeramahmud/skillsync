const express = require("express");
const router = express.Router();
const { applyToProject, getApplications, updateStatus } = require("../controllers/applicationController");
const { protect } = require("../middleware/authMiddleware");
const { requireProjectOwner } = require("../middleware/projectOwner");

router.post("/:id/apply", protect, applyToProject);
router.get("/:id/applications", protect, requireProjectOwner, getApplications);
router.put("/status/:id", protect, updateStatus);

module.exports = router;
