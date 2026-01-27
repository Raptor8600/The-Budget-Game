const state = {
    month: 1,
    cash: 1000,
    savings: 0,
    sharesOwned: 0,
    avgPurchasePrice: 0,
    stockPrice: 100,
    lastPrice: 100,
    happiness: 80,
    income: 2500,
    upgrades: {
        course: false,
        car: false,
        vlog: false,
        bed: false
    },
    expenses: {
        rent: 800,
        food: 400,
        fun: 0
    },
    goals: {
        emergencyFund: 1000,
        stability: 10000
    },
    priceHistory: [100, 100, 100, 100, 100, 100],
    sentiment: 50,
    difficulty: 1, // 1: Easy, 2: Medium, 3: Hard
    winGoal: 50000,
    history: []
};

let UI = {};

document.addEventListener('DOMContentLoaded', () => {
    try {
        UI = {
            cash: document.getElementById('cash'),
            netWorth: document.getElementById('net-worth'),
            happiness: document.getElementById('happiness'),
            stockPrice: document.getElementById('stock-price'),
            month: document.getElementById('month'),
            budgetList: document.getElementById('budget-list'),
            savingsPotential: document.getElementById('savings-potential'),
            tipText: document.getElementById('tip-text'),
            btnSave: document.getElementById('btn-save'),
            btnWithdraw: document.getElementById('btn-withdraw'),
            btnBuyStock: document.getElementById('btn-buy-stock'),
            btnSellStock: document.getElementById('btn-sell-stock'),
            btnLottery: document.getElementById('btn-lottery'),
            btnSpend: document.getElementById('btn-spend'),
            btnNext: document.getElementById('next-month-btn'),
            eventBox: document.getElementById('custom-modal'),
            eventTitle: document.getElementById('modal-title'),
            eventDesc: document.getElementById('modal-description'),
            btnCloseEvent: document.getElementById('close-modal'),
            progressBar: document.getElementById('progress-bar'),
            progressPercent: document.getElementById('progress-percent'),
            victoryModal: document.getElementById('victory-modal'),
            sentimentGauge: document.getElementById('sentiment-gauge'),
            marketNews: document.getElementById('market-news'),
            sparkline: document.getElementById('price-sparkline'),
            savingsAccount: document.getElementById('savings-account'),
            sharesOwned: document.getElementById('shares-owned'),
            unrealizedPL: document.getElementById('unrealized-pl'),
            stockQty: document.getElementById('stock-qty'),
            goalLabel: document.querySelector('.progress-label'),
            diffModal: document.getElementById('difficulty-modal'),
            shop: {
                course: document.getElementById('buy-course'),
                car: document.getElementById('buy-car'),
                vlog: document.getElementById('buy-vlog'),
                bed: document.getElementById('buy-bed')
            },
            btnDiffEasy: document.getElementById('diff-easy'),
            btnDiffMedium: document.getElementById('diff-medium'),
            btnDiffHard: document.getElementById('diff-hard')
        };

        // Validate UI
        for (const key in UI) {
            if (!UI[key] && key !== 'shop') throw new Error(`Missing UI element: ${key}`);
        }

        // Init listeners
        UI.btnSave.onclick = () => handleAction('save');
        UI.btnWithdraw.onclick = () => handleAction('withdraw');
        UI.btnBuyStock.onclick = () => handleAction('buy');
        UI.btnSellStock.onclick = () => handleAction('sell');
        UI.btnLottery.onclick = () => handleAction('buy-lottery');
        UI.btnSpend.onclick = () => handleAction('spend');
        UI.btnNext.onclick = nextMonth;
        UI.btnCloseEvent.onclick = () => UI.eventBox.classList.add('hidden');

        UI.shop.course.onclick = () => handleAction('buy-upgrade', 'course', 2000);
        UI.shop.car.onclick = () => handleAction('buy-upgrade', 'car', 5000);
        UI.shop.vlog.onclick = () => handleAction('buy-upgrade', 'vlog', 1000);
        UI.shop.bed.onclick = () => handleAction('buy-upgrade', 'bed', 1200);

        // Difficulty Listeners
        if (UI.btnDiffEasy) UI.btnDiffEasy.onclick = () => startGame(1);
        if (UI.btnDiffMedium) UI.btnDiffMedium.onclick = () => startGame(2);
        if (UI.btnDiffHard) UI.btnDiffHard.onclick = () => startGame(3);

        updateUI();
    } catch (e) {
        console.error("Game Init Failed:", e);
    }
});

function startGame(level) {
    state.difficulty = level;
    if (level === 2) state.winGoal = 100000;
    else if (level === 3) state.winGoal = 500000;
    else state.winGoal = 50000;

    if (UI.goalLabel) {
        UI.goalLabel.innerHTML = `Retirement Goal ($${state.winGoal.toLocaleString()}): <span id="progress-percent">0%</span>`;
        UI.progressPercent = document.getElementById('progress-percent'); // Refresh ref
    }

    if (UI.diffModal) UI.diffModal.classList.add('hidden');
    updateUI();
}
window.startGame = startGame; // Ensure global access

const gameAlert = (title, desc) => {
    UI.eventTitle.innerText = title;
    UI.eventDesc.innerText = desc;
    UI.eventBox.classList.remove('hidden');
};

function updateUI() {
    UI.cash.innerText = `$${state.cash.toLocaleString()}`;
    const stockAssets = state.sharesOwned * state.stockPrice;
    const netWorth = state.cash + state.savings + stockAssets;
    UI.netWorth.innerText = `$${netWorth.toLocaleString()}`;
    UI.month.innerText = state.month;
    UI.happiness.innerText = `${state.happiness}%`;
    UI.stockPrice.innerText = `$${Math.round(state.stockPrice)}`;
    UI.sharesOwned.innerText = state.sharesOwned;
    UI.savingsAccount.innerText = `$${state.savings.toLocaleString()}`;

    // Update P/L
    if (state.sharesOwned > 0) {
        const pl = (state.stockPrice - state.avgPurchasePrice) * state.sharesOwned;
        UI.unrealizedPL.innerText = `${pl >= 0 ? '+' : ''}$${Math.round(pl).toLocaleString()}`;
        UI.unrealizedPL.className = pl >= 0 ? 'profit' : 'loss';
    } else {
        UI.unrealizedPL.innerText = "$0";
        UI.unrealizedPL.className = "";
    }

    // Update Market Sentiment UI
    UI.sentimentGauge.style.width = `${state.sentiment}%`;
    if (state.sentiment > 70) UI.marketNews.innerText = "Bullish 🚀";
    else if (state.sentiment < 30) UI.marketNews.innerText = "Bearish 📉";
    else UI.marketNews.innerText = "Neutral ⚖️";

    // Update Sparkline
    const minP = Math.min(...state.priceHistory) * 0.8;
    const maxP = Math.max(...state.priceHistory) * 1.2;
    const range = maxP - minP || 1;

    UI.sparkline.innerHTML = state.priceHistory.map(p => {
        const height = ((p - minP) / range) * 100;
        return `<div class="spark-bar" style="height: ${height}%"></div>`;
    }).join('');

    const goal = state.winGoal;
    const progress = Math.min(100, Math.round((netWorth / goal) * 100));
    UI.progressBar.style.width = `${progress}%`;
    UI.progressPercent.innerText = `${progress}%`;

    // Tier Badges and Upgrades in Tip Text
    let perks = "";
    if (netWorth >= 30000) perks += "💎 <strong>Wealthy Tier:</strong> +$200 Passive Income active.<br>";
    else if (netWorth >= 15000) perks += "⭐ <strong>Investor Tier:</strong> Market luck slightly improved.<br>";
    else if (netWorth >= 5000) perks += "🛡️ <strong>Security Tier:</strong> Small accidents don't stress you out.<br>";

    if (state.upgrades.course) perks += "🎓 <strong>Professional:</strong> +$300 Salary boost active.<br>";
    if (state.upgrades.car) perks += "🚗 <strong>Reliable:</strong> Immune to flat tire repair costs.<br>";
    if (state.upgrades.vlog) perks += "📹 <strong>Content Creator:</strong> Extra revenue active.<br>";

    // Update Shop Buttons
    UI.shop.course.disabled = state.upgrades.course;
    if (state.upgrades.course) UI.shop.course.innerText = "🎓 Course Owned";
    UI.shop.car.disabled = state.upgrades.car;
    if (state.upgrades.car) UI.shop.car.innerText = "🚗 Car Owned";
    UI.shop.vlog.disabled = state.upgrades.vlog;
    if (state.upgrades.vlog) UI.shop.vlog.innerText = "📹 Vlog Setup Owned";
    UI.shop.bed.disabled = state.upgrades.bed;
    if (state.upgrades.bed) UI.shop.bed.innerText = "🛌 Luxury Bed Owned";

    // Check Victory
    if (netWorth >= goal && state.happiness >= 75) {
        UI.victoryModal.classList.remove('hidden');
    }

    const netIncome = state.income - (state.expenses.rent + state.expenses.food + state.expenses.fun);
    const interest = Math.floor(state.savings * 0.005);
    const passiveBonus = netWorth >= 30000 ? 200 : 0;
    UI.savingsPotential.innerText = `$${(netIncome + interest + passiveBonus).toLocaleString()}`;

    UI.budgetList.innerHTML = `
        <li>Salary: <span style="color: green">+$${state.income}</span></li>
        ${passiveBonus > 0 ? `<li>Passive Income: <span style="color: green">+$${passiveBonus}</span></li>` : ''}
        <li>Savings Interest: <span style="color: green">+$${interest}</span></li>
        <li>Rent: <span style="color: red">-$${state.expenses.rent}</span></li>
        <li>Groceries: <span style="color: red">-$${state.expenses.food}</span></li>
        <li>Fun/Spending: <span style="color: red">-$${state.expenses.fun}</span></li>
    `;

    // Simple educational feedback
    let tip = "";
    if (state.cash < 0) {
        tip = "<strong>EMERGENCY!</strong> Your checking account is in debt. Use the <strong>Withdraw</strong> button to move funds from Savings and pay off your balance!";
    } else if (state.happiness < 40) {
        tip = "<strong>AlphaBet Team's Warning:</strong> Your happiness is dangerously low! Life isn't just about money. Treat yourself to avoid burnout.";
    } else if (state.cash < 500) {
        tip = "<strong>Danger!</strong> Your cash is low. Try not to 'Spend for Fun' or 'Buy Lottery Tickets' this month.";
    } else if (state.savings < state.goals.emergencyFund) {
        tip = "Good start! Focus on hitting your <strong>$1,000 Emergency Fund</strong> goal first.";
    } else {
        tip = "You've got your safety net! Now consider <strong>Buying Stocks</strong> to grow your wealth faster.";
    }
    UI.tipText.innerHTML = (perks ? `<div style='margin-bottom:10px; padding:10px; background:#f1f5f9; border-radius:8px; font-size:0.85rem'>${perks}</div>` : "") + tip;
}

function handleAction(type, upgradeId, cost) {
    if (type === 'buy-upgrade') {
        if (state.cash < cost) {
            gameAlert("Insufficient Funds", "You need more cash to buy this upgrade!");
            return;
        }
        state.cash -= cost;
        state.upgrades[upgradeId] = true;

        if (upgradeId === 'course') state.income += 300;
        if (upgradeId === 'bed') state.happiness = Math.min(100, state.happiness + 10);

        gameAlert("Upgrade Purchased!", `You spent $${cost} on ${upgradeId}. Your lifestyle just improved!`);
        updateUI();
        return;
    }

    if (state.cash <= 0 && type !== 'next' && type !== 'sell' && type !== 'withdraw') {
        gameAlert("Out of Cash!", "You have no cash left! You must start the next month or sell stocks.");
        return;
    }

    if (type === 'spend') {
        if (state.cash < 200) {
            gameAlert("Budget Error", "Not enough cash to treat yourself!");
            return;
        }
        state.cash -= 200;
        state.expenses.fun += 200;
        state.happiness = Math.min(100, state.happiness + 20);
        gameAlert("Treat Yourself!", "You bought a new video game! Happiness +20, Cash -$200.");
    } else if (type === 'save') {
        if (state.cash < 500) {
            gameAlert("Budget Error", "Not enough cash to save $500 right now!");
            return;
        }
        state.cash -= 500;
        state.savings += 500;
        gameAlert("Savings Added", "Smart! You moved $500 into your savings account.");
    } else if (type === 'withdraw') {
        if (state.savings < 500) {
            gameAlert("Bank Error", "You need at least $500 in savings to withdraw!");
            return;
        }
        state.savings -= 500;
        state.cash += 500;
        gameAlert("Cash Withdrawn", "You moved $500 from savings to your checking account.");
    } else if (type === 'buy') {
        const qty = parseInt(UI.stockQty.value) || 1;
        const totalCost = state.stockPrice * qty;
        if (state.cash < totalCost) {
            gameAlert("Broker Error", `Not enough cash to buy ${qty} shares! Total cost: $${Math.round(totalCost)}.`);
            return;
        }
        // Update Avg Purchase Price
        const prevValue = (state.sharesOwned * state.avgPurchasePrice);
        state.cash -= totalCost;
        state.sharesOwned += qty;
        state.avgPurchasePrice = (prevValue + totalCost) / state.sharesOwned;
        gameAlert("Stocks Purchased", `You bought ${qty} shares at $${Math.round(state.stockPrice)} each.`);
    } else if (type === 'sell') {
        const qty = parseInt(UI.stockQty.value) || 1;
        if (state.sharesOwned < qty) {
            gameAlert("Broker Error", `You don't own ${qty} shares to sell!`);
            return;
        }
        state.sharesOwned -= qty;
        state.cash += (state.stockPrice * qty);
        if (state.sharesOwned === 0) state.avgPurchasePrice = 0;
        gameAlert("Stocks Sold", `You sold ${qty} shares at $${Math.round(state.stockPrice)} each.`);
    } else if (type === 'buy-lottery') {
        if (state.cash < 10) {
            gameAlert("Empty Pockets", "You can't even afford a $10 ticket!");
            return;
        }
        state.cash -= 10;
        state.happiness = Math.min(100, state.happiness + 1); // A tiny bit of hope

        // 1 in a billion chance
        const win = Math.floor(Math.random() * 1000000000) === 777;
        if (win) {
            state.cash += 10000000;
            gameAlert("IMPOSSIBLE LUCK!", "You just won the $10,000,000 MEGA JACKPOT! Retirement is here!");
        } else {
            gameAlert("Try Again", "The ticket was a loser. AlphaBet Team reminds you that the odds were 1 in 1,000,000,000.");
        }
    }
    updateUI();
}

function nextMonth() {
    // Process finances
    const stockAssets = state.sharesOwned * state.stockPrice;
    const netWorth = state.cash + state.savings + stockAssets;

    const interest = Math.floor(state.savings * 0.005);
    const passiveBonus = netWorth >= 30000 ? 200 : 0;
    const vlogRevenue = state.upgrades.vlog ? Math.floor(Math.random() * 150) : 0;

    const netIncome = state.income - (state.expenses.rent + state.expenses.food + state.expenses.fun);
    state.cash += (netIncome + interest + passiveBonus + vlogRevenue);
    state.savings += interest; // Interest compounds in savings
    state.month++;

    if (vlogRevenue > 80) {
        gameAlert("Viral Video!", `Your vlog is getting views! You earned $${vlogRevenue} in ad revenue this month.`);
    }

    // Stock Market Logic
    state.lastPrice = state.stockPrice;

    // Calculate new price based on deterministic trend + noise
    const trend = (state.sentiment - 50) / 2; // -25 to +25
    const fluctuation = trend + (Math.random() - 0.5) * 30;
    state.stockPrice = Math.max(10, state.stockPrice + fluctuation);

    // Update History
    state.priceHistory.push(state.stockPrice);
    if (state.priceHistory.length > 6) state.priceHistory.shift();

    // Generate Sentiment for NEXT month
    state.sentiment = Math.floor(Math.random() * 100);

    // Impact of stocks on happiness
    if (state.sharesOwned > 0) {
        if (state.stockPrice > state.lastPrice) {
            state.happiness = Math.min(100, state.happiness + 5);
        } else if (state.stockPrice < state.lastPrice) {
            state.happiness = Math.max(0, state.happiness - 5);
        }
    }

    // Happiness Synergies: Raises
    if (state.happiness >= 80 && Math.random() < 0.2) {
        state.income += 100;
        gameAlert("AlphaBet Team Bonus", "Your high happiness led to a $100 monthly raise!");
    }

    // Happiness decay over time
    state.happiness = Math.max(0, state.happiness - 10);

    // Reset monthly variables
    state.expenses.fun = 0;

    // Happiness decay over time
    const decay = 8 + (state.difficulty * 2); // Easy: 10, Med: 12, Hard: 14
    state.happiness = Math.max(0, state.happiness - decay);

    // Random Event - Probability increases if happiness is low OR difficulty is high
    let eventChance = 0.1 * state.difficulty; // Easy: 0.1, Med: 0.2, Hard: 0.3
    if (state.happiness < 40) eventChance += 0.2;
    if (state.happiness < 20) eventChance += 0.4;

    if (Math.random() < eventChance) {
        triggerEvent();
    }

    updateUI();
}

function triggerEvent() {
    // Severity multiplier
    const severity = 1 + ((state.difficulty - 1) * 0.5); // Easy: 1x, Med: 1.5x, Hard: 2x

    let events = [
        { title: "Flat Tire", desc: "Oh no! Your car needs a new tire. Cost: $150.", cost: Math.round(150 * severity) },
        { title: "Birthday Gift", desc: "A relative sent you $50! Happy Birthday.", cost: -50 },
        { title: "Streaming Hike", desc: "Your favorite sub went up. Monthly cost +$10 forever.", expenseAdd: Math.round(10 * severity) },
        { title: "Medical Bill", desc: "Unexpected dental work! You need to pay $800 immediately.", cost: Math.round(800 * severity) },
        { title: "Major Home Repair", desc: "A pipe burst! Total repair costs: $1,500.", cost: Math.round(1500 * severity) }
    ];

    // Filter events based on upgrades
    if (state.upgrades.car) {
        events = events.filter(e => e.title !== "Flat Tire");
        events.push({ title: "Road Trip", desc: "You took a stress-free drive in your reliable car. Happiness +5!", cost: 50, happyBoost: 5 });
    }

    // Health Crises if happiness is very low
    if (state.happiness < 40) {
        events.push(
            { title: "Stress Fever", desc: "You're too stressed to work. Sick leave took a week of pay. Lost: $500.", cost: 0, incomeMod: Math.round(-500 * severity) },
            { title: "Hospital Visit", desc: "Burnout led to a health crisis. Medical bills: $1,200.", cost: Math.round(1200 * severity) }
        );
    }

    // Impact of stocks on happiness
    if (state.sharesOwned > 0) {
        const gain = state.stockPrice - state.avgPurchasePrice;
        if (gain > 20) state.happiness = Math.min(100, state.happiness + 2);
        if (gain < -20) state.happiness = Math.max(0, state.happiness - 2);
    }

    // Add positive events if happiness is high
    if (state.happiness > 75) {
        events.push(
            { title: "Tax Refund", desc: "Your organized records paid off! Refund: $200.", cost: -200 },
            { title: "Found Money", desc: "You found a $20 bill in an old jacket!", cost: -20 }
        );
    }

    const event = events[Math.floor(Math.random() * events.length)];

    UI.eventTitle.innerText = event.title;
    UI.eventDesc.innerText = event.desc;
    UI.eventBox.classList.remove('hidden');

    if (event.cost) {
        state.cash -= event.cost;
        // Milestone 1: Financial Security reduces happiness impact of negative events
        const netWorth = state.cash + state.savings + (state.sharesOwned * state.stockPrice);
        if (event.cost > 0 && netWorth < 5000) {
            state.happiness = Math.max(0, state.happiness - 10);
        }
    }
    if (event.incomeMod) state.cash += event.incomeMod; // Temp lost income
    if (event.happyBoost) state.happiness = Math.min(100, state.happiness + event.happyBoost);
    if (event.expenseAdd) state.expenses.food += event.expenseAdd;
}

// End of game logic
