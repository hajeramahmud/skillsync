const mongoose = require("mongoose");
const Project = require("../models/Project");

// Use after `protect`. Loads the project into req.project if the user owns it.
const requireProjectOwner = async (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id))
    return res.status(400).json({ message: "Invalid project ID" });

  const project = await Project.findById(req.params.id);
  if (!project) return res.status(404).json({ message: "Project not found" });

  if (project.owner.toString() !== req.user._id.toString())
    return res.status(403).json({ message: "Not allowed" });

  req.project = project;
  next();
};

module.exports = { requireProjectOwner };
