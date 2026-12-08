import mongoose from "mongoose";

const budgetSchema = new mongoose.Schema(
  {
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    month: { type: String, required: true },
    category: { type: String, required: true, trim: true, maxlength: 40 },
    amount: { type: Number, required: true, min: 0.01 },
  },
  { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } }
);

budgetSchema.index({ user_id: 1, month: 1, category: 1 }, { unique: true });

budgetSchema.set("toJSON", {
  transform: (_doc, ret) => {
    ret.id = String(ret._id);
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model("Budget", budgetSchema);
