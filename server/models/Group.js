import mongoose from "mongoose";

const groupMemberSchema = new mongoose.Schema({
  display_name: { type: String, required: true, trim: true, maxlength: 80 },
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  email: { type: String, default: "", trim: true },
});

groupMemberSchema.set("toJSON", {
  transform: (_doc, ret) => {
    ret.id = String(ret._id);
    if (ret.user_id) ret.user_id = String(ret.user_id);
    delete ret._id;
    return ret;
  },
});

const groupSplitSchema = new mongoose.Schema({
  member_id: { type: String, required: true },
  amount: { type: Number, required: true, min: 0 },
});

groupSplitSchema.set("toJSON", {
  transform: (_doc, ret) => {
    ret.id = String(ret._id);
    delete ret._id;
    return ret;
  },
});

const groupExpenseSchema = new mongoose.Schema({
  paid_by: { type: String, required: true },
  description: { type: String, required: true, trim: true, maxlength: 160 },
  amount: { type: Number, required: true, min: 0.01 },
  created_by: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  split_type: { type: String, enum: ["equal", "custom"], default: "equal" },
  expense_date: { type: String, default: () => new Date().toISOString().slice(0, 10) },
  group_splits: [groupSplitSchema],
  created_at: { type: Date, default: Date.now },
});

groupExpenseSchema.set("toJSON", {
  transform: (_doc, ret) => {
    ret.id = String(ret._id);
    delete ret._id;
    return ret;
  },
});

const settlementSchema = new mongoose.Schema({
  from_member_id: { type: String, required: true },
  to_member_id: { type: String, required: true },
  amount: { type: Number, required: true, min: 0.01 },
  note: { type: String, default: "", trim: true },
  settled_at: { type: Date, default: Date.now },
});

settlementSchema.set("toJSON", {
  transform: (_doc, ret) => {
    ret.id = String(ret._id);
    delete ret._id;
    return ret;
  },
});

const groupSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    created_by: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    group_members: [groupMemberSchema],
    group_expenses: [groupExpenseSchema],
    settlements: [settlementSchema],
  },
  { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } }
);

groupSchema.set("toJSON", {
  transform: (_doc, ret) => {
    ret.id = String(ret._id);
    ret.created_by = String(ret.created_by);
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model("Group", groupSchema);
