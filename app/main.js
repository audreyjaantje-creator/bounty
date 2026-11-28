/* HearthLedger main — state, routing and every control on the site. */
var HEARTH_KEY = "hearthledger-v1";
var hearthState = hearthLoad();
var hearthUi = { query: "", cat: "all" };
var hearthCalc = {};

function hearthClone(x) { return JSON.parse(JSON.stringify(x)); }

function hearthLoad() {
  try {
    var raw = localStorage.getItem(HEARTH_KEY);
    if (raw) {
      var saved = JSON.parse(raw);
      if (saved && saved.categories && saved.transactions) return saved;
    }
  } catch (e) { /* storage unavailable: fall back to the seed */ }
  return hearthClone(HEARTH_SEED);
}

function hearthSave() {
  try { localStorage.setItem(HEARTH_KEY, JSON.stringify(hearthState)); } catch (e) { /* keep running in memory */ }
}

function hearthRoute() {
  var hash = location.hash.replace(/^#\/?/, "");
  var page = hash.split("?")[0] || "dashboard";
  var view = document.getElementById("view");
  var html;
  if (page === "budget") html = hearthViewBudget(hearthState);
  else if (page === "expenses") html = hearthViewExpenses(hearthState, hearthUi);
  else if (page === "bills") html = hearthViewBills(hearthState);
  else if (page === "goals") html = hearthViewGoals(hearthState);
  else if (page === "calculators") html = hearthViewCalculators(hearthState, hearthCalc);
  else if (page === "reports") html = hearthViewReports(hearthState);
  else { page = "dashboard"; html = hearthViewDashboard(hearthState); }
  view.innerHTML = html;
  document.querySelectorAll("[data-nav]").forEach(function (a) {
    a.classList.toggle("active", a.getAttribute("data-nav") === page);
  });
  var search = document.getElementById("tx-search");
  if (search && hearthUi.query) {
    search.focus();
    search.setSelectionRange(search.value.length, search.value.length);
  }
}

function hearthNextId(list) {
  return list.reduce(function (m, x) { return Math.max(m, x.id); }, 0) + 1;
}

document.addEventListener("click", function (ev) {
  var btn = ev.target.closest("[data-action]");
  if (!btn) return;
  var action = btn.getAttribute("data-action");

  if (action === "add-tx") {
    var date = document.getElementById("tx-date").value || HEARTH_TODAY;
    var desc = document.getElementById("tx-desc").value.trim();
    var cat = document.getElementById("tx-cat").value;
    var amount = parseFloat(document.getElementById("tx-amount").value);
    var account = document.getElementById("tx-account").value;
    var msg = document.getElementById("tx-msg");
    if (!desc) { msg.textContent = "Give the expense a short description first."; return; }
    if (!(amount > 0)) { msg.textContent = "Enter an amount above $0."; return; }
    hearthState.transactions.push({ id: hearthNextId(hearthState.transactions), date: date, desc: desc, cat: cat, amount: Math.round(amount * 100) / 100, account: account });
    hearthSave();
    hearthRoute();
  }

  if (action === "delete-tx") {
    var id = Number(btn.getAttribute("data-id"));
    hearthState.transactions = hearthState.transactions.filter(function (t) { return t.id !== id; });
    hearthSave();
    hearthRoute();
  }

  if (action === "add-goal") {
    var gid = Number(btn.getAttribute("data-id"));
    var input = document.querySelector('[data-goal-amt="' + gid + '"]');
    var add = parseFloat(input.value);
    if (!(add > 0)) { input.focus(); return; }
    hearthState.goals.forEach(function (g) { if (g.id === gid) g.saved = Math.round((g.saved + add) * 100) / 100; });
    hearthSave();
    hearthRoute();
  }

  if (action === "reset-sample") {
    hearthState = hearthClone(HEARTH_SEED);
    hearthUi = { query: "", cat: "all" };
    hearthCalc = {};
    hearthSave();
    hearthRoute();
  }

  if (action === "export-csv") {
    var lines = ["date,description,category,account,amount"];
    hearthState.transactions.slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; }).forEach(function (t) {
      var desc = '"' + String(t.desc).replace(/"/g, '""') + '"';
      lines.push([t.date, desc, hearthCatName(hearthState, t.cat), t.account, Number(t.amount).toFixed(2)].join(","));
    });
    var blob = new Blob([lines.join("\n")], { type: "text/csv" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "hearthledger-november-2026.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  }
});

document.addEventListener("input", function (ev) {
  var el = ev.target;
  if (el.hasAttribute("data-budget-for")) {
    var cid = el.getAttribute("data-budget-for");
    var val = parseFloat(el.value);
    if (isNaN(val) || val < 0) return;
    hearthState.categories.forEach(function (c) { if (c.id === cid) c.budget = val; });
    hearthSave();
    return; /* keep focus in the box; totals refresh on change */
  }
  if (el.id === "tx-search") { hearthUi.query = el.value; hearthRoute(); return; }
  if (el.id === "calc-income") { hearthCalc.income = parseFloat(el.value) || 0; hearthRoute(); refocus("calc-income"); return; }
  if (el.id === "calc-essential") { hearthCalc.essential = parseFloat(el.value) || 0; hearthRoute(); refocus("calc-essential"); return; }
  if (el.id === "calc-balance") { hearthCalc.balance = parseFloat(el.value) || 0; hearthRoute(); refocus("calc-balance"); return; }
  if (el.id === "calc-apr") { hearthCalc.apr = parseFloat(el.value) || 0; hearthRoute(); refocus("calc-apr"); return; }
  if (el.id === "calc-payment") { hearthCalc.payment = parseFloat(el.value) || 0; hearthRoute(); refocus("calc-payment"); return; }
});

document.addEventListener("change", function (ev) {
  var el = ev.target;
  if (el.hasAttribute("data-budget-for")) { hearthRoute(); return; }
  if (el.hasAttribute("data-bill-paid")) {
    var bid = Number(el.getAttribute("data-bill-paid"));
    hearthState.bills.forEach(function (b) { if (b.id === bid) b.paid = el.checked; });
    hearthSave();
    hearthRoute();
    return;
  }
  if (el.id === "tx-filter") { hearthUi.cat = el.value; hearthRoute(); return; }
  if (el.id === "calc-months") { hearthCalc.months = Number(el.value); hearthRoute(); return; }
});

function refocus(id) {
  var el = document.getElementById(id);
  if (el) { el.focus(); try { el.setSelectionRange(el.value.length, el.value.length); } catch (e) { /* number inputs */ } }
}

window.addEventListener("hashchange", hearthRoute);
hearthRoute();
