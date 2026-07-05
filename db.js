// db.js
// Connects to MongoDB using Mongoose (an ODM -- Object Data Modeling
// library -- that lets us define schemas and query MongoDB with
// JavaScript objects instead of writing raw queries).

const mongoose = require('mongoose');
require('dotenv').config();

async function connectDB() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');
  } catch (err) {
    console.error('MongoDB connection error:', err);
    process.exit(1); // stop the app if we can't connect to the database
  }
}

module.exports = connectDB;
