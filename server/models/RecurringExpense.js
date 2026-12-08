import mongoose from "mongoose";

const recurringExpenseSchema = new mongoose.Schema(
  {
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    amount: { type: Number, required: true, min: 0.01 },
    category: { type: String, required: true, trim: true },
    payment_method: { type: String, default: "UPI" },
    recurrence: { type: String, enum: ["daily", "weekly", "monthly", "yearly"], required: true },
    next_due_date: { type: String, required: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } }
);

recurringExpenseSchema.set("toJSON", {
  transform: (_doc, ret) => {
    ret.id = String(ret._id);
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model("RecurringExpense", recurringExpenseSchema);
