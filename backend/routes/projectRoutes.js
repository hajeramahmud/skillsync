
const express = require("express");
const router = express.Router();

const {
  createProject,
  getAllProjects,
  getProject,
  updateProject,
  deleteProject,
  getProjectRecommendations
} = require("../controllers/projectController");

const { protect } = require("../middleware/authMiddleware");
const { requireProjectOwner } = require("../middleware/projectOwner");

router.get("/", getAllProjects);

// Skill-based recommendations (JWT protected)
router.get(
  "/:id/recommendations",
  protect,
  getProjectRecommendations
);

router.get("/:id", getProject);

router.post("/", protect, createProject);
router.put("/:id", protect, requireProjectOwner, updateProject);
router.delete("/:id", protect, requireProjectOwner, deleteProject);

module.exports = router;