// middleware/auth.js
// Checks that a valid JWT token was sent in the request header.
// If valid, attaches the user's id to req.userId so route handlers
// know which user is making the request. If invalid/missing, blocks
// the request with a 401 Unauthorized response.

const jwt = require('jsonwebtoken');
require('dotenv').config();

function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization']; // format: "Bearer <token>"
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token missing' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.userId = decoded.userId;
    next(); // token is valid, continue to the actual route handler
  });
}

module.exports = authenticateToken;
