import mongoose from "mongoose";

const savingsGoalSchema = new mongoose.Schema(
  {
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    target_amount: { type: Number, required: true, min: 0.01 },
    target_date: { type: String, default: null },
    status: { type: String, enum: ["active", "completed"], default: "active" },
  },
  { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } }
);

savingsGoalSchema.set("toJSON", {
  transform: (_doc, ret) => {
    ret.id = String(ret._id);
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model("SavingsGoal", savingsGoalSchema);
