const mongoose = require("mongoose"); // MongoDB ODM library
const Users = require("../models/users");
const express = require("express"); // Express.js web framework
const bcrypt = require("bcrypt");
const saltRounds = 5;
const requireLogin = require("../middleware/auth");
const router = express.Router();
// Creating an instance of the Express application
const app = express();

router.post("/login", async (req, res) => {
  const { user_name, password } = req.body; // parsed from JSON

  const user = await Users.findOne({ user_name });
  if (!user) {
    return res.status(401).json({ message: "User information incorrect" });
  }

  const match = await bcrypt.compare(password, user.password);
  if (!match) {
    return res.status(401).json({ message: "Password incorrect" });
  }

  req.session.user_name = user_name; // store login in the session
  req.session.userId = user._id;
  res.json({ message: "User Logged In" });
});

router.post("/add_user", async (req, res) => {
  const { user_name, password, email } = req.body;

  const exists = await Users.findOne({ user_name });
  if (exists) {
    return res.status(409).json({ message: "User already exists" });
  }

  const hashedpwd = await bcrypt.hash(password, saltRounds);
  await new Users({ user_name, password: hashedpwd, email }).save();
  res.status(201).json({ message: "User added successfully" });
});
router.get("/me", requireLogin, async (req, res) => {
  try {
    const user = await Users.findOne({
      user_name: req.session.user_name,
    }).select("user_name email");
    if (!user) return res.status(401).json({ message: "User not found" });
    res.json({ user_name: user.user_name, email: user.email });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET endpoint for user logout
router.get("/logout", async (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error(err);
    } else {
      res.cookie("username", "", { expires: new Date(0) });
      res.redirect("/");
    }
  });
});
module.exports = router;
