const express = require('express');
const auth = require('../middleware/auth');
const { sequelize, User, Group, GroupMember, Expense, ExpenseSplit } = require('../db');

const router = express.Router();

function toPublicUser(u) {
  const { passwordHash, ...rest } = u.get ? u.get({ plain: true }) : u;
  return rest;
}

function nearlyEqual(a, b, eps = 0.01) {
  return Math.abs(Number(a) - Number(b)) <= eps;
}

// Create an expense
// body: { groupId, description, amount, payerId (optional defaults to me), splits?: [{ userId, amount }], participants?: [userId] }
router.post('/', auth, async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { groupId, description, amount, payerId, splits, participants } = req.body || {};
    if (!groupId || !description || !amount) {
      await t.rollback();
      return res.status(400).json({ error: 'groupId, description, amount are required' });
    }

    const group = await Group.findByPk(groupId);
    if (!group) {
      await t.rollback();
      return res.status(404).json({ error: 'Group not found' });
    }

    const payer = await User.findByPk(payerId || req.user.id);
    if (!payer) {
      await t.rollback();
      return res.status(404).json({ error: 'Payer not found' });
    }

    // Validate payer is a member
    const payerMember = await GroupMember.findOne({ where: { group_id: group.id, user_id: payer.id } });
    if (!payerMember) {
      await t.rollback();
      return res.status(400).json({ error: 'Payer is not a member of the group' });
    }

    const allMembers = await group.getUsers();
    const memberIds = new Set(allMembers.map((m) => m.id));

    let finalSplits = [];
    if (Array.isArray(splits) && splits.length > 0) {
      for (const s of splits) {
        const uid = Number(s.userId);
        const amt = Number(s.amount);
        if (!uid || isNaN(amt) || amt < 0) {
          await t.rollback();
          return res.status(400).json({ error: 'Invalid split entry' });
        }
        if (!memberIds.has(uid)) {
          await t.rollback();
          return res.status(400).json({ error: `User ${uid} is not a member of the group` });
        }
        finalSplits.push({ user_id: uid, amount: amt });
      }
      const total = finalSplits.reduce((sum, s) => sum + Number(s.amount), 0);
      if (!nearlyEqual(total, amount)) {
        await t.rollback();
        return res.status(400).json({ error: 'Split amounts must sum to total amount' });
      }
    } else {
      // Equal split among participants (or all members)
      const ids = Array.isArray(participants) && participants.length
        ? Array.from(new Set(participants.map((x) => Number(x)).filter((x) => memberIds.has(x))))
        : Array.from(memberIds);
      if (ids.length === 0) {
        await t.rollback();
        return res.status(400).json({ error: 'No valid participants found for split' });
      }
      const per = Number(amount) / ids.length;
      finalSplits = ids.map((uid, idx) => ({ user_id: uid, amount: Number(per.toFixed(2)) }));
      // Adjust last to fix rounding
      const running = finalSplits.slice(0, -1).reduce((sum, s) => sum + Number(s.amount), 0);
      finalSplits[finalSplits.length - 1].amount = Number((Number(amount) - running).toFixed(2));
    }

    const expense = await Expense.create(
      { description: String(description), amount: Number(amount), group_id: group.id, payer_id: payer.id },
      { transaction: t }
    );

    for (const s of finalSplits) {
      await ExpenseSplit.create({ expense_id: expense.id, user_id: s.user_id, amount: s.amount }, { transaction: t });
    }

    await t.commit();

    const created = await Expense.findByPk(expense.id, { include: [{ model: ExpenseSplit }] });
    return res.status(201).json(created);
  } catch (err) {
    console.error(err);
    try { await t.rollback(); } catch (_) {}
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// List expenses for a group
router.get('/', auth, async (req, res) => {
  try {
    const { groupId } = req.query;
    const where = groupId ? { group_id: groupId } : {};
    const expenses = await Expense.findAll({ where, include: [{ model: ExpenseSplit }] });
    return res.json(expenses);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
