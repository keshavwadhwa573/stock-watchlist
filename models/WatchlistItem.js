// models/WatchlistItem.js
// Each document represents one stock symbol saved by one user.
// A compound unique index stops the same user from adding the same
// symbol twice.

const mongoose = require('mongoose');

const watchlistItemSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  symbol: {
    type: String,
    required: true,
    uppercase: true,
    trim: true
  }
}, { timestamps: true });

watchlistItemSchema.index({ user: 1, symbol: 1 }, { unique: true });

module.exports = mongoose.model('WatchlistItem', watchlistItemSchema);
