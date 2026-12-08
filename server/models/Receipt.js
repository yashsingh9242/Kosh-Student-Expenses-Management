import mongoose from "mongoose";

const receiptSchema = new mongoose.Schema(
  {
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    storage_path: { type: String, required: true },
    merchant: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 0.01 },
    receipt_date: { type: String, required: true },
    status: { type: String, default: "saved" },
    expense_id: { type: mongoose.Schema.Types.ObjectId, ref: "Expense", default: null },
    raw_ocr: { type: String, default: "" },
  },
  { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } }
);

receiptSchema.set("toJSON", {
  transform: (_doc, ret) => {
    ret.id = String(ret._id);
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model("Receipt", receiptSchema);
