import fs from "node:fs";
import path from "node:path";
import express from "express";
import multer from "multer";
import { requireAuth } from "../middleware/auth.js";
import Expense from "../models/Expense.js";
import Receipt from "../models/Receipt.js";

const router = express.Router();
router.use(requireAuth);

const uploadsDir = path.resolve(process.cwd(), "uploads", "receipts");
fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const safeName = (file.originalname || "receipt.jpg").replace(/[^a-zA-Z0-9._-]/g, "_");
    cb(null, `${req.user._id}-${Date.now()}-${safeName}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 8 * 1024 * 1024 },
});

router.get("/", async (req, res) => {
  const items = await Receipt.find({ user_id: req.user._id }).sort({ created_at: -1 });
  res.json(items);
});

router.post("/", upload.single("receipt"), async (req, res) => {
  try {
    const amount = Number(req.body.amount);
    const merchant = String(req.body.merchant || "").trim() || "Receipt expense";
    const receipt_date = String(req.body.date || req.body.receipt_date || "");
    const category = String(req.body.category || "Other").trim();
    const payment_method = String(req.body.payment_method || "Other").trim();
    const raw_ocr = String(req.body.raw_ocr || "");

    if (!(amount > 0) || !Number.isFinite(amount)) {
      return res.status(400).json({ error: "Enter a valid receipt amount" });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(receipt_date)) {
      return res.status(400).json({ error: "Enter a valid receipt date" });
    }

    const expense = await Expense.create({
      user_id: req.user._id,
      amount,
      merchant,
      category,
      payment_method,
      description: "Scanned receipt",
      transaction_date: receipt_date,
      day: Number(receipt_date.slice(8, 10)),
    });

    const storage_path = req.file ? `/uploads/receipts/${req.file.filename}` : `browser-ocr/${expense._id}`;
    const receipt = await Receipt.create({
      user_id: req.user._id,
      storage_path,
      merchant,
      amount,
      receipt_date,
      status: "saved",
      expense_id: expense._id,
      raw_ocr,
    });

    res.status(201).json({ expense, receipt });
  } catch (err) {
    res.status(400).json({ error: err.message || "Could not save receipt expense" });
  }
});

export default router;
