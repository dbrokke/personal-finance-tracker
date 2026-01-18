// ==========================================
// PLAID BACKEND SERVER
// ==========================================
// This server handles all communication with Plaid's API
// It runs locally on port 8000

const express = require('express');
const bodyParser = require('body-parser');
const { Configuration, PlaidApi, PlaidEnvironments } = require('plaid');
require('dotenv').config();

const app = express();
app.use(bodyParser.json());

// ==========================================
// PLAID CLIENT SETUP
// ==========================================
const configuration = new Configuration({
  basePath: PlaidEnvironments[process.env.PLAID_ENV], // 'sandbox', 'development', or 'production'
  baseOptions: {
    headers: {
      'PLAID-CLIENT-ID': process.env.PLAID_CLIENT_ID,
      'PLAID-SECRET': process.env.PLAID_SECRET,
    },
  },
});

const plaidClient = new PlaidApi(configuration);

// Store access tokens in memory (will move to database later)
let accessTokens = [];

// ==========================================
// ENDPOINT: Create Link Token
// ==========================================
// This generates a token for Plaid Link (the popup where user logs into bank)
app.post('/api/create_link_token', async (req, res) => {
  try {
    const request = {
      user: {
        client_user_id: 'user-id', // Unique ID for this user (you can customize this)
      },
      client_name: 'Finance Tracker',
      products: ['auth', 'transactions'], // What data we want access to
      country_codes: ['US'],
      language: 'en',
    };

    const response = await plaidClient.linkTokenCreate(request);
    res.json({ link_token: response.data.link_token });
  } catch (error) {
    console.error('Error creating link token:', error);
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// ENDPOINT: Exchange Public Token
// ==========================================
// After user connects their bank, we exchange the public token for an access token
app.post('/api/exchange_public_token', async (req, res) => {
  try {
    const { public_token } = req.body;

    // Exchange public token for access token
    const response = await plaidClient.itemPublicTokenExchange({
      public_token: public_token,
    });

    const accessToken = response.data.access_token;
    const itemId = response.data.item_id;

    // Store the access token (in production, save this to database!)
    accessTokens.push({
      accessToken: accessToken,
      itemId: itemId,
    });

    console.log('Successfully exchanged token for item:', itemId);
    res.json({ success: true, itemId: itemId });
  } catch (error) {
    console.error('Error exchanging public token:', error);
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// ENDPOINT: Get Accounts
// ==========================================
// Fetch all connected bank accounts and their balances
app.get('/api/accounts', async (req, res) => {
  try {
    if (accessTokens.length === 0) {
      return res.json({ accounts: [] });
    }

    let allAccounts = [];

    // Fetch accounts for each connected bank
    for (const tokenData of accessTokens) {
      const response = await plaidClient.accountsGet({
        access_token: tokenData.accessToken,
      });

      allAccounts = allAccounts.concat(response.data.accounts);
    }

    res.json({ accounts: allAccounts });
  } catch (error) {
    console.error('Error fetching accounts:', error);
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// ENDPOINT: Get Transactions
// ==========================================
// Fetch transactions from the last 30 days
app.get('/api/transactions', async (req, res) => {
  try {
    if (accessTokens.length === 0) {
      return res.json({ transactions: [] });
    }

    let allTransactions = [];

    // Calculate date range (last 30 days)
    const endDate = new Date().toISOString().split('T')[0]; // Today
    const startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
      .toISOString()
      .split('T')[0]; // 30 days ago

    // Fetch transactions for each connected bank
    for (const tokenData of accessTokens) {
      const response = await plaidClient.transactionsGet({
        access_token: tokenData.accessToken,
        start_date: startDate,
        end_date: endDate,
      });

      allTransactions = allTransactions.concat(response.data.transactions);
    }

    res.json({ transactions: allTransactions });
  } catch (error) {
    console.error('Error fetching transactions:', error);
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// ENDPOINT: Get Balances
// ==========================================
// Get real-time account balances
app.get('/api/balances', async (req, res) => {
  try {
    if (accessTokens.length === 0) {
      return res.json({ totalCash: 0, totalCredit: 0 });
    }

    let totalCash = 0;
    let totalCredit = 0;

    // Fetch balances for all accounts
    for (const tokenData of accessTokens) {
      const response = await plaidClient.accountsBalanceGet({
        access_token: tokenData.accessToken,
      });

      response.data.accounts.forEach((account) => {
        const balance = account.balances.current || 0;

        // Check account type and subtype to categorize
        if (account.type === 'depository') {
          // Checking, savings accounts = cash
          totalCash += balance;
        } else if (account.type === 'credit') {
          // Credit cards = debt
          totalCredit += balance;
        }
      });
    }

    res.json({ totalCash, totalCredit });
  } catch (error) {
    console.error('Error fetching balances:', error);
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// START SERVER
// ==========================================
const PORT = 8000;
app.listen(PORT, () => {
  console.log(`✅ Plaid server running on http://localhost:${PORT}`);
});
