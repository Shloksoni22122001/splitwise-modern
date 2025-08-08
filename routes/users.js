const express = require('express');
const auth = require('../middleware/auth');
const { User } = require('../db');

const router = express.Router();

function publicUser(u) {
  if (!u) return null;
  const { passwordHash, ...rest } = u.get ? u.get({ plain: true }) : u;
  return rest;
}

// Get current user profile
router.get('/me', auth, (req, res) => {
  User.findByPk(req.user.id)
    .then((user) => {
      if (!user) return res.status(404).json({ error: 'User not found' });
      return res.json(publicUser(user));
    })
    .catch((err) => {
      console.error(err);
      return res.status(500).json({ error: 'Internal server error' });
    });
});

// List all users (debug)
router.get('/', auth, (req, res) => {
  User.findAll()
    .then((users) => res.json(users.map(publicUser)))
    .catch((err) => {
      console.error(err);
      return res.status(500).json({ error: 'Internal server error' });
    });
});

module.exports = router;
