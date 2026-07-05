// server.js
// Entry point of the application. Connects to MongoDB, sets up Express,
// wires up all routes, and serves the frontend from "public".

const express = require('express');
const cors = require('cors');
require('dotenv').config();

const connectDB = require('./db');
const authRoutes = require('./routes/auth');
const watchlistRoutes = require('./routes/watchlist');
const authenticateToken = require('./middleware/auth');

const app = express();

connectDB();

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Public routes
app.use('/api/auth', authRoutes);

// Protected routes -- require a valid JWT
app.use('/api/watchlist', authenticateToken, watchlistRoutes);

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
