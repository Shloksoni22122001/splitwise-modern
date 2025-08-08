const express = require('express');
const auth = require('../middleware/auth');
const { User, Group, GroupMember, Expense, ExpenseSplit } = require('../db');

const router = express.Router();

function toPublicUser(u) {
  const { passwordHash, ...rest } = u.get ? u.get({ plain: true }) : u;
  return rest;
}

async function getGroupWithMembers(id) {
  const group = await Group.findByPk(id);
  if (!group) return null;
  const members = await group.getUsers();
  return { group, members };
}

// Create a group
router.post('/', auth, async (req, res) => {
  try {
    const { name, memberIds = [], memberEmails = [] } = req.body || {};
    if (!name) return res.status(400).json({ error: 'name is required' });

    // Ensure creator exists
    const creator = await User.findByPk(req.user.id);
    if (!creator) return res.status(404).json({ error: 'Creator user not found' });

    const group = await Group.create({ name, creator_id: creator.id });

    // Resolve members
    const idSet = new Set([creator.id, ...memberIds.map((x) => Number(x)).filter(Boolean)]);
    if (Array.isArray(memberEmails) && memberEmails.length) {
      const emails = memberEmails.map((e) => String(e).toLowerCase());
      const usersByEmail = await User.findAll({ where: { email: emails } });
      usersByEmail.forEach((u) => idSet.add(u.id));
    }
    const ids = Array.from(idSet);

    // Add members
    await Promise.all(ids.map((uid) => GroupMember.findOrCreate({ where: { group_id: group.id, user_id: uid }, defaults: { group_id: group.id, user_id: uid } })));

    const members = await group.getUsers();
    return res.status(201).json({ ...group.get({ plain: true }), members: members.map(toPublicUser) });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// List my groups
router.get('/', auth, async (req, res) => {
  try {
    const groups = await Group.findAll({
      include: [{ model: User, where: { id: req.user.id }, through: { attributes: [] } }],
    });
    res.json(groups.map((g) => g.get({ plain: true })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Group details with members
router.get('/:id', auth, async (req, res) => {
  try {
    const result = await getGroupWithMembers(req.params.id);
    if (!result) return res.status(404).json({ error: 'Group not found' });
    const { group, members } = result;
    return res.json({ ...group.get({ plain: true }), members: members.map(toPublicUser) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Add member by id or email
router.post('/:id/members', auth, async (req, res) => {
  try {
    const { userId, email } = req.body || {};
    const group = await Group.findByPk(req.params.id);
    if (!group) return res.status(404).json({ error: 'Group not found' });

    let user = null;
    if (userId) user = await User.findByPk(userId);
    if (!user && email) user = await User.findOne({ where: { email: String(email).toLowerCase() } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    await GroupMember.findOrCreate({ where: { group_id: group.id, user_id: user.id }, defaults: { group_id: group.id, user_id: user.id } });

    const members = await group.getUsers();
    return res.json({ ...group.get({ plain: true }), members: members.map(toPublicUser) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Compute group balances
router.get('/:id/balances', auth, async (req, res) => {
  try {
    const group = await Group.findByPk(req.params.id);
    if (!group) return res.status(404).json({ error: 'Group not found' });

    // Members
    const members = await group.getUsers();
    const memberIds = members.map((m) => m.id);
    const balance = Object.fromEntries(memberIds.map((id) => [id, 0]));

    // Expenses with splits
    const expenses = await Expense.findAll({ where: { group_id: group.id }, include: [{ model: ExpenseSplit }] });

    for (const e of expenses) {
      const amount = Number(e.amount);
      const payerId = e.payer_id;
      // Subtract each user's share
      for (const s of e.ExpenseSplits) {
        const uid = s.user_id;
        const share = Number(s.amount);
        balance[uid] = (balance[uid] || 0) - share;
      }
      // Add total to payer
      balance[payerId] = (balance[payerId] || 0) + amount;
    }

    const out = members.map((m) => ({ user: toPublicUser(m), balance: Number(balance[m.id] || 0) }));
    return res.json(out);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
