const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const isText = (value) => typeof value === "string" && value.trim() !== "";

const register = async (req, res) => {
  const { name, email, password } = req.body || {};
  if (![name, email, password].every(isText))
    return res.status(400).json({ message: "Name, email and password are required" });

  const userExists = await User.findOne({ email });
  if (userExists) return res.status(400).json({ message: "Email already used" });

  const hashed = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, password: hashed });

  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "7d" });

  res.status(201).json({ token, name: user.name, email: user.email });
};

const login = async (req, res) => {
  const { email, password } = req.body || {};
  if (![email, password].every(isText))
    return res.status(400).json({ message: "Email and password are required" });

  const user = await User.findOne({ email });
  if (!user) return res.status(400).json({ message: "Invalid email or password" });

  const match = await bcrypt.compare(password, user.password);
  if (!match) return res.status(400).json({ message: "Invalid email or password" });

  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "7d" });

  res.json({ token, name: user.name, email: user.email });
};

module.exports = { register, login };
