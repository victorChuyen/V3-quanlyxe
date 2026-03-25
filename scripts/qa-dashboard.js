
import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbPath = path.resolve(__dirname, '../offline-db/data.sqlite');
const db = new Database(dbPath);

// Date Utils for "This Month"
const now = new Date();
const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

const startDate = startOfMonth.toISOString().split('T')[0];
const endDate = endOfMonth.toISOString().split('T')[0];

console.log(`Checking Dashboard Stats for: ${startDate} to ${endDate}`);

// Get Trips
const trips = db.prepare(`
    SELECT * FROM trips 
    WHERE departure_date >= ? AND departure_date <= ?
`).all(startDate, endDate);

// Get Expenses (All, then filter in JS to match hook logic, or query efficiently)
// Hook logic: fetches all expenses then filters by trip_id.
// Note: Some expenses are NOT linked to trips (overhead). 
// But "Profit" on Dashboard 'StatCard' usually implies Trip Profit?
// Let's re-read useDashboard.ts...
// Stats calculation iterates TRIPS and sums (trip.revenue - sum(trip_expenses)).
// So it IGNORES overhead expenses not linked to trips for the "Profit" card?
// Yes, looking at line 82: `const profit = rev - exp;` inside trip loop.
// So we valid ONLY trip-linked expenses.

let official = { count: 0, revenue: 0, expense: 0, profit: 0 };
let pending = { count: 0, revenue: 0, expense: 0, profit: 0 };

const allExpenses = db.prepare('SELECT * FROM expenses').all();

trips.forEach(trip => {
    const status = trip.status;
    const rev = trip.total_revenue || 0;

    // Filter expenses for this trip
    const tripExpenses = allExpenses.filter(e => e.trip_id === trip.id);
    const exp = tripExpenses.reduce((sum, e) => sum + (e.amount || 0), 0);
    const profit = rev - exp;

    if (status === 'closed') {
        official.count++;
        official.revenue += rev;
        official.expense += exp;
        official.profit += profit;
    } else if (status === 'completed' || status === 'confirmed') {
        pending.count++;
        pending.revenue += rev;
        pending.expense += exp;
        pending.profit += profit;
    }
});

console.log('--- DASHBOARD VERIFICATION ---');
console.log(`TOTAL REVENUE (Exposed): ${(official.revenue + pending.revenue).toLocaleString()} VND`);
console.log(`  - Official (Closed): ${official.revenue.toLocaleString()} VND`);
console.log(`  - Pending (Completed/Confirmed): ${pending.revenue.toLocaleString()} VND`);
console.log(`TOTAL PROFIT (Exposed): ${(official.profit + pending.profit).toLocaleString()} VND`);
console.log(`TRIP COUNT: ${official.count + pending.count}`);
console.log(`SYSTEM STATUS: ${official.count} / ${official.count + pending.count} closed`);

// Expense Breakdown Verification (Pie Chart)
// Hook logic: filters expenses by date, then groups by category.
const periodExpenses = allExpenses.filter(e => e.expense_date >= startDate && e.expense_date <= endDate);
const totalPeriodExpense = periodExpenses.reduce((sum, e) => sum + (e.amount || 0), 0);
console.log(`TOTAL EXPENSES (Pie Chart): ${totalPeriodExpense.toLocaleString()} VND`);
