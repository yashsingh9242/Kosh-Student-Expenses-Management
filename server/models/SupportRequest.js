import mongoose from "mongoose";

const supportRequestSchema = new mongoose.Schema(
  {
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
    name: { type: String, default: "", trim: true },
    email: { type: String, default: "", trim: true },
    type: { type: String, enum: ["help", "bug", "feature", "feedback"], default: "help" },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    status: { type: String, default: "open" },
  },
  { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } }
);

supportRequestSchema.set("toJSON", {
  transform: (_doc, ret) => {
    ret.id = String(ret._id);
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model("SupportRequest", supportRequestSchema);
