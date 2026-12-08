import mongoose from "mongoose";

const learningProgressSchema = new mongoose.Schema(
  {
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    lesson_key: { type: String, required: true, trim: true },
    completed: { type: Boolean, default: true },
    quiz_score: { type: Number, default: 100 },
    completed_at: { type: Date, default: Date.now },
  },
  { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } }
);

learningProgressSchema.index({ user_id: 1, lesson_key: 1 }, { unique: true });

learningProgressSchema.set("toJSON", {
  transform: (_doc, ret) => {
    ret.id = String(ret._id);
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model("LearningProgress", learningProgressSchema);
