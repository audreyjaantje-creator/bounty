/* HearthLedger sample household — November 2026.
   Every figure here is editable in the site; this file only seeds the first visit. */
var HEARTH_TODAY = "2026-11-29";
var HEARTH_MONTH_LABEL = "November 2026";

var HEARTH_SEED = {
  household: "The Maple Street Household — 2 adults, 2 children",
  income: [
    { name: "Salary — Alex (full-time)", amount: 2900 },
    { name: "Salary — Jordan (part-time)", amount: 1650 },
    { name: "Weekend market stall", amount: 300 }
  ],
  categories: [
    { id: "housing", name: "Housing", group: "Needs", budget: 1450 },
    { id: "groceries", name: "Groceries", group: "Needs", budget: 650 },
    { id: "utilities", name: "Utilities", group: "Needs", budget: 330 },
    { id: "transport", name: "Transport", group: "Needs", budget: 320 },
    { id: "insurance", name: "Insurance", group: "Needs", budget: 260 },
    { id: "health", name: "Health", group: "Needs", budget: 150 },
    { id: "kids", name: "Kids & School", group: "Needs", budget: 180 },
    { id: "dining", name: "Dining Out", group: "Wants", budget: 200 },
    { id: "entertainment", name: "Entertainment", group: "Wants", budget: 120 },
    { id: "subscriptions", name: "Subscriptions", group: "Wants", budget: 65 },
    { id: "personal", name: "Personal Care", group: "Wants", budget: 90 },
    { id: "home", name: "Home & Repairs", group: "Wants", budget: 150 },
    { id: "savings", name: "Savings Transfer", group: "Savings", budget: 700 }
  ],
  transactions: [
    { id: 1, date: "2026-11-01", desc: "Rent — Maple Street apartment", cat: "housing", amount: 1450, account: "Checking" },
    { id: 2, date: "2026-11-01", desc: "Transfer to savings account", cat: "savings", amount: 700, account: "Checking" },
    { id: 3, date: "2026-11-02", desc: "Weekly groceries — Market Basket", cat: "groceries", amount: 148.20, account: "Credit Card" },
    { id: 4, date: "2026-11-03", desc: "Bus passes (family, monthly)", cat: "transport", amount: 96, account: "Checking" },
    { id: 5, date: "2026-11-04", desc: "School lunch accounts top-up", cat: "kids", amount: 60, account: "Credit Card" },
    { id: 6, date: "2026-11-05", desc: "Pharmacy — prescriptions", cat: "health", amount: 38.50, account: "Credit Card" },
    { id: 7, date: "2026-11-06", desc: "Fuel — hatchback", cat: "transport", amount: 52.40, account: "Credit Card" },
    { id: 8, date: "2026-11-07", desc: "Pizza night with the kids", cat: "dining", amount: 46.80, account: "Credit Card" },
    { id: 9, date: "2026-11-08", desc: "Groceries — Aldi run", cat: "groceries", amount: 121.65, account: "Checking" },
    { id: 10, date: "2026-11-09", desc: "Internet bill", cat: "utilities", amount: 69, account: "Checking" },
    { id: 11, date: "2026-11-10", desc: "Haircuts (3)", cat: "personal", amount: 57, account: "Cash" },
    { id: 12, date: "2026-11-11", desc: "Kids' winter boots", cat: "kids", amount: 74.99, account: "Credit Card" },
    { id: 13, date: "2026-11-12", desc: "Electric bill", cat: "utilities", amount: 118.30, account: "Checking" },
    { id: 14, date: "2026-11-13", desc: "Groceries — farmers market", cat: "groceries", amount: 88.40, account: "Cash" },
    { id: 15, date: "2026-11-14", desc: "Movie tickets (family of 4)", cat: "entertainment", amount: 44, account: "Credit Card" },
    { id: 16, date: "2026-11-15", desc: "Car insurance premium", cat: "insurance", amount: 142, account: "Checking" },
    { id: 17, date: "2026-11-15", desc: "Home insurance premium", cat: "insurance", amount: 118, account: "Checking" },
    { id: 18, date: "2026-11-16", desc: "Dinner out — anniversary", cat: "dining", amount: 96.50, account: "Credit Card" },
    { id: 19, date: "2026-11-17", desc: "Fuel — hatchback", cat: "transport", amount: 48.90, account: "Credit Card" },
    { id: 20, date: "2026-11-18", desc: "Water bill", cat: "utilities", amount: 54.20, account: "Checking" },
    { id: 21, date: "2026-11-19", desc: "Weekly groceries — Market Basket", cat: "groceries", amount: 139.75, account: "Credit Card" },
    { id: 22, date: "2026-11-20", desc: "Dentist — check-up", cat: "health", amount: 57.50, account: "Checking" },
    { id: 23, date: "2026-11-21", desc: "Mobile phone bill (family plan)", cat: "utilities", amount: 85, account: "Checking" },
    { id: 24, date: "2026-11-22", desc: "Streaming + music subscriptions", cat: "subscriptions", amount: 39, account: "Credit Card" },
    { id: 25, date: "2026-11-22", desc: "Cloud storage + news subscription", cat: "subscriptions", amount: 26, account: "Credit Card" },
    { id: 26, date: "2026-11-23", desc: "Tap washers + cleaning supplies", cat: "home", amount: 34.60, account: "Cash" },
    { id: 27, date: "2026-11-24", desc: "Gym membership (2 adults)", cat: "entertainment", amount: 39, account: "Checking" },
    { id: 28, date: "2026-11-25", desc: "Groceries — Thanksgiving shop", cat: "groceries", amount: 114.10, account: "Credit Card" },
    { id: 29, date: "2026-11-26", desc: "Car service — oil + filters", cat: "transport", amount: 89.70, account: "Checking" },
    { id: 30, date: "2026-11-27", desc: "Takeaway lunch", cat: "dining", amount: 28.40, account: "Cash" },
    { id: 31, date: "2026-11-27", desc: "Book for school project", cat: "kids", amount: 18.25, account: "Cash" },
    { id: 32, date: "2026-11-28", desc: "Dinner with grandparents", cat: "dining", amount: 59.30, account: "Credit Card" },
    { id: 33, date: "2026-11-28", desc: "Plumber call-out — kitchen tap", cat: "home", amount: 95, account: "Checking" },
    { id: 34, date: "2026-11-29", desc: "Groceries — top-up shop", cat: "groceries", amount: 42.60, account: "Cash" }
  ],
  bills: [
    { id: 1, name: "Rent", amount: 1450, dueDay: 1, account: "Checking", paid: true, autopay: true },
    { id: 2, name: "Internet", amount: 69, dueDay: 9, account: "Checking", paid: true, autopay: true },
    { id: 3, name: "Electric", amount: 118.30, dueDay: 12, account: "Checking", paid: true, autopay: false },
    { id: 4, name: "Car insurance", amount: 142, dueDay: 15, account: "Checking", paid: true, autopay: true },
    { id: 5, name: "Water", amount: 54.20, dueDay: 18, account: "Checking", paid: true, autopay: false },
    { id: 6, name: "Mobile phones (family plan)", amount: 85, dueDay: 21, account: "Checking", paid: true, autopay: true },
    { id: 7, name: "Gym membership", amount: 39, dueDay: 24, account: "Checking", paid: true, autopay: true },
    { id: 8, name: "Streaming bundle", amount: 26, dueDay: 26, account: "Credit Card", paid: false, autopay: true },
    { id: 9, name: "Credit card minimum payment", amount: 95, dueDay: 28, account: "Checking", paid: false, autopay: false }
  ],
  goals: [
    { id: 1, name: "Emergency Fund", saved: 6200, target: 10000, note: "Aim: 3 months of essential spending" },
    { id: 2, name: "Family Vacation — Summer 2027", saved: 1450, target: 3000, note: "Cabin week + travel for four" },
    { id: 3, name: "New Laptop", saved: 380, target: 1200, note: "Replace the 2019 laptop" },
    { id: 4, name: "Car Repair Fund", saved: 900, target: 1500, note: "Tyres and brakes due in spring" }
  ],
  history: [
    { month: "Jun 2026", income: 4700, spent: 3980 },
    { month: "Jul 2026", income: 4750, spent: 4120 },
    { month: "Aug 2026", income: 4800, spent: 4050 },
    { month: "Sep 2026", income: 4800, spent: 4210 },
    { month: "Oct 2026", income: 4850, spent: 4090 }
  ]
};
