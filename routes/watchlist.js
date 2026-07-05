// routes/watchlist.js
// Handles searching for a stock quote, adding/removing symbols from a
// user's watchlist, and fetching live prices for everything on it.
//
// Uses Finnhub's free "quote" endpoint. Node 18+ has a built-in fetch(),
// so no extra HTTP library is needed.

const express = require('express');
const router = express.Router();
const WatchlistItem = require('../models/WatchlistItem');
require('dotenv').config();

const FINNHUB_BASE = 'https://finnhub.io/api/v1';

// Fetches a live quote for one symbol from Finnhub.
// Returns null if the symbol doesn't exist (Finnhub returns all-zero
// fields for unknown symbols instead of a proper error).
async function fetchQuote(symbol) {
  const url = `${FINNHUB_BASE}/quote?symbol=${encodeURIComponent(symbol)}&token=${process.env.FINNHUB_API_KEY}`;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Finnhub request failed with status ${response.status}`);
  }

  const data = await response.json();

  // Finnhub returns { c: 0, d: null, dp: null, h: 0, l: 0, o: 0, pc: 0 }
  // for a symbol it doesn't recognize -- treat that as "not found".
  if (!data.c && data.c !== 0) return null;
  if (data.c === 0 && data.pc === 0) return null;

  return {
    currentPrice: data.c,
    change: data.d,
    percentChange: data.dp,
    previousClose: data.pc
  };
}

// GET /api/watchlist/search/:symbol -> look up a quote WITHOUT saving it
// (used by the frontend's search box before the user decides to add it)
router.get('/search/:symbol', async (req, res) => {
  try {
    const symbol = req.params.symbol.toUpperCase();
    const quote = await fetchQuote(symbol);

    if (!quote) {
      return res.status(404).json({ error: `No stock found for symbol "${symbol}"` });
    }

    res.json({ symbol, ...quote });
  } catch (err) {
    console.error('Search error:', err);
    res.status(502).json({ error: 'Could not reach the stock price service' });
  }
});

// GET /api/watchlist -> the logged-in user's saved symbols, each with a live price
router.get('/', async (req, res) => {
  try {
    const items = await WatchlistItem.find({ user: req.userId }).sort({ createdAt: -1 });

    // Fetch all quotes in parallel rather than one-by-one, so the request
    // doesn't get slower every time the user adds another stock.
    const withQuotes = await Promise.all(
      items.map(async (item) => {
        try {
          const quote = await fetchQuote(item.symbol);
          return {
            id: item._id,
            symbol: item.symbol,
            ...quote,
            error: quote ? null : 'Price unavailable'
          };
        } catch (err) {
          // If Finnhub fails for one symbol, don't fail the whole list --
          // just show that one row as unavailable.
          return { id: item._id, symbol: item.symbol, error: 'Price unavailable' };
        }
      })
    );

    res.json(withQuotes);
  } catch (err) {
    console.error('Get watchlist error:', err);
    res.status(500).json({ error: 'Failed to fetch watchlist' });
  }
});

// POST /api/watchlist -> add a symbol to the logged-in user's watchlist
router.post('/', async (req, res) => {
  try {
    const { symbol } = req.body;
    if (!symbol) {
      return res.status(400).json({ error: 'symbol is required' });
    }
    const upperSymbol = symbol.toUpperCase().trim();

    // Verify the symbol is real before saving it
    const quote = await fetchQuote(upperSymbol);
    if (!quote) {
      return res.status(404).json({ error: `No stock found for symbol "${upperSymbol}"` });
    }

    const existing = await WatchlistItem.findOne({ user: req.userId, symbol: upperSymbol });
    if (existing) {
      return res.status(409).json({ error: `${upperSymbol} is already on your watchlist` });
    }

    const item = await WatchlistItem.create({ user: req.userId, symbol: upperSymbol });
    res.status(201).json({ message: 'Added to watchlist', id: item._id, symbol: upperSymbol });
  } catch (err) {
    console.error('Add to watchlist error:', err);
    res.status(500).json({ error: 'Failed to add to watchlist' });
  }
});

// DELETE /api/watchlist/:id -> remove a symbol from the watchlist
router.delete('/:id', async (req, res) => {
  try {
    const result = await WatchlistItem.findOneAndDelete({ _id: req.params.id, user: req.userId });
    if (!result) {
      return res.status(404).json({ error: 'Watchlist item not found' });
    }
    res.json({ message: 'Removed from watchlist' });
  } catch (err) {
    console.error('Delete from watchlist error:', err);
    res.status(500).json({ error: 'Failed to remove from watchlist' });
  }
});

module.exports = router;
