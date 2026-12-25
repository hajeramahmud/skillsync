
const express = require("express");
const cors = require("cors");

const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const projectRoutes = require("./routes/projectRoutes");
const applicationRoutes = require("./routes/applicationRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const {
  projectRouter: taskProjectRoutes,
  taskRouter: taskRoutes
} = require("./routes/taskRoutes");
const analyticsRoutes = require("./routes/analyticsRoutes");
const statsRoutes = require("./routes/statsRoutes");

// Chat routes
const chatRoutes = require("./routes/chatRoutes");

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/projects", applicationRoutes);
app.use("/api/projects", taskProjectRoutes);
app.use("/api/projects", analyticsRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/stats", statsRoutes);

// Chat API
app.use("/api/chat", chatRoutes);

app.get("/", (req, res) => {
  res.send("SkillSync API Running...");
});

module.exports = app;
