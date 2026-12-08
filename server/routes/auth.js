import crypto from "node:crypto";
import express from "express";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import { requireAuth, signToken } from "../middleware/auth.js";

const router = express.Router();

router.post("/signup", async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    const full_name = String(req.body.full_name || req.body.name || "").trim();
    const college_name = String(req.body.college_name || req.body.college || "").trim();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: "Enter a valid email address" });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: "Password must be at least 8 characters" });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ error: "An account with this email already exists" });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      email,
      passwordHash,
      full_name,
      college_name,
      role: "student",
    });

    const token = signToken(user);
    return res.status(201).json({ token, user: user.toSafeJSON() });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Could not create account" });
  }
});

router.post("/login", async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const matches = await bcrypt.compare(password, user.passwordHash);
    if (!matches) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const token = signToken(user);
    return res.json({ token, user: user.toSafeJSON() });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Login failed" });
  }
});

router.get("/me", requireAuth, (req, res) => {
  res.json({ user: req.user.toSafeJSON() });
});

router.put("/profile", requireAuth, async (req, res) => {
  try {
    const allowedFields = [
      "full_name",
      "college_name",
      "monthly_allowance",
      "currency",
      "language",
      "theme",
      "notifications_enabled",
      "profile_photo_url",
    ];

    const updates = {};
    for (const key of allowedFields) {
      if (req.body[key] !== undefined) {
        updates[key] = req.body[key];
      }
    }

    if (updates.monthly_allowance !== undefined && updates.monthly_allowance !== null && updates.monthly_allowance !== "") {
      const allowance = Number(updates.monthly_allowance);
      if (!Number.isFinite(allowance) || allowance < 0) {
        return res.status(400).json({ error: "Monthly allowance must be zero or positive" });
      }
      updates.monthly_allowance = allowance;
    } else if (updates.monthly_allowance === "") {
      updates.monthly_allowance = null;
    }

    if (updates.currency && !["INR", "USD", "EUR", "GBP", "AUD", "CAD"].includes(updates.currency)) {
      return res.status(400).json({ error: "Unsupported currency" });
    }
    if (updates.language && !["en", "hi"].includes(updates.language)) {
      return res.status(400).json({ error: "Unsupported language" });
    }
    if (updates.theme && !["light", "dark"].includes(updates.theme)) {
      return res.status(400).json({ error: "Unsupported theme" });
    }

    const updated = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true });
    return res.json({ user: updated.toSafeJSON() });
  } catch (err) {
    return res.status(400).json({ error: err.message || "Could not update profile" });
  }
});

router.post("/change-password", requireAuth, async (req, res) => {
  try {
    const currentPassword = String(req.body.currentPassword || "");
    const newPassword = String(req.body.newPassword || "");

    if (newPassword.length < 8) {
      return res.status(400).json({ error: "New password must be at least 8 characters" });
    }

    const valid = await bcrypt.compare(currentPassword, req.user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: "Current password is incorrect" });
    }

    req.user.passwordHash = await bcrypt.hash(newPassword, 10);
    await req.user.save();
    return res.json({ message: "Password updated successfully" });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Could not update password" });
  }
});

router.post("/reset-password", async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const token = String(req.body.token || "").trim();
    const newPassword = String(req.body.newPassword || "");

    if (token && newPassword) {
      if (newPassword.length < 8) {
        return res.status(400).json({ error: "Password must be at least 8 characters" });
      }
      const user = await User.findOne({
        resetToken: token,
        resetTokenExpires: { $gt: new Date() },
      });
      if (!user) {
        return res.status(400).json({ error: "Reset token is invalid or expired" });
      }
      user.passwordHash = await bcrypt.hash(newPassword, 10);
      user.resetToken = null;
      user.resetTokenExpires = null;
      await user.save();
      return res.json({ message: "Password has been reset. You can now log in." });
    }

    if (!email) {
      return res.status(400).json({ error: "Enter your email address" });
    }

    const user = await User.findOne({ email });
    if (user) {
      const resetToken = crypto.randomBytes(16).toString("hex");
      user.resetToken = resetToken;
      user.resetTokenExpires = new Date(Date.now() + 30 * 60 * 1000);
      await user.save();
      return res.json({
        message: "Password reset token generated for this account.",
        resetToken,
      });
    }

    return res.json({ message: "If an account exists for that email, a reset token has been prepared." });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Could not process reset request" });
  }
});

router.post("/logout", (_req, res) => {
  res.json({ ok: true });
});

export default router;
