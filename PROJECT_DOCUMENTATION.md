# Finance Tracker - Project Documentation

## Overview
A personal finance tracking application built with Electron and integrated with Plaid API for real-time bank account connections. This app serves as a replacement for Rocket Money, providing live balance tracking, transaction monitoring, and budget management - all stored locally on your machine.

---

## Tech Stack

### Frontend
- **Electron** - Desktop application framework (runs on Windows, Mac, Linux)
- **HTML/CSS/JavaScript** - User interface and styling
- **Plaid Link** - Secure bank login popup

### Backend
- **Node.js** - JavaScript runtime
- **Express** - Web server for handling Plaid API requests
- **Plaid API** - Bank account integration (currently using sandbox mode)
- **better-sqlite3** - Local database (installed but not yet implemented)

---

## Project Structure

```
finance-tracker/
├── main.js                 # Electron main process (creates app window, starts server)
├── server.js              # Backend API server (handles Plaid communication)
├── index.html             # Dashboard UI structure
├── styles.css             # Modern purple-themed styling
├── app.js                 # Frontend JavaScript (Plaid Link, dashboard logic)
├── .env                   # Environment variables (API keys - DO NOT COMMIT TO GIT)
├── package.json           # Project dependencies and scripts
├── README.md              # GitHub project description
└── node_modules/          # Installed dependencies (auto-generated)
```

---

## How It Works

### Architecture Flow

1. **User starts app** → `npm start`
2. **Electron launches** → `main.js` runs
3. **Server starts** → `server.js` starts on `http://localhost:8000`
4. **Window opens** → Loads `index.html` with dashboard UI
5. **User clicks "Connect Bank"** → Opens Plaid Link popup
6. **User logs into bank** → Plaid securely authenticates
7. **Token exchange** → Public token → Access token (stored in memory)
8. **Data fetching** → Server fetches balances and accounts from Plaid
9. **Dashboard updates** → Real-time balance display

### File-by-File Explanation

#### `main.js` - Electron Main Process
- Creates the application window (1200x800px)
- Spawns the backend server as a child process
- Manages app lifecycle (startup, shutdown)
- Opens developer tools for debugging

**Key Functions:**
- `startServer()` - Launches the Express server
- `createWindow()` - Creates the main app window
- Cleanup on app close (kills server process)

#### `server.js` - Backend API Server
- Runs on port 8000
- Communicates with Plaid API
- Stores access tokens (currently in memory - not persistent)

**API Endpoints:**

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/create_link_token` | POST | Creates token for Plaid Link popup |
| `/api/exchange_public_token` | POST | Exchanges public token for access token |
| `/api/accounts` | GET | Fetches all connected bank accounts |
| `/api/balances` | GET | Gets real-time account balances |
| `/api/transactions` | GET | Fetches last 30 days of transactions |

**How Tokens Work:**
1. User logs into bank → Plaid returns `public_token`
2. We exchange `public_token` for `access_token`
3. `access_token` is used for all future API calls (balance, transactions, etc.)
4. Currently stored in `accessTokens[]` array in memory

#### `index.html` - Dashboard UI
- Header with navigation (Dashboard, Transactions, Budgets, Settings)
- **Running Balance Card** - Shows total cash minus credit debt
- **Total Cash Card** - Lists all bank accounts (checking, savings)
- **Credit Card Debt Card** - Lists all credit cards
- Connect buttons trigger Plaid Link

#### `styles.css` - Styling
- Purple gradient theme (`#667eea` to `#764ba2`)
- Modern card-based layout
- Smooth hover animations
- Responsive design
- Color coding:
  - Green (`#10b981`) for positive balances
  - Red (`#ef4444`) for debt
  - Purple (`#667eea`) for buttons/headers

#### `app.js` - Frontend Logic
- **Plaid Integration:**
  - `connectBank()` - Opens Plaid Link popup
  - `exchangePublicToken()` - Sends public token to backend

- **Data Fetching:**
  - `loadAccountBalances()` - Fetches and displays balances
  - Runs on page load and every 30 seconds (auto-refresh)

- **UI Updates:**
  - `updateAccountsList()` - Renders account cards
  - `formatCurrency()` - Formats numbers as USD ($1,234.56)

#### `.env` - Environment Variables
```
PLAID_CLIENT_ID=696d3a8c2f2ba80022a99adc
PLAID_SECRET=3d0294f58a1f18d9bd1bcd591a0b9b
PLAID_ENV=sandbox
```

**Important:** This file contains sensitive API keys and should NEVER be committed to Git!

---

## Features Implemented

### ✅ Completed
1. **Electron Desktop App** - Cross-platform desktop application
2. **Plaid Bank Connection** - Secure OAuth flow for connecting banks
3. **Real-time Balance Display** - Live updates from connected accounts
4. **Running Balance Calculation** - Total Cash - Credit Debt
5. **Account List View** - Shows all connected accounts with balances
6. **Modern UI Design** - Clean, professional interface
7. **Auto-refresh** - Balances update every 30 seconds
8. **Developer Console** - Built-in debugging tools

### ⚠️ In Progress
1. **Data Persistence** - Tokens stored in memory (lost on app restart)
2. **Transactions Page** - Not yet built
3. **Budgets Page** - Not yet built
4. **Settings Page** - Not yet built

### ❌ Not Started
1. **SQLite Database** - Local storage for tokens and transactions
2. **Transaction History** - Display and categorize spending
3. **Budget Tracking** - Set spending limits per category
4. **Charts/Graphs** - Visual spending analytics
5. **CSV Import** - Backup option for banks without Plaid support
6. **Production Mode** - Currently using Plaid sandbox (test data)

---

## Plaid Integration Details

### Current Setup
- **Environment:** Sandbox (test mode)
- **Client ID:** `696d3a8c2f2ba80022a99adc`
- **Products:** `auth`, `transactions`
- **Country:** US only

### Sandbox Testing
To test bank connections in sandbox mode:

1. Click "Connect Bank Account"
2. Select "First Platypus Bank" from the list
3. Use these test credentials:
   - Username: `user_good`
   - Password: `pass_good`
4. Select accounts to link
5. Done! Fake accounts will appear with test data

### Moving to Production
When ready for real banks:

1. Apply for production access on Plaid dashboard
2. Update `.env`:
   ```
   PLAID_ENV=production
   PLAID_SECRET=<your_production_secret>
   ```
3. Restart the app
4. Connect real bank accounts

**Cost:** Free for first 100 users (just you = $0/month forever)

---

## Running the App

### Prerequisites
- Node.js v24+ installed
- npm (comes with Node.js)

### Installation
```bash
# Install dependencies
npm install

# Start the app
npm start
```

### What Happens When You Run
1. Electron starts
2. Backend server launches on `http://localhost:8000`
3. App window opens
4. Dashboard loads with $0.00 balances
5. Ready to connect banks!

### Stopping the App
- Close the window (server auto-kills)
- Or press `Ctrl+C` in terminal

---

## Known Issues

### 1. Data Not Persisting
**Problem:** When you close the app, connected banks are forgotten.

**Cause:** Access tokens stored in memory (`server.js:76`)

**Solution:** Need to implement SQLite database (next task)

### 2. Transactions Not Showing
**Problem:** No transaction history displayed yet.

**Cause:** Transactions page not built.

**Solution:** Build transactions UI and fetch from `/api/transactions`

### 3. Auto-refresh Only Works While App is Open
**Problem:** No background sync when app is closed.

**Cause:** Server only runs when app is open.

**Solution:** This is intentional - privacy-first design keeps data local.

---

## Security Considerations

### What's Secure ✅
- Plaid handles all bank authentication (we never see passwords)
- API keys stored in `.env` (not in code)
- Access tokens encrypted by Plaid
- All data stays on your local machine

### What to Improve ⚠️
- Add `.env` to `.gitignore` (DO THIS BEFORE PUSHING TO GITHUB!)
- Implement proper database encryption
- Add rate limiting to API endpoints
- Validate all user inputs

---

## Next Steps (Roadmap)

### Phase 1: Data Persistence (Critical)
1. Create SQLite database schema
2. Store access tokens in database
3. Store accounts and balances
4. Migrate from in-memory storage

### Phase 2: Transactions
1. Fetch transactions from Plaid
2. Build transactions page UI
3. Add filtering (by date, category)
4. Categorize transactions automatically

### Phase 3: Budgets
1. Create budget setting UI
2. Track spending vs. budget
3. Add alerts for overspending
4. Monthly budget reports

### Phase 4: Polish
1. Add charts/graphs
2. Export data to CSV
3. Dark mode toggle
4. Keyboard shortcuts

### Phase 5: Production
1. Get Plaid production approval
2. Connect real bank accounts
3. Package as distributable app (.exe, .dmg)
4. Add auto-update functionality

---

## Lessons Learned

### Why Electron?
- Modern UI (CSS/HTML is easier than Java Swing)
- Cross-platform (works on Windows, Mac, Linux)
- JavaScript everywhere (same language for frontend/backend)
- Good ecosystem (npm packages)

### Why Plaid?
- Industry standard (used by Venmo, Robinhood, etc.)
- Free tier (perfect for personal use)
- Handles bank authentication securely
- Supports thousands of banks

### Why Local Storage?
- Privacy (data never leaves your computer)
- No monthly fees (no cloud hosting)
- Full control of your data
- Works offline

---

## Troubleshooting

### App Won't Start
```bash
# Clear node_modules and reinstall
rm -rf node_modules
npm install
npm start
```

### Server Won't Connect
- Check if port 8000 is already in use
- Look for errors in terminal
- Verify `.env` file exists

### Plaid Connection Fails
- Check API keys in `.env`
- Verify internet connection
- Check Plaid dashboard for API status

### "Cannot read properties of undefined"
- Server didn't start properly
- Check terminal for error messages
- Restart the app

---

## Developer Notes

### Code Style
- Use `async/await` for API calls (cleaner than `.then()`)
- Comment all non-obvious code
- Use descriptive variable names
- Keep functions small and focused

### Testing in Sandbox
- Test credentials: `user_good` / `pass_good`
- Fake banks have realistic test data
- Transactions update daily in sandbox

### API Rate Limits (Plaid Sandbox)
- No strict limits in sandbox
- Production: varies by endpoint
- Balance checks: unlimited
- Transaction syncs: every 2 hours recommended

---

## Credits

**Built by:** Danny (with Claude Code)

**Technologies:**
- Electron - Desktop app framework
- Plaid - Bank integration API
- Express - Backend server
- better-sqlite3 - Database (planned)

**Inspired by:** Rocket Money

---

## License

Personal use only. Not for commercial distribution.

---

## Changelog

### v0.1.0 (Current)
- Initial Electron app setup
- Plaid integration (sandbox)
- Dashboard UI with running balance
- Real-time balance updates
- Connect multiple bank accounts
- Auto-refresh every 30 seconds

---

**Last Updated:** January 18, 2026
