import express from "express";
import { optionalAuth, requireAuth } from "../middleware/auth.js";
import SupportRequest from "../models/SupportRequest.js";
import User from "../models/User.js";

const router = express.Router();

router.post("/support", optionalAuth, async (req, res) => {
  try {
    const type = String(req.body.type || "help");
    const message = String(req.body.message || "").trim();
    if (message.length < 10) {
      return res.status(400).json({ error: "Please enter at least 10 characters in your message" });
    }
    if (!["help", "bug", "feature", "feedback"].includes(type)) {
      return res.status(400).json({ error: "Invalid request type" });
    }

    const created = await SupportRequest.create({
      user_id: req.user?._id || null,
      name: req.user?.full_name || String(req.body.name || "").trim(),
      email: req.user?.email || String(req.body.email || "").trim(),
      type,
      message,
      status: "open",
    });

    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ error: err.message || "Could not submit support request" });
  }
});

router.get("/support", requireAuth, async (req, res) => {
  const items = await SupportRequest.find({ user_id: req.user._id }).sort({ created_at: -1 });
  res.json(items);
});

router.get("/admin/stats", requireAuth, async (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ error: "Admin access required" });
  }
  const profileCount = await User.countDocuments();
  res.json({ profileCount });
});

export default router;
