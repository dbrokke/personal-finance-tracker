// ==========================================
// FINANCE TRACKER - PLAID INTEGRATION
// ==========================================

const API_URL = 'http://localhost:8000/api';

// ==========================================
// INITIALIZATION
// ==========================================
document.addEventListener('DOMContentLoaded', function() {
    console.log('Finance Tracker with Plaid loaded!');

    // Load and display account data
    loadAccountBalances();

    // Refresh balances every 30 seconds
    setInterval(loadAccountBalances, 30000);
});

// ==========================================
// PLAID LINK - Connect Bank Account
// ==========================================

/**
 * Opens Plaid Link to connect a bank account
 */
async function connectBank() {
    try {
        // Step 1: Get link token from our backend
        const response = await fetch(`${API_URL}/create_link_token`, {
            method: 'POST',
        });

        const data = await response.json();
        const linkToken = data.link_token;

        // Step 2: Initialize Plaid Link with the token
        const handler = Plaid.create({
            token: linkToken,
            onSuccess: async (public_token, metadata) => {
                // User successfully connected their bank!
                console.log('Plaid Link success:', metadata);

                // Step 3: Exchange public token for access token
                await exchangePublicToken(public_token);

                // Step 4: Refresh the dashboard
                await loadAccountBalances();

                alert('Bank account connected successfully!');
            },
            onExit: (err, metadata) => {
                // User closed Plaid Link
                if (err != null) {
                    console.error('Plaid Link error:', err);
                    alert('Error connecting bank: ' + err.error_message);
                }
            },
        });

        // Open Plaid Link popup
        handler.open();

    } catch (error) {
        console.error('Error connecting bank:', error);
        alert('Failed to connect bank. Check console for details.');
    }
}

/**
 * Exchange public token for access token
 */
async function exchangePublicToken(publicToken) {
    try {
        const response = await fetch(`${API_URL}/exchange_public_token`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                public_token: publicToken,
            }),
        });

        const data = await response.json();
        console.log('Token exchanged successfully:', data);
        return data;
    } catch (error) {
        console.error('Error exchanging token:', error);
        throw error;
    }
}

// ==========================================
// LOAD ACCOUNT BALANCES
// ==========================================

/**
 * Fetches balances from Plaid and updates the dashboard
 */
async function loadAccountBalances() {
    try {
        // Fetch balances from our backend
        const balanceResponse = await fetch(`${API_URL}/balances`);
        const balanceData = await balanceResponse.json();

        const totalCash = balanceData.totalCash || 0;
        const totalCredit = balanceData.totalCredit || 0;
        const runningBalance = totalCash - totalCredit;

        // Update the big numbers
        document.getElementById('totalCash').textContent = formatCurrency(totalCash);
        document.getElementById('totalCredit').textContent = formatCurrency(totalCredit);

        const runningBalanceElement = document.getElementById('runningBalance');
        runningBalanceElement.textContent = formatCurrency(runningBalance);

        // Change color based on positive/negative
        if (runningBalance >= 0) {
            runningBalanceElement.style.color = '#10b981';  // Green
        } else {
            runningBalanceElement.style.color = '#ef4444';  // Red
        }

        // Fetch detailed account list
        const accountsResponse = await fetch(`${API_URL}/accounts`);
        const accountsData = await accountsResponse.json();

        // Separate accounts by type
        const cashAccounts = accountsData.accounts.filter(
            acc => acc.type === 'depository'
        );
        const creditAccounts = accountsData.accounts.filter(
            acc => acc.type === 'credit'
        );

        // Update account lists
        updateAccountsList('cashAccountsList', cashAccounts);
        updateAccountsList('creditAccountsList', creditAccounts);

        console.log('Dashboard updated with Plaid data');

    } catch (error) {
        console.error('Error loading balances:', error);
    }
}

/**
 * Updates an account list display
 */
function updateAccountsList(elementId, accounts) {
    const container = document.getElementById(elementId);

    if (accounts.length === 0) {
        container.innerHTML = '<p class="empty-state">No accounts connected yet</p>';
        return;
    }

    const accountsHTML = accounts.map(account => `
        <div class="account-item">
            <div>
                <div class="name">${account.name}</div>
                <div style="font-size: 12px; color: #999;">
                    ${account.official_name || account.subtype || ''}
                </div>
            </div>
            <div class="balance">${formatCurrency(account.balances.current || 0)}</div>
        </div>
    `).join('');

    container.innerHTML = accountsHTML;
}

// ==========================================
// UTILITY FUNCTIONS
// ==========================================

/**
 * Formats a number as currency
 */
function formatCurrency(amount) {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD'
    }).format(amount);
}
