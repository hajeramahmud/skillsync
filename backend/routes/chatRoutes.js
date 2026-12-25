const express = require("express");
const router = express.Router();

const {
  getProjectMessages,
  getDirectMessages
} = require("../controllers/chatController");

const { protect } = require("../middleware/authMiddleware");

// Project group chat history
router.get("/project/:projectId", protect, getProjectMessages);

// Direct message history
router.get("/direct/:userId", protect, getDirectMessages);

module.exports = router;