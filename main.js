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
        bed: false,
        mansion: false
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
    valuation: 50,
    difficulty: 1,
    winGoal: 150000,
    baseGoal: 150000,
    loans: [],
    currentBank: 'alphatrust',
    bankData: {
        alphatrust: { name: "AlphaTrust", rate: 0.001, min: 0 },
        globallink: { name: "GlobalLink", rate: 0.0025, min: 0 },
        deltasecure: { name: "DeltaSecure", rate: 0.005, min: 1000 }
    },
    businesses: [],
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
            btnMaxBuy: document.getElementById('btn-max-buy'),
            btnMaxSell: document.getElementById('btn-max-sell'),
            btnDoctor: document.getElementById('btn-doctor'),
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
            valuationGauge: document.getElementById('valuation-gauge'),
            valuationNews: document.getElementById('valuation-news'),
            sparkline: document.getElementById('price-sparkline'),
            savingsAccount: document.getElementById('savings-account'),
            sharesOwned: document.getElementById('shares-owned'),
            unrealizedPL: document.getElementById('unrealized-pl'),
            debtAmount: document.getElementById('debt-amount'),
            stockQty: document.getElementById('stock-qty'),
            goalLabel: document.querySelector('.progress-label'),
            diffModal: document.getElementById('difficulty-modal'),
            bankruptModal: document.getElementById('bankrupt-modal'),
            businessManager: document.getElementById('business-manager'),
            businessList: document.getElementById('business-list'),
            bankSelector: document.getElementById('bank-selector'),
            bankStatus: document.getElementById('bank-status'),
            btnScratcher: document.getElementById('btn-scratcher'),
            btnMega: document.getElementById('btn-mega'),
            btnLoanShark: document.getElementById('btn-loan-shark'),
            btnLoanBank: document.getElementById('btn-loan-bank'),
            bankLoanAmt: document.getElementById('bank-loan-amt'),
            loanList: document.getElementById('loan-list'),
            shop: {
                course: document.getElementById('buy-course'),
                car: document.getElementById('buy-car'),
                bed: document.getElementById('buy-bed'),
                mansion: document.getElementById('buy-mansion'),
                gig: document.getElementById('buy-biz-gig'),
                saas: document.getElementById('buy-biz-saas'),
                retail: document.getElementById('buy-biz-retail')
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
        UI.btnMaxBuy.onclick = () => {
            const qty = Math.floor(state.cash / state.stockPrice);
            if (qty > 0) {
                UI.stockQty.value = qty;
                handleAction('buy');
            } else {
                gameAlert("Broker Error", "You can't afford even 1 share!");
            }
        };
        UI.btnMaxSell.onclick = () => {
            if (state.sharesOwned > 0) {
                UI.stockQty.value = state.sharesOwned;
                handleAction('sell');
            } else {
                gameAlert("Broker Error", "You don't own any shares to sell!");
            }
        };
        UI.btnDoctor.onclick = () => handleAction('doctor');
        UI.btnSpend.onclick = () => handleAction('spend');
        UI.btnNext.onclick = nextMonth;
        UI.btnCloseEvent.onclick = () => UI.eventBox.classList.add('hidden');

        // Shop Listeners
        UI.shop.course.onclick = () => handleAction('buy-upgrade', 'course', 2000);
        UI.shop.car.onclick = () => handleAction('buy-upgrade', 'car', 5000);
        UI.shop.bed.onclick = () => handleAction('buy-upgrade', 'bed', 1200);
        UI.shop.mansion.onclick = () => handleAction('buy-upgrade', 'mansion', 15000);

        // Business Listeners
        UI.shop.gig.onclick = () => handleAction('buy-business', 'gig');
        UI.shop.saas.onclick = () => handleAction('buy-business', 'saas');
        UI.shop.retail.onclick = () => handleAction('buy-business', 'retail');

        // Difficulty Listeners
        UI.btnDiffEasy.onclick = () => startGame(1);
        UI.btnDiffMedium.onclick = () => startGame(2);
        UI.btnDiffHard.onclick = () => startGame(3);

        UI.bankSelector.onchange = (e) => {
            state.currentBank = e.target.value;
            updateUI();
        };

        UI.btnScratcher.onclick = () => handleAction('buy-scratcher');
        UI.btnMega.onclick = () => handleAction('buy-mega');
        UI.btnLoanShark.onclick = () => handleAction('loan-shark');
        UI.btnLoanBank.onclick = () => handleAction('loan-bank');

        updateUI();
    } catch (e) {
        console.error("Game Init Failed:", e);
    }
});

function startGame(level) {
    state.difficulty = level;
    if (level === 2) state.baseGoal = 200000;
    else if (level === 3) state.baseGoal = 600000;
    else state.baseGoal = 150000;

    recalculateWinGoal();

    UI.diffModal.classList.add('hidden');
    updateUI(); // This will recalculate and display the new goal
}

function recalculateWinGoal() {
    const expenses = state.expenses.rent + state.expenses.food;
    const bizMaint = state.businesses.reduce((sum, b) => sum + b.maint, 0);
    const totalDebt = state.loans.reduce((sum, l) => sum + l.amount, 0);

    // Each $1,000 of debt adds $5,000 to the retirement requirement (Stress/Risk)
    const debtStress = (totalDebt / 1000) * 5000;
    const totalMonthlyDrain = expenses + bizMaint;

    state.winGoal = state.baseGoal + (totalMonthlyDrain * 50) + debtStress;
}
window.startGame = startGame; // Ensure global access

const gameAlert = (title, desc) => {
    UI.eventTitle.innerText = title;
    UI.eventDesc.innerText = desc;
    UI.eventBox.classList.remove('hidden');
};

function updateUI() {
    recalculateWinGoal();
    if (UI.goalLabel) {
        UI.goalLabel.innerHTML = `Retirement Goal ($${Math.round(state.winGoal).toLocaleString()}): <span id="progress-percent">0%</span>`;
        UI.progressPercent = document.getElementById('progress-percent');
    }

    UI.cash.innerText = `$${state.cash.toLocaleString()}`;
    const stockAssets = state.sharesOwned * state.stockPrice;
    const totalDebt = state.loans.reduce((sum, l) => sum + l.amount, 0);
    const netWorth = (state.cash + state.savings + stockAssets) - totalDebt;
    UI.netWorth.innerText = `$${netWorth.toLocaleString()}`;
    UI.debtAmount.innerText = `$${totalDebt.toLocaleString()}`;
    UI.month.innerText = state.month;
    UI.happiness.innerText = `${state.happiness}%`;

    // Calculate Perks/Badges
    let perks = "";
    if (netWorth >= 30000) perks += "💎 <strong>Wealthy Tier:</strong> +$200 Passive active.<br>";
    else if (netWorth >= 15000) perks += "⭐ <strong>Investor Tier:</strong> Market luck improved.<br>";
    else if (netWorth >= 5000) perks += "🛡️ <strong>Security Tier:</strong> Stress protection active.<br>";

    if (state.upgrades.course) perks += "🎓 <strong>Professional:</strong> Salary boost active.<br>";
    if (state.upgrades.car) perks += "🚗 <strong>Reliable:</strong> Auto-expenses reduced.<br>";
    if (state.upgrades.mansion) perks += "🏰 <strong>Estate:</strong> Happiness decay reduced.<br>";
    if (state.debt > 0) perks += "🚩 <strong>Debt Burden:</strong> Interest active.<br>";
    UI.stockPrice.innerText = `$${Math.round(state.stockPrice)}`;
    UI.sharesOwned.innerText = state.sharesOwned;
    UI.savingsAccount.innerText = `$${state.savings.toLocaleString()}`;

    // Update Unrealized P/L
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

    // Update Valuation UI
    UI.valuationGauge.style.width = `${state.valuation}%`;
    if (state.valuation > 80) UI.valuationNews.innerText = "Very Overbought ⚠️";
    else if (state.valuation > 65) UI.valuationNews.innerText = "Overbought 🚩";
    else if (state.valuation < 20) UI.valuationNews.innerText = "Deeply Oversold 💎";
    else if (state.valuation < 35) UI.valuationNews.innerText = "Oversold ✨";
    else UI.valuationNews.innerText = "Fair Value ⚖️";

    // Update Bank UI
    if (UI.bankStatus) {
        const bank = state.bankData[state.currentBank];
        UI.bankStatus.innerText = `Current Bank: ${bank.name} (${(bank.rate * 100).toFixed(2)}% Int)`;
    }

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

    // Loans UI
    UI.loanList.innerHTML = state.loans.length === 0 ? "No active debt." : state.loans.map((l, i) => `
        <div style="display: flex; justify-content: space-between; margin-bottom: 0.25rem;">
            <span>${l.type === 'shark' ? '🦈' : '🏦'} $${l.amount.toLocaleString()} (Due M${l.dueMonth})</span>
            <button onclick="handleAction('loan-pay', ${l.id})" style="font-size: 0.6rem; padding: 0 0.25rem;">Pay</button>
        </div>
    `).join('');

    const canBankLoan = state.savings >= (netWorth * 0.3) && netWorth > 0;
    UI.btnLoanBank.disabled = !canBankLoan;
    if (!canBankLoan) {
        UI.btnLoanBank.title = "Requires Savings >= 30% of Net Worth";
    } else {
        UI.btnLoanBank.title = "Bank Loan Available";
    }

    // Tier Badges and Upgrades in Tip Text

    // Update Tips Logic (Priority based)
    let tip = "";
    if (state.cash < -5000) {
        tip = "<strong>BANKRUPTCY WARNING:</strong> Your cash is dangerously low. Liquidate assets now or face a total crash!";
    } else if (state.debt > state.savings * 3 && state.debt > 0) {
        tip = "<strong>Loan Shark Warning:</strong> Your debt is spiraling! The 10% interest will crush your net worth. Pay it back!";
    } else if (state.sharesOwned > 0) {
        const pl = (state.stockPrice - state.avgPurchasePrice) * state.sharesOwned;
        if (pl < -2000) tip = "<strong>Portfolio Stress:</strong> Your massive losses are crushing your mood. Consider selling to reduce risk.";
        else if (pl > 5000) tip = "<strong>Wealth Euphoria:</strong> Your portfolio is soaring! Use these gains to secure your future.";
    }

    if (!tip && state.happiness < 40) {
        tip = "<strong>Burnout Warning:</strong> Your happiness is low! Treat yourself or visit the Private Doctor to avoid a crisis.";
    } else if (!tip && state.cash < 500) {
        const reqS = Math.max(0, netWorth * 0.3);
        if (state.savings < reqS) {
            tip = `<strong>Need Cash?</strong> The bank requires 30% of net worth in savings ($${Math.round(reqS).toLocaleString()}). Build your savings or use a <strong>Loan Shark</strong>.`;
        } else {
            tip = "<strong>Low Cash:</strong> You qualify for a <strong>Bank Loan</strong> or can use a <strong>Loan Shark</strong> for emergency liquidity.";
        }
    } else if (!tip && state.savings < state.goals.emergencyFund) {
        tip = "Focus on hitting your <strong>$1,000 Emergency Fund</strong> first!";
    } else if (!tip) {
        tip = "Your finances look stable! Keep investing or start a business to reach retirement faster.";
    }

    // Update Shop Buttons
    UI.shop.course.disabled = state.upgrades.course;
    if (state.upgrades.course) UI.shop.course.innerText = "🎓 Course Owned";
    UI.shop.car.disabled = state.upgrades.car;
    if (state.upgrades.car) UI.shop.car.innerText = "🚗 Car Owned";
    UI.shop.bed.disabled = state.upgrades.bed;
    if (state.upgrades.bed) UI.shop.bed.innerText = "🛌 Luxury Bed Owned";
    UI.shop.mansion.disabled = state.upgrades.mansion;
    if (state.upgrades.mansion) UI.shop.mansion.innerText = "🏰 Smart Home Owned";

    // Shop Business Status
    const hasGig = state.businesses.some(b => b.id === 'gig');
    UI.shop.gig.disabled = hasGig;
    if (hasGig) UI.shop.gig.innerText = "🛠️ Agency Running";

    const hasSaaS = state.businesses.some(b => b.id === 'saas');
    UI.shop.saas.disabled = hasSaaS;
    if (hasSaaS) UI.shop.saas.innerText = "💻 SaaS Running";

    const hasRetail = state.businesses.some(b => b.id === 'retail');
    UI.shop.retail.disabled = hasRetail;
    if (hasRetail) UI.shop.retail.innerText = "🏪 Shop Running";

    updateBusinessUI();

    // Check Victory
    if (netWorth >= goal && state.happiness >= 75) {
        UI.victoryModal.classList.remove('hidden');
    }

    const netIncome = state.income - (state.expenses.rent + state.expenses.food + state.expenses.fun);
    const bank = state.bankData[state.currentBank];
    const interest = Math.floor(state.savings * bank.rate);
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

        gameAlert("Location Purchased!", `You spent $${cost} on ${upgradeId}. Your lifestyle just improved!`);
        updateUI();
        return;
    }

    if (type === 'buy-business') {
        const bizData = {
            gig: { name: "Gig Agency", cost: 500, rev: 150, maint: 50 },
            saas: { name: "SaaS Startup", cost: 5000, rev: 800, maint: 200 },
            retail: { name: "Retail Store", cost: 20000, rev: 3500, maint: 1000 }
        }[upgradeId];

        if (state.cash < bizData.cost) {
            gameAlert("Funding Denied", `You need $${bizData.cost} to launch this business.`);
            return;
        }
        state.cash -= bizData.cost;
        state.businesses.push({
            id: upgradeId,
            name: bizData.name,
            health: 100,
            baseRev: bizData.rev,
            maint: bizData.maint
        });
        gameAlert("Business Launched!", `Congratulations! Your ${bizData.name} is now operational.`);
        updateUI();
        return;
    }

    if (type === 'maintain-biz') {
        const biz = state.businesses.find(b => b.id === upgradeId);
        if (state.cash < biz.maint) {
            gameAlert("Bank Error", "Not enough cash for maintenance!");
            return;
        }
        state.cash -= biz.maint;
        biz.health = Math.min(100, biz.health + 20);
        gameAlert("Maintenance Done", `You performed maintenance on ${biz.name}. Health +20%.`);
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
    } else if (type === 'doctor') {
        if (state.cash < 1500) {
            gameAlert("Bank Error", "Private check-ups aren't cheap! You need $1,500.");
            return;
        }
        state.cash -= 1500;
        state.happiness = Math.min(100, state.happiness + 30);
        gameAlert("Health Check-up", "You spent $1,500 on a top-tier medical exam. You feel significantly better! Happiness +30.");
    } else if (type === 'buy-scratcher') {
        if (state.cash < 1) {
            gameAlert("Empty Pockets", "You can't even afford a $1 scratcher!");
            return;
        }
        state.cash -= 1;
        state.happiness = Math.min(100, state.happiness + 0.5);
        if (Math.random() < 0.2) { // 1 in 5
            state.cash += 5;
            gameAlert("Winner!", "You won $5 from the scratcher! Lucky you.");
        } else {
            gameAlert("Loser", "Better luck next time. It only cost $1 anyway.");
        }
    } else if (type === 'buy-mega') {
        if (state.cash < 10) {
            gameAlert("Empty Pockets", "Mega Millions costs $10!");
            return;
        }
        state.cash -= 10;
        state.happiness = Math.min(100, state.happiness + 1);
        if (Math.floor(Math.random() * 1000000000) === 777) {
            state.cash += 10000000;
            gameAlert("IMPOSSIBLE LUCK!", "JACKPOT! You won $10,000,000!");
        } else {
            gameAlert("Loser", "The 1-in-a-billion dream remains a dream.");
        }
    } else if (type === 'loan-bank') {
        const stockAssets = state.sharesOwned * state.stockPrice;
        const totalDebt = state.loans.reduce((sum, l) => sum + l.amount, 0);
        const netWorth = (state.cash + state.savings + stockAssets) - totalDebt;

        // 30% Net Worth in Savings Requirement
        const requiredSavings = Math.max(0, netWorth * 0.3);
        if (state.savings < requiredSavings) {
            gameAlert("Loan Rejected", `The bank requires at least 30% of your Net Worth in Savings. You need $${Math.round(requiredSavings).toLocaleString()} in savings (Current: $${state.savings.toLocaleString()}).`);
            return;
        }

        const amt = parseInt(UI.bankLoanAmt.value);
        state.cash += amt;
        state.loans.push({ id: Date.now(), amount: amt, rate: 0.02, dueMonth: state.month + 3, type: 'bank' });
        gameAlert("Bank Credit", `Approved! You borrowed $${amt.toLocaleString()} at 2% monthly interest. Term: 3 months.`);
    } else if (type === 'loan-pay') {
        const loanIndex = state.loans.findIndex(l => l.id === upgradeId);
        if (loanIndex === -1) return;
        const loan = state.loans[loanIndex];
        if (state.cash < loan.amount) {
            gameAlert("Bank Error", "You don't have enough cash to pay off this specific loan principal.");
            return;
        }
        state.cash -= loan.amount;
        state.loans.splice(loanIndex, 1);
        gameAlert("Loan Repaid", "You cleared a debt! Your net worth requirement just dropped.");
    }
    updateUI();
}

function nextMonth() {
    // Process finances
    const interestRate = state.bankData[state.currentBank].rate;
    const minBalance = state.bankData[state.currentBank].min;

    let interest = 0;
    if (state.savings >= minBalance) {
        interest = Math.floor(state.savings * interestRate);
    } else if (state.currentBank === 'deltasecure') {
        gameAlert("Bank Update", "DeltaSecure requires $1,000 for interest. You earned $0.");
    }

    // Dynamic Interest Rates (Change every 5 months)
    if (state.month % 5 === 0) {
        for (let b in state.bankData) {
            const change = (Math.random() * 0.002) - 0.001; // +/- 0.1%
            state.bankData[b].rate = Math.max(0.0005, Math.min(0.01, state.bankData[b].rate + change));
        }
    }

    // Process Loans
    let totalLoanInt = 0;
    let bankGarnished = 0;

    state.loans.forEach(loan => {
        // Apply monthly interest
        const interest = Math.floor(loan.amount * loan.rate);
        totalLoanInt += interest;
        loan.amount += interest;

        // Check if overdue
        if (state.month >= loan.dueMonth) {
            if (loan.type === 'shark') {
                state.happiness = Math.max(0, state.happiness - 20);
                gameAlert("Shark Collector", "The shark's thugs paid you a visit. You're terrified. Happiness -20.");
            } else {
                const garnish = 500;
                bankGarnished += garnish;
                state.cash -= garnish;
                gameAlert("Bank Garnish", "AlphaTrust has marked your loan as delinquent. They just garnished $500 from your account.");
            }
        }
    });

    const stockAssets = state.sharesOwned * state.stockPrice;
    const totalDebt = state.loans.reduce((sum, l) => sum + l.amount, 0);
    const netWorth = (state.cash + state.savings + stockAssets) - totalDebt;
    const passiveBonus = netWorth >= 30000 ? 300 : 0;
    const netIncome = state.income - (state.expenses.rent + state.expenses.food + state.expenses.fun);

    // Process Businesses
    let totalBizRev = 0;
    state.businesses.forEach(biz => {
        const rev = Math.floor(biz.baseRev * (biz.health / 100));
        totalBizRev += rev;
        // Natural decay: -10% health per month
        biz.health = Math.max(0, biz.health - 10);
    });

    state.cash += (netIncome + interest + passiveBonus + totalBizRev);
    state.savings += interest; // Interest compounds in savings
    state.month++;

    if (totalBizRev > 0) {
        gameAlert("Monthly Profits", `Your businesses generated $${totalBizRev.toLocaleString()} in net profit this month!`);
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

    // Update Valuation (Current month state)
    const minP = Math.min(...state.priceHistory);
    const maxP = Math.max(...state.priceHistory);
    const range = maxP - minP || 1;
    state.valuation = ((state.stockPrice - minP) / range) * 100;

    // Impact of stocks on happiness (Merged Logic)
    if (state.sharesOwned > 0) {
        const totalPL = (state.stockPrice - state.avgPurchasePrice) * state.sharesOwned;
        const plImpact = Math.floor(totalPL / 500); // 1 point per $500
        state.happiness = Math.max(0, Math.min(100, state.happiness + plImpact));
    }

    // Happiness Synergies: Raises
    if (state.happiness >= 80 && Math.random() < 0.2) {
        state.income += 100;
        gameAlert("AlphaBet Team Bonus", "Your high happiness led to a $100 monthly raise!");
    }

    // Reset monthly variables
    state.expenses.fun = 0;

    // Happiness decay over time (Corrected)
    let decay = 8 + (state.difficulty * 2); // Easy: 10, Med: 12, Hard: 14
    if (state.upgrades.mansion) decay -= 4;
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

function updateBusinessUI() {
    if (!UI.businessList) return;
    if (state.businesses.length === 0) {
        UI.businessManager.classList.add('hidden');
        return;
    }
    UI.businessManager.classList.remove('hidden');
    UI.businessList.innerHTML = state.businesses.map(biz => `
        <div class="sub-card" style="border-left: 4px solid #3b82f6;">
            <div style="display: flex; justify-content: space-between; align-items: center;">
                <div style="font-weight: 700;">${biz.name}</div>
                <div style="font-size: 0.75rem;">Health: ${biz.health}%</div>
            </div>
            <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 0.5rem;">
                <div style="font-size: 0.8rem; color: #059669;">Profit: +$${Math.floor(biz.baseRev * (biz.health / 100))}</div>
                <button onclick="handleAction('maintain-biz', '${biz.id}')" class="shop-btn" style="padding: 0.2rem 0.5rem; font-size: 0.7rem;">Maintain ($${biz.maint})</button>
            </div>
        </div>
    `).join('');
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
