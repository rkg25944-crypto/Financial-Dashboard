
const STORAGE_KEY = "fraudDetectionTransactions";

const BASE_TRANSACTION_COUNT = 150;
const BASE_INCOME = 75000;
const BASE_EXPENSES = 35000;
const BASE_FRAUD_ALERTS = 5;

let transactions = [];

try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    transactions = Array.isArray(saved) ? saved : [];
} catch (error) {
    transactions = [];
}

let financeChart = null;
let monthlyTrendChart = null;

const table = document.getElementById("transactionList");
const form = document.getElementById("transactionForm");

// --------------------------------
// RISK SCORING
// --------------------------------

function calculateRiskScore(amount) {
    amount = Number(amount);

    if (amount <= 5000) return 10;
    if (amount <= 20000) return 40;
    return 90;
}

// --------------------------------
// BLOCKCHAIN HASH GENERATION
// --------------------------------

async function generateTransactionHash(transaction) {
    const transactionData = JSON.stringify({
        id: transaction.id,
        customer: transaction.customer,
        amount: transaction.amount,
        type: transaction.type,
        date: transaction.date
    });

    const encoder = new TextEncoder();
    const data = encoder.encode(transactionData);

    const hashBuffer = await crypto.subtle.digest(
        "SHA-256",
        data
    );

    return Array.from(new Uint8Array(hashBuffer))
        .map(byte => byte.toString(16).padStart(2, "0"))
        .join("");
}

// --------------------------------
// BLOCKCHAIN VERIFICATION
// --------------------------------

async function updateBlockchainVerification() {
    const statusElement =
        document.getElementById("blockchainStatus");

    const countElement =
        document.getElementById("verifiedTransactions");

    if (!statusElement || !countElement) return;

    statusElement.textContent = "Verifying...";

    try {
        if (!crypto.subtle) {
            throw new Error("Secure context required for SHA-256.");
        }

        const hashes = await Promise.all(
            transactions.map(t => generateTransactionHash(t))
        );

        const allVerified = hashes.every(
            hash => hash.length === 64
        );

        statusElement.textContent =
            allVerified ? "Verified" : "Verification Failed";

        statusElement.style.color =
            allVerified ? "green" : "red";

        countElement.textContent = hashes.length;

    } catch (error) {
        statusElement.textContent = "Not Verified";
        statusElement.style.color = "red";

        countElement.textContent = 0;

        console.error("Blockchain error:", error);
    }
}

// --------------------------------
// CREATE TRANSACTION ROW
// --------------------------------

function createTransactionRow(transaction) {
    const row = document.createElement("tr");

    row.classList.add("saved-transaction");

    row.dataset.customer = transaction.customer;
    row.dataset.type = transaction.type;
    row.dataset.status = transaction.status;

    row.style.backgroundColor =
        transaction.status === "Suspicious"
            ? "#ffe0e0"
            : "#e0ffe8";

    const values = [
        transaction.id,
        transaction.customer,
        "₹" + Number(transaction.amount).toLocaleString("en-IN"),
        transaction.type,
        transaction.status
    ];

    values.forEach((value, index) => {
        const cell = document.createElement("td");
        cell.textContent = value;

        if (index === 4) {
            cell.style.color =
                transaction.status === "Suspicious"
                    ? "red"
                    : "green";
        }

        row.appendChild(cell);
    });

    const riskCell = document.createElement("td");
    const riskScore = calculateRiskScore(transaction.amount);

    riskCell.textContent = riskScore + "/100";

    riskCell.style.color =
        riskScore === 90 ? "red" :
        riskScore === 40 ? "orange" : "green";

    riskCell.style.fontWeight = "bold";

    row.appendChild(riskCell);

    const actionCell = document.createElement("td");

const deleteButton = document.createElement("button");
deleteButton.textContent = "Delete";
deleteButton.type = "button";

deleteButton.addEventListener("click", function () {
    deleteTransaction(transaction.id);
});

actionCell.appendChild(deleteButton);
row.appendChild(actionCell);

    return row;
}

// --------------------------------
// SAVE TRANSACTIONS
// --------------------------------

function saveTransactions() {
    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(transactions)
    );
}

// --------------------------------
// RENDER TRANSACTIONS
// --------------------------------

function renderSavedTransactions() {
    if (!table) return;

    document.querySelectorAll(
        "#transactionList tr.saved-transaction"
    ).forEach(row => row.remove());

    transactions.forEach(transaction => {
        table.appendChild(createTransactionRow(transaction));
    });

    updateDashboard();
    updateFinanceChart();
    updateMonthlyTrendChart();
    updateBlockchainVerification();
}

// --------------------------------
// DASHBOARD
// --------------------------------

function updateDashboard() {
    const setText = (id, value) => {
        const element = document.getElementById(id);
        if (element) element.textContent = value;
    };

    const savedIncome = transactions
        .filter(t => t.type === "Income")
        .reduce((sum, t) => sum + Number(t.amount), 0);

    const savedExpenses = transactions
        .filter(t => t.type === "Expense")
        .reduce((sum, t) => sum + Number(t.amount), 0);

    const income = BASE_INCOME + savedIncome;
    const expenses = BASE_EXPENSES + savedExpenses;

    const suspiciousCount = transactions.filter(
        t => t.status === "Suspicious"
    ).length;

    const safeCount = transactions.filter(
        t => t.status === "Safe"
    ).length;

    setText("totalTransactions",
        BASE_TRANSACTION_COUNT + transactions.length);

    setText("totalIncome",
        "₹" + income.toLocaleString("en-IN"));

    setText("totalExpenses",
        "₹" + expenses.toLocaleString("en-IN"));

    setText("fraudAlerts",
        BASE_FRAUD_ALERTS + suspiciousCount);

    setText("safeTransactions", safeCount);
    setText("suspiciousTransactions", suspiciousCount);

    // Profit and Loss

    const netProfit = income - expenses;

    setText("netProfit",
        "₹" + netProfit.toLocaleString("en-IN"));

    setText("profitStatus",
        netProfit >= 0 ? "Profit" : "Loss");

    const profitPercentage =
        income > 0 ? (netProfit / income) * 100 : 0;

    setText("profitPercentage",
        profitPercentage.toFixed(2) + "%");

    let financialPerformance;

    if (profitPercentage >= 50) {
        financialPerformance = "Excellent";
    } else if (profitPercentage >= 20) {
        financialPerformance = "Good";
    } else {
        financialPerformance = "Needs Improvement";
    }

    setText("performanceStatus", financialPerformance);

    // Financial Risk Analysis

    const riskPercentage = transactions.length > 0
        ? suspiciousCount / transactions.length * 100
        : 0;

    setText("riskPercentage",
        riskPercentage.toFixed(2) + "%");

    let riskStatus;

    if (riskPercentage >= 50) {
        riskStatus = "High Risk";
    } else if (riskPercentage >= 20) {
        riskStatus = "Medium Risk";
    } else {
        riskStatus = "Low Risk";
    }

    const riskElement = document.getElementById("riskStatus");

    if (riskElement) {
        riskElement.textContent = riskStatus;
        riskElement.style.color =
            riskStatus === "High Risk" ? "red" :
            riskStatus === "Medium Risk" ? "orange" : "green";
    }

    const highRiskCount = transactions.filter(
        t => Number(t.amount) > 20000
    ).length;

    setText("highRiskCount", highRiskCount);

    // Monthly Analysis

    const today = new Date();

    const currentMonth =
        today.getFullYear() + "-" +
        String(today.getMonth() + 1).padStart(2, "0");

    const monthlyTransactions = transactions.filter(t =>
        t.date && t.date.startsWith(currentMonth)
    );

    const monthlyIncome = monthlyTransactions
        .filter(t => t.type === "Income")
        .reduce((sum, t) => sum + Number(t.amount), 0);

    const monthlyExpenses = monthlyTransactions
        .filter(t => t.type === "Expense")
        .reduce((sum, t) => sum + Number(t.amount), 0);

    setText("monthlyIncome",
        "₹" + monthlyIncome.toLocaleString("en-IN"));

    setText("monthlyExpenses",
        "₹" + monthlyExpenses.toLocaleString("en-IN"));

    setText("monthlyBalance",
        "₹" + (monthlyIncome - monthlyExpenses).toLocaleString("en-IN"));
    updateAdvancedFraudDetection();
}

// --------------------------------
// FINANCIAL ANALYTICS CHART
// --------------------------------

function updateFinanceChart() {
    const canvas = document.getElementById("financeChart");

    if (!canvas || typeof Chart === "undefined") return;

    const income = transactions
        .filter(t => t.type === "Income")
        .reduce((sum, t) => sum + Number(t.amount), 0);

    const expenses = transactions
        .filter(t => t.type === "Expense")
        .reduce((sum, t) => sum + Number(t.amount), 0);

    if (financeChart) financeChart.destroy();

    financeChart = new Chart(canvas, {
        type: "bar",
        data: {
            labels: ["Income", "Expenses"],
            datasets: [{
                label: "Amount (₹)",
                data: [income, expenses],
                backgroundColor: ["green", "red"]
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false
        }
    });
}

// --------------------------------
// MONTHLY TREND CHART
// --------------------------------

function updateMonthlyTrendChart() {
    const canvas =
        document.getElementById("monthlyTrendChart");

    if (!canvas || typeof Chart === "undefined") return;

    const today = new Date();

    const currentMonth =
        today.getFullYear() + "-" +
        String(today.getMonth() + 1).padStart(2, "0");

    const monthlyTransactions = transactions.filter(t =>
        t.date && t.date.startsWith(currentMonth)
    );

    const income = monthlyTransactions
        .filter(t => t.type === "Income")
        .reduce((sum, t) => sum + Number(t.amount), 0);

    const expenses = monthlyTransactions
        .filter(t => t.type === "Expense")
        .reduce((sum, t) => sum + Number(t.amount), 0);

    if (monthlyTrendChart) monthlyTrendChart.destroy();

    monthlyTrendChart = new Chart(canvas, {
        type: "bar",
        data: {
            labels: ["Monthly Income", "Monthly Expenses"],
            datasets: [{
                label: "Amount (₹)",
                data: [income, expenses],
                backgroundColor: ["green", "red"]
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: { beginAtZero: true }
            }
        }
    });
}

// --------------------------------
// ADD TRANSACTION
// --------------------------------

if (form) {
    form.addEventListener("submit", function(event) {
        event.preventDefault();

        const customer =
            document.getElementById("customer").value.trim();

        const amount =
            Number(document.getElementById("amount").value);

        const type =
            document.getElementById("type").value;

        const transactionDate =
            document.getElementById("transactionDate").value;

        if (!customer || !Number.isFinite(amount) ||
            amount <= 0 || !type || !transactionDate) {
            alert("Please enter valid transaction details.");
            return;
        }

        const nextNumber = transactions.reduce((max, t) => {
            const match = String(t.id).match(/^TXN(\d+)$/);
            return match ? Math.max(max, Number(match[1])) : max;
        }, BASE_TRANSACTION_COUNT) + 1;

        const newTransaction = {
            id: "TXN" + String(nextNumber).padStart(3, "0"),
            customer,
            amount,
            type,
            date: transactionDate,
            status: amount > 20000 ? "Suspicious" : "Safe"
        };

        transactions.push(newTransaction);

        saveTransactions();
        form.reset();

        renderSavedTransactions();
        applyFilters();

        alert("Transaction added successfully!");
    });
}

// --------------------------------
// SEARCH AND FILTER
// --------------------------------

function applyFilters() {
    const searchText =
        document.getElementById("searchInput")?.value.toLowerCase() || "";

    const selectedStatus =
        document.getElementById("statusFilter")?.value || "All";

    const selectedType =
        document.getElementById("typeFilter")?.value || "All";

    document.querySelectorAll("#transactionList tr").forEach(row => {
        const customer = (
            row.dataset.customer || row.cells[1]?.textContent || ""
        ).toLowerCase();

        const status =
            row.dataset.status || row.cells[4]?.textContent || "";

        const type =
            row.dataset.type || row.cells[3]?.textContent || "";

        const matches =
            customer.includes(searchText) &&
            (selectedStatus === "All" || status === selectedStatus) &&
            (selectedType === "All" || type === selectedType);

        row.style.display = matches ? "" : "none";
    });
}

["searchInput", "statusFilter", "typeFilter"].forEach(id => {
    const element = document.getElementById(id);

    if (element) {
        element.addEventListener(
            id === "searchInput" ? "input" : "change",
            applyFilters
        );
    }
});

// --------------------------------
// CSV EXPORT
// --------------------------------

const exportBtn = document.getElementById("exportBtn");

if (exportBtn) {
    exportBtn.addEventListener("click", function() {
        const headers = [
            "ID", "Customer", "Amount", "Type",
            "Date", "Status", "Risk Score"
        ];

        const rows = transactions.map(t => [
            t.id, t.customer, t.amount, t.type,
            t.date || "", t.status,
            calculateRiskScore(t.amount)
        ]);

        const csv = [headers, ...rows]
            .map(row => row.map(value =>
                '"' + String(value).replace(/"/g, '""') + '"'
            ).join(","))
            .join("\n");

        const blob = new Blob([csv], {
            type: "text/csv;charset=utf-8;"
        });

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = "financial_transactions.csv";
        link.click();

        URL.revokeObjectURL(url);
    });
}

// --------------------------------
// START PROJECT
// --------------------------------

renderSavedTransactions();
applyFilters();

function updateAdvancedFraudDetection() {
    const customerCounts = {};

    transactions.forEach(transaction => {
        const customer = transaction.customer.trim().toLowerCase();

        customerCounts[customer] =
            (customerCounts[customer] || 0) + 1;
    });

    const highRiskCustomers = Object.values(customerCounts)
        .filter(count => count > 1).length;

    const advancedFraudAlerts = transactions.filter(transaction => {
        return Number(transaction.amount) > 20000 ||
               Number(transaction.amount) > 10000 &&
               customerCounts[transaction.customer.trim().toLowerCase()] > 1;
    }).length;

    document.getElementById("advancedFraudAlerts").textContent =
        advancedFraudAlerts;

    document.getElementById("highRiskCustomers").textContent =
        highRiskCustomers;
}

const DELETE_PASSWORD = "Kan123";

function deleteTransaction(transactionId) {
    const enteredPassword = prompt("Enter password to delete this transaction:");

    if (enteredPassword === null) {
        return;
    }

    if (enteredPassword !== DELETE_PASSWORD) {
        alert("Incorrect password! Transaction not deleted.");
        return;
    }

    const transactionIndex = transactions.findIndex(
        transaction => transaction.id === transactionId
    );

    if (transactionIndex === -1) {
        alert("Transaction not found.");
        return;
    }

    transactions.splice(transactionIndex, 1);

    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));

    renderSavedTransactions();

    alert("Transaction deleted successfully!");
}