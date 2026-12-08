import express from "express";
import { requireAuth } from "../middleware/auth.js";
import Group from "../models/Group.js";

const router = express.Router();
router.use(requireAuth);

async function findOwnedGroup(groupId, userId) {
  return Group.findOne({
    _id: groupId,
    $or: [{ created_by: userId }, { "group_members.user_id": userId }],
  });
}

router.get("/", async (req, res) => {
  const groups = await Group.find({
    $or: [{ created_by: req.user._id }, { "group_members.user_id": req.user._id }],
  }).sort({ created_at: -1 });
  res.json(groups);
});

router.post("/", async (req, res) => {
  try {
    const name = String(req.body.name || "").trim();
    if (!name) return res.status(400).json({ error: "Enter a group name" });

    const displayName = req.user.full_name || req.user.email;
    const group = await Group.create({
      name,
      created_by: req.user._id,
      group_members: [{ display_name: displayName, user_id: req.user._id, email: req.user.email }],
      group_expenses: [],
      settlements: [],
    });
    res.status(201).json(group);
  } catch (err) {
    res.status(400).json({ error: err.message || "Could not create group" });
  }
});

router.delete("/:id", async (req, res) => {
  const deleted = await Group.findOneAndDelete({ _id: req.params.id, created_by: req.user._id });
  if (!deleted) return res.status(404).json({ error: "Group not found or not owned by you" });
  res.json({ ok: true });
});

router.post("/:id/members", async (req, res) => {
  try {
    const group = await findOwnedGroup(req.params.id, req.user._id);
    if (!group) return res.status(404).json({ error: "Group not found" });

    const display_name = String(req.body.display_name || req.body.name || "").trim();
    const email = String(req.body.email || "").trim();
    if (!display_name) return res.status(400).json({ error: "Enter member name" });

    group.group_members.push({ display_name, email });
    await group.save();
    res.status(201).json(group);
  } catch (err) {
    res.status(400).json({ error: err.message || "Could not add member" });
  }
});

router.delete("/:id/members/:memberId", async (req, res) => {
  try {
    const group = await findOwnedGroup(req.params.id, req.user._id);
    if (!group) return res.status(404).json({ error: "Group not found" });
    group.group_members = group.group_members.filter((m) => String(m._id) !== req.params.memberId);
    await group.save();
    res.json(group);
  } catch (err) {
    res.status(400).json({ error: err.message || "Could not remove member" });
  }
});

router.post("/:id/expenses", async (req, res) => {
  try {
    const group = await findOwnedGroup(req.params.id, req.user._id);
    if (!group) return res.status(404).json({ error: "Group not found" });

    const description = String(req.body.description || "").trim();
    const paid_by = String(req.body.paid_by || "");
    const splitIds = Array.isArray(req.body.splitIds) ? req.body.splitIds.map(String) : [];
    const totalCents = Math.round(Number(req.body.amount) * 100);

    if (!description) return res.status(400).json({ error: "Enter expense description" });
    if (!(totalCents > 0) || !Number.isFinite(totalCents)) return res.status(400).json({ error: "Enter a valid amount" });
    if (!paid_by || !splitIds.length) return res.status(400).json({ error: "Select payer and at least one split member" });

    const baseCents = Math.floor(totalCents / splitIds.length);
    const remainder = totalCents - baseCents * splitIds.length;
    const group_splits = splitIds.map((member_id, index) => ({
      member_id,
      amount: (baseCents + (index < remainder ? 1 : 0)) / 100,
    }));

    group.group_expenses.push({
      paid_by,
      description,
      amount: totalCents / 100,
      created_by: req.user._id,
      split_type: splitIds.length === 1 ? "custom" : "equal",
      expense_date: String(req.body.expense_date || new Date().toISOString().slice(0, 10)),
      group_splits,
    });

    await group.save();
    res.status(201).json(group);
  } catch (err) {
    res.status(400).json({ error: err.message || "Could not add shared expense" });
  }
});

router.delete("/:id/expenses/:expenseId", async (req, res) => {
  try {
    const group = await findOwnedGroup(req.params.id, req.user._id);
    if (!group) return res.status(404).json({ error: "Group not found" });
    group.group_expenses = group.group_expenses.filter((e) => String(e._id) !== req.params.expenseId);
    await group.save();
    res.json(group);
  } catch (err) {
    res.status(400).json({ error: err.message || "Could not delete group expense" });
  }
});

router.post("/:id/settlements", async (req, res) => {
  try {
    const group = await findOwnedGroup(req.params.id, req.user._id);
    if (!group) return res.status(404).json({ error: "Group not found" });

    const from_member_id = String(req.body.from_member_id || "");
    const to_member_id = String(req.body.to_member_id || "");
    const amount = Number(req.body.amount);
    const note = String(req.body.note || "").trim();

    if (!from_member_id || !to_member_id || from_member_id === to_member_id) {
      return res.status(400).json({ error: "Select two different members for settlement" });
    }
    if (!(amount > 0) || !Number.isFinite(amount)) {
      return res.status(400).json({ error: "Enter a valid settlement amount" });
    }

    group.settlements.push({ from_member_id, to_member_id, amount, note });
    await group.save();
    res.status(201).json(group);
  } catch (err) {
    res.status(400).json({ error: err.message || "Could not record settlement" });
  }
});

export default router;
