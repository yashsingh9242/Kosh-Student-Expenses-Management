import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    full_name: { type: String, default: "", trim: true },
    college_name: { type: String, default: "", trim: true },
    monthly_allowance: { type: Number, default: null },
    currency: {
      type: String,
      enum: ["INR", "USD", "EUR", "GBP", "AUD", "CAD"],
      default: "INR",
    },
    language: { type: String, enum: ["en", "hi"], default: "en" },
    theme: { type: String, enum: ["light", "dark"], default: "light" },
    notifications_enabled: { type: Boolean, default: true },
    profile_photo_url: { type: String, default: "" },
    role: { type: String, enum: ["student", "admin"], default: "student" },
    resetToken: { type: String, default: null },
    resetTokenExpires: { type: Date, default: null },
  },
  { timestamps: true }
);

userSchema.methods.toSafeJSON = function () {
  return {
    id: String(this._id),
    email: this.email,
    full_name: this.full_name,
    college_name: this.college_name,
    monthly_allowance: this.monthly_allowance,
    currency: this.currency,
    language: this.language,
    theme: this.theme,
    notifications_enabled: this.notifications_enabled,
    profile_photo_url: this.profile_photo_url,
    role: this.role,
    created_at: this.createdAt,
  };
};

export default mongoose.model("User", userSchema);
