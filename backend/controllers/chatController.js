const mongoose = require("mongoose");
const Message = require("../models/Message");
const Project = require("../models/Project");
const User = require("../models/User");

// Get project chat history
const getProjectMessages = async (req, res) => {
  try {
    const { projectId } = req.params;

    if (!mongoose.isValidObjectId(projectId)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }

    const project = await Project.findById(projectId);

    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    const isOwner = project.owner.toString() === req.user._id.toString();

    const isMember = project.members.some(
      member => member.toString() === req.user._id.toString()
    );

    if (!isOwner && !isMember) {
      return res.status(403).json({ message: "Not authorized" });
    }

    const messages = await Message.find({ project: projectId })
      .populate("sender", "name")
      .sort({ createdAt: 1 })
      .limit(200);

    res.json(messages);
  } catch (error) {
    console.error("Project messages error:", error);
    res.status(500).json({ message: "Failed to load messages" });
  }
};

// Get direct message history
const getDirectMessages = async (req, res) => {
  try {
    const { userId } = req.params;

    if (!mongoose.isValidObjectId(userId)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    if (userId === req.user._id.toString()) {
      return res.status(400).json({ message: "Invalid recipient" });
    }

    const recipient = await User.findById(userId);

    if (!recipient) {
      return res.status(404).json({ message: "User not found" });
    }

    const messages = await Message.find({
      project: null,
      $or: [
        { sender: req.user._id, receiver: userId },
        { sender: userId, receiver: req.user._id }
      ]
    })
      .populate("sender", "name")
      .populate("receiver", "name")
      .sort({ createdAt: 1 })
      .limit(200);

    res.json(messages);
  } catch (error) {
    console.error("Direct messages error:", error);
    res.status(500).json({ message: "Failed to load messages" });
  }
};

module.exports = {
  getProjectMessages,
  getDirectMessages
};