# Ticker — Stock Watchlist

A watchlist app where users register/log in, search for a stock symbol,
add it to their personal watchlist, and see live prices.

**Stack:** HTML, CSS, JavaScript (frontend) · Node.js + Express (backend) · MongoDB + Mongoose (database) · JWT + bcrypt (auth) · Finnhub API (live stock prices)

## Features
- Register / log in (same auth pattern as the expense tracker: bcrypt-hashed passwords, JWT sessions)
- Search any stock symbol (e.g. AAPL, MSFT, TSLA) and see its live price before adding it
- Add/remove symbols from your personal watchlist (each user only sees their own)
- Refresh to get updated prices
- Price change shown in green (up) or red (down)

## Project structure
```
stock-watchlist/
├── server.js
├── db.js                    # MongoDB connection (same as expense tracker)
├── models/
│   ├── User.js               # reused from the expense tracker project
│   └── WatchlistItem.js       # user + stock symbol
├── middleware/
│   └── auth.js               # reused JWT middleware
├── routes/
│   ├── auth.js                # reused register/login routes
│   └── watchlist.js           # search, add, list, remove -- talks to Finnhub
└── public/
    ├── index.html
    ├── style.css
    └── script.js
```

## Setup

1. **Get a free Finnhub API key**
   - Go to https://finnhub.io/register (free, no credit card)
   - Copy your API key from the dashboard after signing up

2. **Make sure MongoDB is running** (same as your expense tracker setup)

3. **Install dependencies:**
   ```bash
   npm install
   ```

4. **Set up environment variables:**
   ```powershell
   Copy-Item .env.example .env
   ```
   Then fill in `.env`:
   ```
   MONGODB_URI=mongodb://127.0.0.1:27017/stock_watchlist
   JWT_SECRET=make_up_any_random_string
   FINNHUB_API_KEY=paste_your_real_key_here
   PORT=3001
   ```
   (Using port 3001 here so you can run this alongside the expense tracker,
   which uses 3000, at the same time if you want.)

5. **Run it:**
   ```bash
   npm start
   ```

6. Open `http://localhost:3001`, register, search a symbol like `AAPL`, add it, and watch it appear with a live price.

## How it works (interview prep)

- **Reused auth:** the User model, JWT middleware, and register/login routes
  are copied directly from the expense tracker -- a good example of how the
  same auth pattern applies across different apps.
- **External API integration:** `routes/watchlist.js` calls Finnhub's
  `/quote` endpoint using Node's built-in `fetch()`. This is the new skill
  this project adds over the expense tracker: calling a third-party service
  from your backend instead of only talking to your own database.
- **Handling unknown symbols:** Finnhub doesn't return a proper error for an
  invalid symbol -- it returns all zeros. The code specifically checks for
  that and turns it into a proper 404 response instead of silently showing
  "$0.00" to the user.
- **Parallel requests:** when loading the full watchlist, all symbols'
  prices are fetched at the same time with `Promise.all()` instead of one
  after another -- otherwise, a 10-stock watchlist would take 10x longer
  to load than a 1-stock one.
- **Partial failure handling:** if Finnhub fails for one symbol, that one
  row shows "Price unavailable" instead of breaking the entire watchlist.

## Possible improvements (good talking points)
- Cache quotes for a few seconds so rapid refreshes don't hit rate limits
- Add a price history chart per stock
- Add price alerts (e.g. notify when a stock crosses a threshold)
- Rate-limit the search endpoint to avoid abuse
