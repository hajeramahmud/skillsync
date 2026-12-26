
const dns = require("dns");

dns.setServers(["8.8.8.8", "8.8.4.4"]);

require("dotenv").config();

const http = require("http");
const jwt = require("jsonwebtoken");
const { Server } = require("socket.io");

const app = require("./app");
const connectDB = require("./config/db");
const User = require("./models/User");
const Project = require("./models/Project");
const Message = require("./models/Message");
const Notification = require("./models/Notification");

const PORT = process.env.PORT || 5000;

const httpServer = http.createServer(app);

const io = new Server(httpServer, {
  cors: {
   
        origin: [
      "http://localhost:5173",
      "https://skillsync-lac-nu.vercel.app"
    ],
    methods: ["GET", "POST"]
  }
});

app.set("io", io);

// JWT Authentication
io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;

    if (!token) {
      return next(new Error("Authentication required"));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select("_id name");

    if (!user) {
      return next(new Error("User not found"));
    }

    socket.data.userId = user._id.toString();
    socket.data.userName = user.name;

    next();
  } catch (error) {
    next(new Error("Invalid or expired token"));
  }
});

io.on("connection", (socket) => {
  const userId = socket.data.userId;

  console.log("Authenticated socket connected:", userId);

  // Private user room
  socket.join(`user:${userId}`);

  // Join project chat
  socket.on("join-project", async (projectId, callback) => {
    try {
      if (!projectId || !/^[a-f\d]{24}$/i.test(projectId)) {
        return callback?.({ success: false, message: "Invalid project ID" });
      }

      const project = await Project.findById(projectId);

      if (!project) {
        return callback?.({ success: false, message: "Project not found" });
      }

      const isOwner = project.owner.toString() === userId;
      const isMember = project.members.some(
        member => member.toString() === userId
      );

      if (!isOwner && !isMember) {
        return callback?.({ success: false, message: "Not authorized" });
      }

      socket.join(`project:${projectId}`);

      callback?.({ success: true, message: "Joined project chat" });
    } catch (error) {
      console.error("Join project error:", error);
      callback?.({ success: false, message: "Could not join project chat" });
    }
  });

  // Send project group message
  socket.on("send-project-message", async (data, callback) => {
    try {
      const { projectId, text } = data || {};

      if (
        !projectId ||
        !/^[a-f\d]{24}$/i.test(projectId) ||
        typeof text !== "string" ||
        !text.trim() ||
        text.trim().length > 2000
      ) {
        return callback?.({ success: false, message: "Invalid message" });
      }

      const project = await Project.findById(projectId);

      if (!project) {
        return callback?.({ success: false, message: "Project not found" });
      }

      const isOwner = project.owner.toString() === userId;
      const isMember = project.members.some(
        member => member.toString() === userId
      );

      if (!isOwner && !isMember) {
        return callback?.({ success: false, message: "Not authorized" });
      }

      const savedMessage = await Message.create({
        sender: userId,
        project: projectId,
        text: text.trim()
      });

      const populatedMessage = await Message.findById(savedMessage._id)
        .populate("sender", "name");

      io.to(`project:${projectId}`).emit(
        "new-project-message",
        populatedMessage
      );

      callback?.({ success: true });
    } catch (error) {
      console.error("Send project message error:", error);
      callback?.({ success: false, message: "Message could not be sent" });
    }
  });

  // Send direct message + save persistent notification
  socket.on("send-direct-message", async (data, callback) => {
    try {
      const { receiverId, text } = data || {};

      if (
        !receiverId ||
        !/^[a-f\d]{24}$/i.test(receiverId) ||
        receiverId === userId ||
        typeof text !== "string" ||
        !text.trim() ||
        text.trim().length > 2000
      ) {
        return callback?.({ success: false, message: "Invalid message" });
      }

      const receiver = await User.findById(receiverId).select("_id name");

      if (!receiver) {
        return callback?.({ success: false, message: "Recipient not found" });
      }

      // Save direct message
      const savedMessage = await Message.create({
        sender: userId,
        receiver: receiverId,
        text: text.trim()
      });

      const populatedMessage = await Message.findById(savedMessage._id)
        .populate("sender", "name")
        .populate("receiver", "name");

      // Save notification in MongoDB even if receiver is offline
      const savedNotification = await Notification.create({
        user: receiverId,
        message: `New message from ${socket.data.userName}`,
        type: "direct-message",
        senderId: userId
      });

      // Deliver message to sender and receiver
      io.to(`user:${userId}`)
        .to(`user:${receiverId}`)
        .emit("new-direct-message", populatedMessage);

      // Real-time website notification for receiver
      io.to(`user:${receiverId}`).emit(
        "new-notification",
        savedNotification
      );

      callback?.({ success: true });
    } catch (error) {
      console.error("Direct message error:", error);
      callback?.({ success: false, message: "Message could not be sent" });
    }
  });

  socket.on("disconnect", () => {
    console.log("Socket disconnected:", userId);
  });
});

const startServer = async () => {
  try {
    await connectDB();

    httpServer.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Database connection failed:", error.message);
    process.exit(1);
  }
};

startServer();
