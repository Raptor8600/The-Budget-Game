const state = {
    month: 1,
    cash: 1000,
    savings: 0,
    sharesOwned: 0,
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
    history: []
};

let UI = {};

document.addEventListener('DOMContentLoaded', () => {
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
        btnBuyStock: document.getElementById('btn-buy-stock'),
        btnSellStock: document.getElementById('btn-sell-stock'),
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
        shop: {
            course: document.getElementById('buy-course'),
            car: document.getElementById('buy-car'),
            vlog: document.getElementById('buy-vlog'),
            bed: document.getElementById('buy-bed')
        }
    };

    // Init listeners
    UI.btnSave.onclick = () => handleAction('save');
    UI.btnBuyStock.onclick = () => handleAction('buy');
    UI.btnSellStock.onclick = () => handleAction('sell');
    UI.btnSpend.onclick = () => handleAction('spend');
    UI.btnNext.onclick = nextMonth;
    UI.btnCloseEvent.onclick = () => UI.eventBox.classList.add('hidden');

    UI.shop.course.onclick = () => handleAction('buy-upgrade', 'course', 2000);
    UI.shop.car.onclick = () => handleAction('buy-upgrade', 'car', 5000);
    UI.shop.vlog.onclick = () => handleAction('buy-upgrade', 'vlog', 1000);
    UI.shop.bed.onclick = () => handleAction('buy-upgrade', 'bed', 1200);

    updateUI();
});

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

    // Update Market Sentiment UI
    UI.sentimentGauge.style.width = `${state.sentiment}%`;
    if (state.sentiment > 70) UI.marketNews.innerText = "Bullish 🚀";
    else if (state.sentiment < 30) UI.marketNews.innerText = "Bearish 📉";
    else UI.marketNews.innerText = "Neutral ⚖️";

    // Update Sparkline
    const maxP = Math.max(...state.priceHistory, 1);
    UI.sparkline.innerHTML = state.priceHistory.map(p => {
        const height = (p / maxP) * 100;
        return `<div class="spark-bar" style="height: ${height}%"></div>`;
    }).join('');

    const goal = 50000;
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
    if (state.happiness < 40) {
        tip = "<strong>AlphaBet Team's Warning:</strong> Your happiness is dangerously low! Life isn't just about money. Treat yourself to avoid burnout.";
    } else if (state.cash < 500) {
        tip = "<strong>Danger!</strong> Your cash is low. Try not to 'Spend for Fun' this month.";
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

    if (state.cash <= 0 && type !== 'next' && type !== 'sell') {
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
    } else if (type === 'buy') {
        if (state.cash < state.stockPrice) {
            gameAlert("Broker Error", "Not enough cash to buy 1 share!");
            return;
        }
        state.cash -= state.stockPrice;
        state.sharesOwned += 1;
        gameAlert("Stock Purchased", `You bought 1 share at $${Math.round(state.stockPrice)}.`);
    } else if (type === 'sell') {
        if (state.sharesOwned < 1) {
            gameAlert("Broker Error", "You don't own any shares to sell!");
            return;
        }
        state.sharesOwned -= 1;
        state.cash += state.stockPrice;
        gameAlert("Stock Sold", `You sold 1 share at $${Math.round(state.stockPrice)}.`);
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

    // Random Event - Probability increases if happiness is low
    let eventChance = 0.2; // Lower base chance
    if (state.happiness < 40) eventChance = 0.4;
    if (state.happiness < 20) eventChance = 0.7;

    if (Math.random() < eventChance) {
        triggerEvent();
    }

    updateUI();
}

function triggerEvent() {
    let events = [
        { title: "Flat Tire", desc: "Oh no! Your car needs a new tire. Cost: $150.", cost: 150 },
        { title: "Birthday Gift", desc: "A relative sent you $50! Happy Birthday.", cost: -50 },
        { title: "Streaming Hike", desc: "Your favorite sub went up. Monthly cost +$10 forever.", expenseAdd: 10 }
    ];

    // Filter events based on upgrades
    if (state.upgrades.car) {
        events = events.filter(e => e.title !== "Flat Tire");
        events.push({ title: "Road Trip", desc: "You took a stress-free drive in your reliable car. Happiness +5!", cost: 50, happyBoost: 5 });
    }

    // Add worse events if happiness is very low
    if (state.happiness < 30) {
        events.push(
            { title: "Burnout!", desc: "You're too tired to work overtime. Income lost: $400.", cost: 400 },
            { title: "Stress Shopping", desc: "You bought something expensive just to feel better. Cost: $300.", cost: 300 }
        );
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
    if (event.happyBoost) state.happiness = Math.min(100, state.happiness + event.happyBoost);
    if (event.expenseAdd) state.expenses.food += event.expenseAdd;
}

// Init
UI.btnSave.onclick = () => handleAction('save');
UI.btnBuyStock.onclick = () => handleAction('buy');
UI.btnSellStock.onclick = () => handleAction('sell');
UI.btnSpend.onclick = () => handleAction('spend');
UI.btnNext.onclick = nextMonth;
UI.btnCloseEvent.onclick = () => UI.eventBox.classList.add('hidden');

updateUI();
