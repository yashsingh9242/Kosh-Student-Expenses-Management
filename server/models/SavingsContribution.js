import mongoose from "mongoose";

const savingsContributionSchema = new mongoose.Schema(
  {
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    goal_id: { type: mongoose.Schema.Types.ObjectId, ref: "SavingsGoal", required: true, index: true },
    amount: { type: Number, required: true, min: 0.01 },
    contribution_date: { type: String, required: true },
    note: { type: String, default: "", trim: true },
  },
  { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } }
);

savingsContributionSchema.set("toJSON", {
  transform: (_doc, ret) => {
    ret.id = String(ret._id);
    ret.goal_id = String(ret.goal_id);
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model("SavingsContribution", savingsContributionSchema);
