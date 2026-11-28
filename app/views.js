/* HearthLedger views — one renderer per page. All figures come from live state. */
function hearthFmt(n) {
  return "$" + Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function hearthFmt0(n) {
  return "$" + Math.round(Number(n)).toLocaleString("en-US");
}
function hearthCatName(state, id) {
  var c = state.categories.filter(function (x) { return x.id === id; })[0];
  return c ? c.name : id;
}
function hearthActual(state, catId) {
  return state.transactions.filter(function (t) { return t.cat === catId; })
    .reduce(function (a, t) { return a + Number(t.amount); }, 0);
}
function hearthIncomeTotal(state) {
  return state.income.reduce(function (a, i) { return a + Number(i.amount); }, 0);
}
function hearthSpentTotal(state) {
  return state.transactions.reduce(function (a, t) { return a + Number(t.amount); }, 0);
}
function hearthGroupTotals(state) {
  var groups = { Needs: { budget: 0, actual: 0 }, Wants: { budget: 0, actual: 0 }, Savings: { budget: 0, actual: 0 } };
  state.categories.forEach(function (c) {
    groups[c.group].budget += Number(c.budget);
    groups[c.group].actual += hearthActual(state, c.id);
  });
  return groups;
}
function hearthDateLabel(iso) {
  var parts = iso.split("-");
  var months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return months[Number(parts[1]) - 1] + " " + Number(parts[2]);
}

function hearthViewDashboard(state) {
  var income = hearthIncomeTotal(state);
  var spent = hearthSpentTotal(state);
  var planned = state.categories.reduce(function (a, c) { return a + Number(c.budget); }, 0);
  var left = income - spent;
  var savingsActual = hearthActual(state, "savings");
  var rate = income > 0 ? Math.round((savingsActual / income) * 100) : 0;
  var groups = hearthGroupTotals(state);
  var rows = state.categories.map(function (c) {
    return { name: c.name, budget: Number(c.budget), actual: hearthActual(state, c.id) };
  }).sort(function (a, b) { return b.actual - a.actual; }).slice(0, 8);
  var donut = hearthDonut([
    { label: "Needs", value: groups.Needs.actual, color: "#0f4c4c" },
    { label: "Wants", value: groups.Wants.actual, color: "#f4a259" },
    { label: "Savings", value: groups.Savings.actual, color: "#7fb3a8" }
  ]);
  var todayDay = Number(HEARTH_TODAY.split("-")[2]);
  var due = state.bills.filter(function (b) { return !b.paid; })
    .sort(function (a, b) { return a.dueDay - b.dueDay; });
  var dueHtml = due.length ? due.map(function (b) {
    var overdue = b.dueDay < todayDay;
    return "<li><span>" + hearthEsc(b.name) + ' <span class="muted">· due Nov ' + b.dueDay + "</span>" +
      (overdue ? ' <span class="tag bad">overdue</span>' : ' <span class="tag warn">due soon</span>') +
      "</span><strong>" + hearthFmt(b.amount) + "</strong></li>";
  }).join("") : '<li><span>All November bills are paid. Well done.</span><strong>$0</strong></li>';
  var goalsHtml = state.goals.map(function (g) {
    var pct = Math.min(100, Math.round((g.saved / g.target) * 100));
    return '<div style="margin:11px 0"><div class="goal-head"><strong>' + hearthEsc(g.name) + '</strong>' +
      '<span class="goal-amt"><strong>' + hearthFmt0(g.saved) + "</strong> of " + hearthFmt0(g.target) + " · " + pct + "%</span></div>" +
      '<div class="progress"><div style="width:' + pct + '%"></div></div></div>';
  }).join("");
  var alerts = state.categories.map(function (c) {
    return { name: c.name, budget: Number(c.budget), actual: hearthActual(state, c.id) };
  }).filter(function (r) { return r.budget > 0 && r.actual / r.budget >= 0.9; });
  var alertsHtml = alerts.length ? alerts.map(function (r) {
    var over = r.actual > r.budget;
    return '<div class="alert' + (over ? " bad" : "") + '"><strong>' + hearthEsc(r.name) + "</strong> — " +
      (over ? hearthFmt(r.actual - r.budget) + " over budget" : "at " + Math.round((r.actual / r.budget) * 100) + "% of budget") +
      " (" + hearthFmt(r.actual) + " of " + hearthFmt0(r.budget) + "). " +
      (over ? "Consider moving money from a category with room left." : "Watch this one for the rest of the month.") + "</div>";
  }).join("") : '<p class="muted">Every category is comfortably inside its budget.</p>';

  return '<div class="page-head"><h1>November at a glance</h1><p>' + hearthEsc(state.household) +
    ". Income, spending, bills and goals for " + HEARTH_MONTH_LABEL + " — edit anything and every total updates.</p></div>" +
    '<div class="grid kpis">' +
    '<div class="card"><div class="kpi-label">Income</div><div class="kpi-value">' + hearthFmt0(income) + '</div><div class="kpi-note">' + state.income.length + ' sources · <a href="#/budget">see budget</a></div></div>' +
    '<div class="card"><div class="kpi-label">Spent so far</div><div class="kpi-value">' + hearthFmt0(spent) + '</div><div class="kpi-note">' + state.transactions.length + ' transactions · <a href="#/expenses">see expenses</a></div></div>' +
    '<div class="card"><div class="kpi-label">Left of income</div><div class="kpi-value ' + (left >= 0 ? "good" : "bad") + '">' + hearthFmt0(left) + '</div><div class="kpi-note">Planned spending ' + hearthFmt0(planned) + "</div></div>" +
    '<div class="card"><div class="kpi-label">Savings rate</div><div class="kpi-value">' + rate + '%</div><div class="kpi-note">' + hearthFmt0(savingsActual) + ' saved · <a href="#/goals">see goals</a></div></div>' +
    "</div>" +
    '<div class="grid two mt"><div class="card"><h2>Budget vs actual — top categories</h2><p class="sub">Teal is on track, amber is past 90%, red is over budget.</p>' +
    hearthBudgetBars(rows) + '<p class="small muted">Full plan on the <a href="#/budget">Budget page</a>.</p></div>' +
    '<div class="card"><h2>Where the money went</h2><p class="sub">Spending by group, November so far.</p>' + donut + "</div></div>" +
    '<div class="grid two-even mt"><div class="card"><h2>Bills still to pay</h2><p class="sub">Unpaid November bills, earliest due first.</p><ul class="list-plain">' + dueHtml +
    '</ul><p class="small muted">Tick bills off on the <a href="#/bills">Bills page</a>.</p></div>' +
    '<div class="card"><h2>Savings goals</h2><p class="sub">Progress toward each target.</p>' + goalsHtml +
    '<p class="small muted">Add money on the <a href="#/goals">Goals page</a>.</p></div></div>' +
    '<div class="card mt"><h2>Heads-up</h2>' + alertsHtml + "</div>";
}

function hearthViewBudget(state) {
  var income = hearthIncomeTotal(state);
  var groups = hearthGroupTotals(state);
  var planned = groups.Needs.budget + groups.Wants.budget + groups.Savings.budget;
  function pctOf(v) { return income > 0 ? Math.round((v / income) * 100) : 0; }
  var incomeRows = state.income.map(function (i) {
    return "<tr><td>" + hearthEsc(i.name) + '</td><td class="num">' + hearthFmt(i.amount) + "</td></tr>";
  }).join("");
  var catRows = state.categories.map(function (c) {
    var actual = hearthActual(state, c.id);
    var diff = Number(c.budget) - actual;
    return "<tr><td><strong>" + hearthEsc(c.name) + '</strong> <span class="tag">' + hearthEsc(c.group) + "</span></td>" +
      '<td class="num"><input type="number" min="0" step="5" value="' + Number(c.budget) + '" data-budget-for="' + c.id +
      '" aria-label="Budget for ' + hearthEsc(c.name) + '" style="width:110px;text-align:right"></td>' +
      '<td class="num">' + hearthFmt(actual) + '</td><td class="num ' + (diff < 0 ? "over" : "under") + '">' +
      (diff < 0 ? "−" + hearthFmt(-diff) : hearthFmt(diff)) + "</td></tr>";
  }).join("");
  return '<div class="page-head"><h1>Monthly budget plan</h1><p>Set a limit for each category. Actuals come from your ' +
    '<a href="#/expenses">expense log</a>; change any budget and the plan, the 50/30/20 check and the dashboard update together.</p></div>' +
    '<div class="grid three"><div class="card"><div class="kpi-label">Needs — aim 50%</div><div class="kpi-value">' + pctOf(groups.Needs.budget) + '%</div><div class="kpi-note">' + hearthFmt0(groups.Needs.budget) + " planned of " + hearthFmt0(income) + " income</div></div>" +
    '<div class="card"><div class="kpi-label">Wants — aim 30%</div><div class="kpi-value">' + pctOf(groups.Wants.budget) + '%</div><div class="kpi-note">' + hearthFmt0(groups.Wants.budget) + " planned</div></div>" +
    '<div class="card"><div class="kpi-label">Savings — aim 20%</div><div class="kpi-value">' + pctOf(groups.Savings.budget) + '%</div><div class="kpi-note">' + hearthFmt0(groups.Savings.budget) + " planned · " + hearthFmt0(income - planned) + " unassigned buffer</div></div></div>" +
    '<div class="grid two mt"><div class="card"><h2>Category budgets — November 2026</h2><p class="sub">Type a new budget in any box; it saves as you go.</p>' +
    '<div class="chart-wrap"><table><thead><tr><th>Category</th><th class="num">Budget ($)</th><th class="num">Actual</th><th class="num">Left</th></tr></thead><tbody>' + catRows +
    "</tbody></table></div></div>" +
    '<div class="card"><h2>Income this month</h2><p class="sub">Every dollar of the plan starts here.</p>' +
    "<table><thead><tr><th>Source</th><th class=\"num\">Amount</th></tr></thead><tbody>" + incomeRows +
    '<tr><td><strong>Total income</strong></td><td class="num"><strong>' + hearthFmt(income) + "</strong></td></tr></tbody></table>" +
    '<div class="result-box">Planned spending <strong>' + hearthFmt0(planned) + "</strong> leaves a <strong>" +
    hearthFmt0(income - planned) + "</strong> buffer for surprises. Try the <a href=\"#/calculators\">50/30/20 calculator</a> to test a different income.</div>" +
    '<p class="mt"><button class="btn secondary" data-action="reset-sample">Reset sample household</button></p>' +
    '<p class="small muted">Reset restores the original November figures on this device.</p></div></div>';
}

function hearthViewExpenses(state, ui) {
  var q = (ui.query || "").toLowerCase();
  var cat = ui.cat || "all";
  var list = state.transactions.filter(function (t) {
    if (cat !== "all" && t.cat !== cat) return false;
    if (q && (t.desc + " " + hearthCatName(state, t.cat) + " " + t.account).toLowerCase().indexOf(q) === -1) return false;
    return true;
  }).slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  var total = list.reduce(function (a, t) { return a + Number(t.amount); }, 0);
  var options = '<option value="all"' + (cat === "all" ? " selected" : "") + ">All categories</option>" +
    state.categories.map(function (c) {
      return '<option value="' + c.id + '"' + (cat === c.id ? " selected" : "") + ">" + hearthEsc(c.name) + "</option>";
    }).join("");
  var formOptions = state.categories.map(function (c) {
    return '<option value="' + c.id + '">' + hearthEsc(c.name) + "</option>";
  }).join("");
  var rows = list.map(function (t) {
    return "<tr><td>" + hearthDateLabel(t.date) + "</td><td><strong>" + hearthEsc(t.desc) + "</strong></td><td>" +
      '<span class="tag">' + hearthEsc(hearthCatName(state, t.cat)) + "</span></td><td>" + hearthEsc(t.account) +
      '</td><td class="num">' + hearthFmt(t.amount) + '</td><td><button class="btn danger small" data-action="delete-tx" data-id="' + t.id +
      '" aria-label="Delete ' + hearthEsc(t.desc) + '">Delete</button></td></tr>';
  }).join("");
  if (!rows) rows = '<tr><td colspan="6" class="muted">No transactions match. Clear the search or pick another category.</td></tr>';
  return '<div class="page-head"><h1>Expense log</h1><p>Every purchase in November, newest first. Search it, filter by category, ' +
    "add what you spent today — the dashboard and budget actuals follow immediately.</p></div>" +
    '<div class="card"><h2>Add an expense</h2><div class="form-grid">' +
    '<div><label for="tx-date">Date</label><input type="date" id="tx-date" value="' + HEARTH_TODAY + '" min="2026-11-01" max="2026-11-30"></div>' +
    '<div><label for="tx-desc">What was it?</label><input type="text" id="tx-desc" placeholder="e.g. Groceries — weekly shop"></div>' +
    '<div><label for="tx-cat">Category</label><select id="tx-cat">' + formOptions + "</select></div>" +
    '<div><label for="tx-amount">Amount ($)</label><input type="number" id="tx-amount" min="0.01" step="0.01" placeholder="0.00"></div>' +
    '<div><label for="tx-account">Paid with</label><select id="tx-account"><option>Checking</option><option>Credit Card</option><option>Cash</option></select></div>' +
    '<div><button class="btn" data-action="add-tx">Add expense</button></div></div>' +
    '<p class="small muted" id="tx-msg">Amounts update category actuals on the Budget and Dashboard pages.</p></div>' +
    '<div class="card mt"><div class="toolbar"><div><label for="tx-search">Search</label><input type="search" id="tx-search" placeholder="Try groceries, fuel, dentist…" value="' + hearthEsc(ui.query || "") + '"></div>' +
    '<div><label for="tx-filter">Category</label><select id="tx-filter">' + options + "</select></div>" +
    '<div style="flex:0 1 auto"><div class="kpi-label">Showing</div><div style="font-weight:800;font-size:1.15rem;color:var(--teal-dark)">' + list.length + " · " + hearthFmt(total) + "</div></div></div>" +
    '<div class="chart-wrap"><table><thead><tr><th>Date</th><th>Description</th><th>Category</th><th>Account</th><th class="num">Amount</th><th></th></tr></thead><tbody>' +
    rows + "</tbody></table></div></div>";
}

function hearthViewBills(state) {
  var todayDay = Number(HEARTH_TODAY.split("-")[2]);
  var sorted = state.bills.slice().sort(function (a, b) { return a.dueDay - b.dueDay; });
  var total = state.bills.reduce(function (a, b) { return a + Number(b.amount); }, 0);
  var paidTotal = state.bills.filter(function (b) { return b.paid; }).reduce(function (a, b) { return a + Number(b.amount); }, 0);
  var rows = sorted.map(function (b) {
    var status = b.paid ? '<span class="tag good">paid</span>' :
      (b.dueDay < todayDay ? '<span class="tag bad">overdue</span>' : '<span class="tag warn">due soon</span>');
    return "<tr><td><strong>" + hearthEsc(b.name) + "</strong>" + (b.autopay ? ' <span class="tag">autopay</span>' : "") + "</td>" +
      "<td>Nov " + b.dueDay + "</td><td>" + hearthEsc(b.account) + '</td><td class="num">' + hearthFmt(b.amount) + "</td><td>" + status + "</td>" +
      '<td><label class="check"><input type="checkbox" data-bill-paid="' + b.id + '"' + (b.paid ? " checked" : "") + "> Paid</label></td></tr>";
  }).join("");
  return '<div class="page-head"><h1>Bills &amp; subscriptions</h1><p>Recurring November bills in due-date order. Tick <strong>Paid</strong> as each one clears; ' +
    "anything unpaid past its due day is flagged overdue.</p></div>" +
    '<div class="grid three"><div class="card"><div class="kpi-label">Bills this month</div><div class="kpi-value">' + hearthFmt0(total) + '</div><div class="kpi-note">' + state.bills.length + " recurring bills</div></div>" +
    '<div class="card"><div class="kpi-label">Already paid</div><div class="kpi-value good">' + hearthFmt0(paidTotal) + '</div><div class="kpi-note">' + state.bills.filter(function (b) { return b.paid; }).length + " of " + state.bills.length + " bills</div></div>" +
    '<div class="card"><div class="kpi-label">Still to pay</div><div class="kpi-value">' + hearthFmt0(total - paidTotal) + '</div><div class="kpi-note">Due before month-end</div></div></div>' +
    '<div class="card mt"><h2>November bills</h2><p class="sub">Today is Nov ' + todayDay + " in this sample month.</p>" +
    '<div class="chart-wrap"><table><thead><tr><th>Bill</th><th>Due</th><th>Account</th><th class="num">Amount</th><th>Status</th><th>Mark</th></tr></thead><tbody>' +
    rows + "</tbody></table></div>" +
    '<div class="result-box">Bills are <strong>' + Math.round((total / hearthIncomeTotal(state)) * 100) +
    "%</strong> of monthly income. Autopay covers " + state.bills.filter(function (b) { return b.autopay; }).length +
    " of " + state.bills.length + " bills — the rest need a manual payment each month.</div></div>";
}

function hearthViewGoals(state) {
  var needsActual = hearthGroupTotals(state).Needs.actual;
  var fund = state.goals.filter(function (g) { return g.name === "Emergency Fund"; })[0];
  var months = needsActual > 0 ? (fund.saved / needsActual) : 0;
  var cards = state.goals.map(function (g) {
    var pct = Math.min(100, Math.round((g.saved / g.target) * 100));
    var left = Math.max(0, g.target - g.saved);
    return '<div class="card"><div class="goal-head"><h3 style="margin:0">' + hearthEsc(g.name) + '</h3><span class="tag' + (pct >= 100 ? " good" : "") + '">' + pct + '%</span></div>' +
      '<p class="sub" style="margin-top:4px">' + hearthEsc(g.note) + "</p>" +
      '<div class="goal-amt"><strong>' + hearthFmt0(g.saved) + "</strong> saved of " + hearthFmt0(g.target) + " · " + hearthFmt0(left) + " to go</div>" +
      '<div class="progress"><div style="width:' + pct + '%"></div></div>' +
      '<div class="inline-form"><input type="number" min="1" step="1" placeholder="Add $ — e.g. 50" data-goal-amt="' + g.id + '" aria-label="Contribution to ' + hearthEsc(g.name) + '">' +
      '<button class="btn small" data-action="add-goal" data-id="' + g.id + '">Add</button></div></div>';
  }).join("");
  return '<div class="page-head"><h1>Savings goals</h1><p>Four goals the household is building toward. Add a contribution to any goal and its bar, ' +
    "the dashboard and the emergency-fund cover below update at once.</p></div>" +
    '<div class="grid two-even">' + cards + "</div>" +
    '<div class="card mt"><h2>Emergency-fund cover</h2><p class="sub">How long the emergency fund would carry essential spending.</p>' +
    '<div class="result-box">Essential (Needs) spending this month: <strong>' + hearthFmt(needsActual) + "</strong>. " +
    "Emergency fund: <strong>" + hearthFmt0(fund.saved) + "</strong> — that covers <strong>" + months.toFixed(1) +
    " months</strong> of essentials. A common target is 3–6 months; size yours precisely on the " +
    '<a href="#/calculators">Calculators page</a>.</div></div>';
}

function hearthViewCalculators(state, calc) {
  var income = hearthIncomeTotal(state);
  var c = calc || {};
  var inc = c.income != null ? c.income : income;
  var needs = inc * 0.5, wants = inc * 0.3, save = inc * 0.2;
  var ess = c.essential != null ? c.essential : Math.round(hearthGroupTotals(state).Needs.actual);
  var months = c.months != null ? c.months : 3;
  var target = ess * months;
  var fund = state.goals.filter(function (g) { return g.name === "Emergency Fund"; })[0];
  var gap = target - fund.saved;
  var bal = c.balance != null ? c.balance : 3200;
  var apr = c.apr != null ? c.apr : 19.99;
  var pay = c.payment != null ? c.payment : 150;
  var debtHtml = hearthDebtResult(bal, apr, pay);
  return '<div class="page-head"><h1>Money calculators</h1><p>Three quick planners. Type in any box — results recalculate as you type, ' +
    "using this household's live figures as the starting point.</p></div>" +
    '<div class="grid three">' +
    '<div class="card"><h2>50/30/20 split</h2><p class="sub">Needs 50% · Wants 30% · Savings 20% of take-home pay.</p>' +
    '<label for="calc-income">Monthly take-home pay ($)</label><input type="number" id="calc-income" min="0" step="10" value="' + inc + '">' +
    '<div class="result-box">Needs <strong>' + hearthFmt(needs) + "</strong><br>Wants <strong>" + hearthFmt(wants) +
    "</strong><br>Savings &amp; debt <strong>" + hearthFmt(save) + "</strong></div>" +
    '<p class="small muted">Compare with your plan on the <a href="#/budget">Budget page</a>.</p></div>' +
    '<div class="card"><h2>Emergency fund target</h2><p class="sub">Essential monthly spending × months of cover.</p>' +
    '<label for="calc-essential">Essential spending / month ($)</label><input type="number" id="calc-essential" min="0" step="10" value="' + ess + '">' +
    '<label for="calc-months">Months of cover</label><select id="calc-months">' +
    [3, 6, 9].map(function (m) { return '<option value="' + m + '"' + (months === m ? " selected" : "") + ">" + m + " months</option>"; }).join("") + "</select>" +
    '<div class="result-box">Target <strong>' + hearthFmt(target) + "</strong><br>Saved so far <strong>" + hearthFmt0(fund.saved) +
    "</strong><br>" + (gap > 0 ? "Still to save <strong>" + hearthFmt(gap) + "</strong>" : "<strong>Target reached</strong> — consider the next goal.") + "</div></div>" +
    '<div class="card"><h2>Debt payoff</h2><p class="sub">How long a balance takes to clear at a fixed payment.</p>' +
    '<label for="calc-balance">Balance ($)</label><input type="number" id="calc-balance" min="0" step="10" value="' + bal + '">' +
    '<label for="calc-apr">APR (%)</label><input type="number" id="calc-apr" min="0" step="0.01" value="' + apr + '">' +
    '<label for="calc-payment">Monthly payment ($)</label><input type="number" id="calc-payment" min="0" step="5" value="' + pay + '">' +
    '<div class="result-box" id="debt-result">' + debtHtml + "</div></div></div>";
}

function hearthDebtResult(balance, apr, payment) {
  balance = Number(balance); apr = Number(apr); payment = Number(payment);
  if (!(balance > 0)) return "Enter a balance above $0 to see the payoff time.";
  var monthlyRate = apr / 100 / 12;
  if (payment <= balance * monthlyRate) {
    return "That payment does not cover the monthly interest (" + hearthFmt(balance * monthlyRate) +
      "). Increase the payment to start reducing the balance.";
  }
  var bal = balance, months = 0, interest = 0;
  while (bal > 0 && months < 600) {
    var i = bal * monthlyRate;
    interest += i;
    bal = bal + i - payment;
    months++;
  }
  var years = Math.floor(months / 12), rem = months % 12;
  var span = years ? years + " yr " + rem + " mo" : months + " months";
  return "Debt-free in <strong>" + span + "</strong> (" + months + " payments).<br>Total interest <strong>" +
    hearthFmt(interest) + "</strong> · total paid <strong>" + hearthFmt(balance + interest) + "</strong>.";
}

function hearthViewReports(state) {
  var novSpent = hearthSpentTotal(state);
  var novIncome = hearthIncomeTotal(state);
  var rows = state.history.concat([{ month: "Nov 2026", income: novIncome, spent: Math.round(novSpent) }]);
  var chartRows = rows.map(function (r) { return { month: r.month.replace(" 2026", ""), income: r.income, spent: r.spent }; });
  var histRows = rows.map(function (r) {
    var saved = r.income - r.spent;
    var rate = Math.round((saved / r.income) * 100);
    return "<tr><td>" + hearthEsc(r.month) + '</td><td class="num">' + hearthFmt0(r.income) + '</td><td class="num">' + hearthFmt0(r.spent) +
      '</td><td class="num">' + hearthFmt0(saved) + '</td><td class="num">' + rate + "%</td></tr>";
  }).join("");
  var catRows = state.categories.map(function (c) {
    var actual = hearthActual(state, c.id);
    var diff = Number(c.budget) - actual;
    return "<tr><td><strong>" + hearthEsc(c.name) + '</strong> <span class="tag">' + hearthEsc(c.group) + '</span></td><td class="num">' +
      hearthFmt0(c.budget) + '</td><td class="num">' + hearthFmt(actual) + '</td><td class="num ' + (diff < 0 ? "over" : "under") + '">' +
      (diff < 0 ? "−" + hearthFmt(-diff) : hearthFmt(diff)) + "</td></tr>";
  }).join("");
  var avgSaved = rows.reduce(function (a, r) { return a + (r.income - r.spent); }, 0) / rows.length;
  return '<div class="page-head"><h1>Reports</h1><p>Six months of income against spending, the November category table, and a CSV of every transaction to keep or share.</p></div>' +
    '<div class="card"><h2>Income vs spending — last 6 months</h2><p class="sub">November updates live from the expense log.</p><div class="chart-wrap">' +
    hearthMonthBars(chartRows) + "</div>" +
    '<div class="result-box">Average monthly surplus over the period: <strong>' + hearthFmt(avgSaved) +
    "</strong>. November so far: income <strong>" + hearthFmt0(novIncome) + "</strong>, spending <strong>" + hearthFmt(novSpent) + "</strong>.</div></div>" +
    '<div class="grid two mt"><div class="card"><h2>Month by month</h2><div class="chart-wrap"><table><thead><tr><th>Month</th><th class="num">Income</th><th class="num">Spent</th><th class="num">Surplus</th><th class="num">Saved %</th></tr></thead><tbody>' +
    histRows + "</tbody></table></div></div>" +
    '<div class="card"><h2>November by category</h2><div class="chart-wrap"><table><thead><tr><th>Category</th><th class="num">Budget</th><th class="num">Actual</th><th class="num">Left</th></tr></thead><tbody>' +
    catRows + "</tbody></table></div></div></div>" +
    '<div class="card mt"><h2>Export</h2><p class="sub">Download the full November transaction list as a CSV file (date, description, category, account, amount).</p>' +
    '<button class="btn" data-action="export-csv">Download November CSV</button> <span class="small muted">' + state.transactions.length + " transactions · generated on this device, nothing is uploaded.</span></div>";
}
