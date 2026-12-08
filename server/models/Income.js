import mongoose from "mongoose";

const incomeSchema = new mongoose.Schema(
  {
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    amount: { type: Number, required: true, min: 0.01 },
    source: { type: String, required: true, trim: true, maxlength: 120 },
    category: { type: String, default: "Allowance", trim: true, maxlength: 40 },
    payment_method: { type: String, default: "UPI", trim: true },
    description: { type: String, default: "", trim: true, maxlength: 500 },
    income_date: { type: String, required: true },
  },
  { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } }
);

incomeSchema.set("toJSON", {
  transform: (_doc, ret) => {
    ret.id = String(ret._id);
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model("Income", incomeSchema);
