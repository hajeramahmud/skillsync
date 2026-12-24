const mongoose = require("mongoose");

const User = require("../models/User");
const Project = require("../models/Project");
const Task = require("../models/Task");

const getAllUsers = async (req, res) => {
  const users = await User.find().select("-password");
  res.json(users);
};

const getProfile = async (req, res) => {
  res.json(req.user);
};

const updateProfile = async (req, res) => {
  const { name, bio, skills, profilePicture } = req.body;

  const user = await User.findByIdAndUpdate(
    req.user._id,
    { name, bio, skills , profilePicture},
    { new: true }
  ).select("-password");

  res.json(user);
};

const getPublicProfile = async (req, res) => {
  const user = await User.findById(req.params.userId).select("-password");
  if (!user) return res.status(404).json({ message: "User not found" });
  res.json(user);
};
const getUserProjects = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.userId))
    return res.status(400).json({ message: "Invalid user ID" });

  const projects = await Project.find({
    $or: [
      { owner: req.params.userId },
      { members: req.params.userId },
    ],
  })
    .populate("owner", "name email")
    .populate("members", "name email");

  const userId = new mongoose.Types.ObjectId(req.params.userId);
  const counts = await Task.aggregate([
    { $match: { project: { $in: projects.map((p) => p._id) } } },
    {
      $group: {
        _id: "$project",
        created: { $sum: { $cond: [{ $eq: ["$createdBy", userId] }, 1, 0] } },
        completed: { $sum: { $cond: [{ $eq: ["$completedBy", userId] }, 1, 0] } },
        teamCompleted: { $sum: { $cond: [{ $eq: ["$status", "done"] }, 1, 0] } },
      },
    },
  ]);
  const countsByProject = new Map(counts.map(({ _id, ...rest }) => [_id.toString(), rest]));

  res.json(
    projects.map((p) => ({
      ...p.toObject(),
      contribution: countsByProject.get(p._id.toString()) || {
        created: 0,
        completed: 0,
        teamCompleted: 0,
      },
    }))
  );
};

module.exports = {
  getAllUsers,
  getProfile,
  updateProfile,
  getPublicProfile,
  getUserProjects,
};