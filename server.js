require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { initDb } = require('./db');
const path = require('path');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/groups', require('./routes/groups'));
app.use('/api/expenses', require('./routes/expenses'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'splitwise-clone', db: process.env.DB_DIALECT || 'sqlite' });
});

// Serve frontend build (same port)
const clientDist = path.join(__dirname, 'client', 'dist');
app.use(express.static(clientDist));
// Fallback to index.html for SPA routes
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) return next();
  res.sendFile(path.join(clientDist, 'index.html'));
});

const PORT = process.env.PORT || 5000;

// Initialize database then start server
initDb()
  .then(() => {
    console.log('Database initialized');
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to initialize database:', err);
    process.exit(1);
  });
