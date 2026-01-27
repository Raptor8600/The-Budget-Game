const state = {
    month: 1,
    cash: 1000,
    savings: 0,
    investments: 0,
    happiness: 80,
    income: 2500,
    expenses: {
        rent: 800,
        food: 400,
        fun: 0
    },
    goals: {
        emergencyFund: 1000,
        stability: 10000
    },
    history: []
};

let UI = {};

document.addEventListener('DOMContentLoaded', () => {
    UI = {
        cash: document.getElementById('cash'),
        netWorth: document.getElementById('net-worth'),
        happiness: document.getElementById('happiness'),
        month: document.getElementById('month'),
        budgetList: document.getElementById('budget-list'),
        savingsPotential: document.getElementById('savings-potential'),
        tipText: document.getElementById('tip-text'),
        btnSave: document.getElementById('btn-save'),
        btnInvest: document.getElementById('btn-invest'),
        btnSpend: document.getElementById('btn-spend'),
        btnNext: document.getElementById('next-month-btn'),
        eventBox: document.getElementById('event-box'),
        eventTitle: document.getElementById('event-title'),
        eventDesc: document.getElementById('event-description'),
        btnCloseEvent: document.getElementById('close-event')
    };

    // Init listeners
    UI.btnSave.onclick = () => handleAction('save');
    UI.btnInvest.onclick = () => handleAction('invest');
    UI.btnSpend.onclick = () => handleAction('spend');
    UI.btnNext.onclick = nextMonth;
    UI.btnCloseEvent.onclick = () => UI.eventBox.classList.add('hidden');

    updateUI();
});

function updateUI() {
    UI.cash.innerText = `$${state.cash.toLocaleString()}`;
    UI.netWorth.innerText = `$${(state.cash + state.savings + state.investments).toLocaleString()}`;
    UI.month.innerText = state.month;
    UI.happiness.innerText = `${state.happiness}%`;

    const netIncome = state.income - (state.expenses.rent + state.expenses.food + state.expenses.fun);
    UI.savingsPotential.innerText = `$${netIncome.toLocaleString()}`;

    UI.budgetList.innerHTML = `
        <li>Salary: <span style="color: green">+$${state.income}</span></li>
        <li>Rent: <span style="color: red">-$${state.expenses.rent}</span></li>
        <li>Groceries: <span style="color: red">-$${state.expenses.food}</span></li>
        <li>Fun/Spending: <span style="color: red">-$${state.expenses.fun}</span></li>
    `;

    // Simple educational feedback
    if (state.happiness < 40) {
        UI.tipText.innerHTML = "<strong>AlphaBet Team's Warning:</strong> Your happiness is dangerously low! Life isn't just about money. Treat yourself to avoid burnout.";
    } else if (state.cash < 500) {
        UI.tipText.innerHTML = "<strong>Danger!</strong> Your cash is low. Try not to 'Spend for Fun' this month.";
    } else if (state.savings < state.goals.emergencyFund) {
        UI.tipText.innerHTML = "Good start! Focus on hitting your <strong>$1,000 Emergency Fund</strong> goal first.";
    } else {
        UI.tipText.innerHTML = "You've got your safety net! Now consider <strong>Investing</strong> to grow your wealth faster.";
    }
}

function handleAction(type) {
    if (state.cash <= 0 && type !== 'next') {
        alert("You have no cash left! You must start the next month to get your salary.");
        return;
    }

    if (type === 'spend') {
        if (state.cash < 200) {
            alert("Not enough cash to treat yourself!");
            return;
        }
        state.cash -= 200;
        state.expenses.fun += 200;
        state.happiness = Math.min(100, state.happiness + 15);
        alert("You bought a new video game! Happiness +15, Cash -$200.");
    } else if (type === 'save') {
        if (state.cash < 500) {
            alert("Not enough cash to save $500 right now!");
            return;
        }
        state.cash -= 500;
        state.savings += 500;
        alert("Smart! You moved $500 into your savings account.");
    } else if (type === 'invest') {
        if (state.cash < 300) {
            alert("Not enough cash to invest $300!");
            return;
        }
        state.cash -= 300;
        const amount = 300;
        const success = Math.random() > 0.4;
        if (success) {
            state.investments += amount * 1.5;
            alert("The market went up! Your $300 investment is now worth $450.");
        } else {
            state.investments += amount * 0.5;
            alert("Market dip. Your $300 investment is now worth $150.");
        }
    }
    updateUI();
}

function nextMonth() {
    // Process finances
    const netIncome = state.income - (state.expenses.rent + state.expenses.food + state.expenses.fun);
    state.cash += netIncome;
    state.month++;

    // Happiness decay over time
    state.happiness = Math.max(0, state.happiness - 10);

    // Reset monthly variables
    state.expenses.fun = 0;

    // Random Event - Probability increases if happiness is low
    let eventChance = 0.3; // Default 30%
    if (state.happiness < 40) eventChance = 0.5;
    if (state.happiness < 20) eventChance = 0.8;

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

    // Add worse events if happiness is very low
    if (state.happiness < 30) {
        events.push(
            { title: "Burnout!", desc: "You're too tired to work overtime. Income lost: $400.", cost: 400 },
            { title: "Stress Shopping", desc: "You bought something expensive just to feel better. Cost: $300.", cost: 300 }
        );
    }

    const event = events[Math.floor(Math.random() * events.length)];

    UI.eventTitle.innerText = event.title;
    UI.eventDesc.innerText = event.desc;
    UI.eventBox.classList.remove('hidden');

    if (event.cost) state.cash -= event.cost;
    if (event.expenseAdd) state.expenses.food += event.expenseAdd;
}

// Init
UI.btnSave.onclick = () => handleAction('save');
UI.btnInvest.onclick = () => handleAction('invest');
UI.btnSpend.onclick = () => handleAction('spend');
UI.btnNext.onclick = nextMonth;
UI.btnCloseEvent.onclick = () => UI.eventBox.classList.add('hidden');

updateUI();
