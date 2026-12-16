const form = document.getElementById("transaction-form");
const description = document.getElementById("description");
const amount = document.getElementById("amount");
const type = document.getElementById("type");
const category = document.getElementById("category");
const date = document.getElementById("date");
const filter = document.getElementById("filter");

const transactionList = document.getElementById("transaction-list");
const errorMessage = document.getElementById("error-message");
const successMessage = document.getElementById("success-message");
const themeBtn = document.getElementById("theme-btn");

let transactions = JSON.parse(
    localStorage.getItem("fintrack-transactions") || "[]"
);

const categories = {
    income: [
        "Salary",
        "Allowance",
        "Freelance",
        "Gift",
        "Other Income"
    ],
    expense: [
        "Food",
        "Transport",
        "Shopping",
        "Education",
        "Entertainment",
        "Bills",
        "Healthcare",
        "Other Expense"
    ]
};

const formatMoney = (value) => {
    return value.toLocaleString("en-IN", {
        style: "currency",
        currency: "INR"
    });
};

function setToday() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    date.value = `${year}-${month}-${day}`;
}

function updateCategories() {
    category.innerHTML = '<option value="">Select category</option>';

    categories[type.value].forEach((item) => {
        const option = document.createElement("option");
        option.value = item;
        option.textContent = item;
        category.appendChild(option);
    });
}

type.addEventListener("change", updateCategories);

function saveTransactions() {
    localStorage.setItem(
        "fintrack-transactions",
        JSON.stringify(transactions)
    );
}

form.addEventListener("submit", (event) => {
    event.preventDefault();

    errorMessage.textContent = "";
    successMessage.textContent = "";

    const desc = description.value.trim();
    const value = Number(amount.value);

    if (!desc || !amount.value || !type.value ||
        !category.value || !date.value) {
        errorMessage.textContent = "Please fill in all fields.";
        return;
    }

    if (!Number.isFinite(value) || value <= 0) {
        errorMessage.textContent = "Amount must be a positive number.";
        return;
    }

    if (value < 0.01 || amount.validity.stepMismatch) {
        errorMessage.textContent = "Enter a valid amount with up to two decimal places.";
        return;
    }

    const transaction = {
        id: Date.now(),
        description: desc,
        amount: value,
        type: type.value,
        category: category.value,
        date: date.value
    };

    transactions.push(transaction);

    saveTransactions();

    filter.value = "all";
    updateUI();

    form.reset();
    updateCategories();
    setToday();

    successMessage.textContent = "Transaction added successfully!";

    setTimeout(() => {
        successMessage.textContent = "";
    }, 3000);
});

function updateSummary() {
    const income = transactions
        .filter((t) => t.type === "income")
        .reduce((total, t) => total + t.amount, 0);

    const expense = transactions
        .filter((t) => t.type === "expense")
        .reduce((total, t) => total + t.amount, 0);

    const balance = income - expense;

    document.getElementById("total-income").textContent =
        formatMoney(income);

    document.getElementById("total-expense").textContent =
        formatMoney(expense);

    const balanceElement = document.getElementById("balance");

    balanceElement.textContent = formatMoney(balance);

    balanceElement.style.color =
        balance < 0 ? "var(--red)" : "var(--primary)";
}

function renderTransactions() {
    transactionList.innerHTML = "";

    const selectedFilter = filter.value;

    const filteredTransactions = transactions.filter((t) => {
        return selectedFilter === "all" || t.type === selectedFilter;
    });

    document.getElementById("transaction-count").textContent =
        `${filteredTransactions.length} transaction(s)`;

    if (filteredTransactions.length === 0) {
        transactionList.innerHTML = `
            <div class="empty-state">
                <span>📋</span>
                <h3>No transactions found</h3>
                <p>Add a transaction or change the filter.</p>
            </div>
        `;
        return;
    }

    const sortedTransactions = [...filteredTransactions].sort(
        (a, b) => b.date.localeCompare(a.date) || b.id - a.id
    );

    sortedTransactions.forEach((transaction) => {

        const { id, description, amount, type, category, date } =
            transaction;

        const item = document.createElement("div");
        item.className = `transaction ${type}`;

        const info = document.createElement("div");
        info.className = "transaction-info";

        const title = document.createElement("h4");
        title.textContent = description;

        const details = document.createElement("p");
        details.textContent = `${category} • ${date}`;

        info.append(title, details);

        const price = document.createElement("span");
        price.className = "transaction-amount";

        price.textContent =
            `${type === "income" ? "+" : "-"}${formatMoney(amount)}`;

        const deleteBtn = document.createElement("button");
        deleteBtn.className = "delete-btn";
        deleteBtn.textContent = "Delete";
        deleteBtn.setAttribute("aria-label", `Delete ${description}`);

        deleteBtn.addEventListener("click", () => {
            deleteTransaction(id);
        });

        item.append(info, price, deleteBtn);
        transactionList.appendChild(item);
    });
}

function deleteTransaction(id) {
    const confirmed = confirm("Delete this transaction?");

    if (!confirmed) return;

    transactions = transactions.filter((t) => t.id !== id);

    saveTransactions();
    updateUI();
}

filter.addEventListener("change", renderTransactions);

function renderChart() {
    const chart = document.getElementById("category-chart");
    chart.innerHTML = "";

    const expenses = transactions.filter(
        (t) => t.type === "expense"
    );

    const total = expenses.reduce(
        (sum, t) => sum + t.amount, 0
    );

    if (total === 0) {
        chart.innerHTML = `
            <div class="empty-state">
                <span>📊</span>
                <p>Add expenses to view your spending breakdown.</p>
            </div>
        `;
        return;
    }

    const grouped = {};

    expenses.forEach((t) => {
        grouped[t.category] =
            (grouped[t.category] || 0) + t.amount;
    });

    Object.entries(grouped)
        .sort((a, b) => b[1] - a[1])
        .forEach(([name, value]) => {

            const percentage = (value / total) * 100;

            const item = document.createElement("div");
            item.className = "chart-item";

            const label = document.createElement("div");
            label.className = "chart-label";

            const categoryName = document.createElement("span");
            categoryName.textContent = name;

            const categoryValue = document.createElement("span");
            categoryValue.textContent =
                `${formatMoney(value)} (${percentage.toFixed(1)}%)`;

            label.append(categoryName, categoryValue);

            const track = document.createElement("div");
            track.className = "chart-track";

            const bar = document.createElement("div");
            bar.className = "chart-bar";
            bar.style.width = `${percentage}%`;

            track.appendChild(bar);
            item.append(label, track);
            chart.appendChild(item);
        });
}

function updateThemeButton() {
    themeBtn.textContent = document.body.classList.contains("dark")
        ? "☀️ Light Mode"
        : "🌙 Dark Mode";
}

if (localStorage.getItem("fintrack-theme") === "dark") {
    document.body.classList.add("dark");
}

themeBtn.addEventListener("click", () => {
    document.body.classList.toggle("dark");

    const theme = document.body.classList.contains("dark")
        ? "dark"
        : "light";

    localStorage.setItem("fintrack-theme", theme);

    updateThemeButton();
});

document.getElementById("export-btn").addEventListener("click", () => {

    if (transactions.length === 0) {
        alert("No transactions to export.");
        return;
    }

    const escapeCSV = (value) => {
        let text = String(value);

        if (/^[=+\-@\t\r\n]/.test(text)) {
            text = "'" + text;
        }

        return `"${text.replace(/"/g, '""')}"`;
    };

    const rows = [
        ["Description", "Amount", "Type", "Category", "Date"],
        ...transactions.map((t) => [
            t.description,
            t.amount,
            t.type,
            t.category,
            t.date
        ])
    ];

    const csv = rows
        .map((row) => row.map(escapeCSV).join(","))
        .join("\n");

    const blob = new Blob(["\uFEFF", csv], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "fintrack-transactions.csv";

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
});

function updateUI() {
    updateSummary();
    renderTransactions();
    renderChart();
}

setToday();
updateCategories();
updateThemeButton();
updateUI();
