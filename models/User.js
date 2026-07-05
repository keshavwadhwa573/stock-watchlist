// models/User.js
// Defines the shape of a "user" document in MongoDB.
// Mongoose enforces this shape (types, required fields, uniqueness)
// even though MongoDB itself is schema-less.

const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  passwordHash: {
    type: String,
    required: true
  }
}, { timestamps: true }); // adds createdAt / updatedAt automatically

module.exports = mongoose.model('User', userSchema);
