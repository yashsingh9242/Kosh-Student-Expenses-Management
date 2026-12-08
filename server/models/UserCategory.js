import mongoose from "mongoose";

const userCategorySchema = new mongoose.Schema(
  {
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 40 },
    type: { type: String, enum: ["expense", "income"], required: true },
    icon: { type: String, default: "box", trim: true, maxlength: 24 },
  },
  { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } }
);

userCategorySchema.index({ user_id: 1, type: 1, name: 1 }, { unique: true });

userCategorySchema.set("toJSON", {
  transform: (_doc, ret) => {
    ret.id = String(ret._id);
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model("UserCategory", userCategorySchema);
