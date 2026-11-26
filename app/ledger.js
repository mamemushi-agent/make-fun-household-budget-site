// ledger.js — the household's books: baked-in default figures plus the
// money maths the pages share. Everything here is plain data and pure
// functions; the pages read from LEDGER and write changes back through
// the helpers at the bottom.
//
// The household is a model one — two earners, one child, a rented
// three-bedroom home, one car — and the defaults are typical US figures
// for that shape of household, in dollars per month unless noted. They
// are a starting point the visitor edits, not a claim about anyone real.

export const HOUSEHOLD = {
  name: 'The Miller Household',
  members: '2 adults · 1 child · rented 3-bed home · 1 car',
  monthLabel: 'November 2026',
};

// Money in: take-home pay and anything else that reliably arrives.
export const INCOME = [
  { id: 'pay-a', label: 'Take-home pay — Alex', note: 'paid 15th & last day', amount: 3150 },
  { id: 'pay-b', label: 'Take-home pay — Jordan', note: 'paid every Friday', amount: 2280 },
  { id: 'side', label: 'Weekend market stall', note: 'average month', amount: 240 },
  { id: 'benefit', label: 'Child benefit', note: 'paid 20th', amount: 160 },
];

// Money out, grouped the way the family thinks about it. `kind` drives
// the planner's three buckets: needs (hard to change this month), wants
// (choices), and future (savings and debt — money that stays theirs).
export const GROUPS = [
  {
    id: 'home', title: 'Home', kind: 'need',
    lines: [
      { id: 'rent', label: 'Rent', amount: 1650 },
      { id: 'electric', label: 'Electricity', amount: 118 },
      { id: 'gas', label: 'Gas (heating & hob)', amount: 86 },
      { id: 'water', label: 'Water & sewer', amount: 54 },
      { id: 'internet', label: 'Broadband', amount: 55 },
      { id: 'phones', label: 'Mobile phones (2 lines)', amount: 74 },
      { id: 'insurance-home', label: 'Renters insurance', amount: 21 },
    ],
  },
  {
    id: 'food', title: 'Food & household', kind: 'need',
    lines: [
      { id: 'groceries', label: 'Groceries', amount: 780 },
      { id: 'household-goods', label: 'Cleaning & household goods', amount: 65 },
      { id: 'school-lunch', label: 'School lunches', amount: 48 },
    ],
  },
  {
    id: 'getting-around', title: 'Getting around', kind: 'need',
    lines: [
      { id: 'car-payment', label: 'Car payment', amount: 342 },
      { id: 'fuel', label: 'Fuel', amount: 165 },
      { id: 'car-insurance', label: 'Car insurance', amount: 132 },
      { id: 'transit', label: 'Bus & train fares', amount: 40 },
      { id: 'car-care', label: 'Repairs & servicing (smoothed)', amount: 60 },
    ],
  },
  {
    id: 'family', title: 'Family & health', kind: 'need',
    lines: [
      { id: 'childcare', label: 'After-school club', amount: 210 },
      { id: 'health', label: 'Pharmacy & dental (smoothed)', amount: 72 },
      { id: 'clothes', label: 'Clothes & shoes (smoothed)', amount: 85 },
      { id: 'haircuts', label: 'Haircuts', amount: 45 },
    ],
  },
  {
    id: 'fun', title: 'Fun & treats', kind: 'want',
    lines: [
      { id: 'eating-out', label: 'Eating out & takeaways', amount: 190 },
      { id: 'streaming', label: 'Streaming & apps', amount: 38 },
      { id: 'hobbies', label: 'Hobbies & sports clubs', amount: 95 },
      { id: 'days-out', label: 'Days out & cinema', amount: 80 },
      { id: 'gifts', label: 'Gifts (smoothed)', amount: 55 },
    ],
  },
  {
    id: 'future', title: 'Future & safety net', kind: 'future',
    lines: [
      { id: 'emergency', label: 'Emergency fund top-up', amount: 200 },
      { id: 'holiday-fund', label: 'Holiday fund', amount: 120 },
      { id: 'card-extra', label: 'Extra card payment (over minimum)', amount: 90 },
    ],
  },
];

// Fixed bills with a day of the month they leave the account. `paid`
// is the starting state for this month in the demo books.
export const BILLS = [
  { id: 'b-rent', label: 'Rent', amount: 1650, day: 1, method: 'standing order', paid: true },
  { id: 'b-car', label: 'Car payment', amount: 342, day: 4, method: 'direct debit', paid: true },
  { id: 'b-broadband', label: 'Broadband', amount: 55, day: 7, method: 'direct debit', paid: true },
  { id: 'b-phones', label: 'Mobile phones', amount: 74, day: 9, method: 'direct debit', paid: true },
  { id: 'b-carins', label: 'Car insurance', amount: 132, day: 12, method: 'direct debit', paid: true },
  { id: 'b-electric', label: 'Electricity', amount: 118, day: 15, method: 'direct debit', paid: false },
  { id: 'b-childcare', label: 'After-school club', amount: 210, day: 18, method: 'bank transfer', paid: false },
  { id: 'b-gas', label: 'Gas', amount: 86, day: 21, method: 'direct debit', paid: false },
  { id: 'b-water', label: 'Water & sewer', amount: 54, day: 24, method: 'direct debit', paid: false },
  { id: 'b-renters', label: 'Renters insurance', amount: 21, day: 26, method: 'direct debit', paid: false },
];

// Savings goals. `saved` and `target` are totals in dollars; `monthly`
// is what the planner above already sets aside for the goal.
export const GOALS = [
  { id: 'g-emergency', label: 'Emergency fund', saved: 3400, target: 6000, monthly: 200, note: 'Goal: three months of needs ($5,980). The family\u2019s first safety net.' },
  { id: 'g-holiday', label: 'Summer holiday 2027', saved: 860, target: 1800, monthly: 120, note: 'A week by the coast in August, booked early to keep flights cheap.' },
  { id: 'g-car', label: 'Next car deposit', saved: 1250, target: 4000, monthly: 0, note: 'Paused while the emergency fund fills; resumes in spring.' },
  { id: 'g-laptop', label: 'Replacement laptop', saved: 310, target: 700, monthly: 0, note: 'Funded from the market-stall income in good months.' },
];

// The card balance the extra payment in the planner is chipping at.
export const CARD = { label: 'Store credit card', balance: 1480, apr: 24.9, minimum: 45 };

// ---- Money maths ----------------------------------------------------

export function sumLines(lines) {
  return lines.reduce((total, line) => total + (Number(line.amount) || 0), 0);
}

export function groupTotal(group) {
  return sumLines(group.lines);
}

export function kindTotal(kind) {
  return GROUPS.filter((g) => g.kind === kind).reduce((t, g) => t + groupTotal(g), 0);
}

export function totalIncome() {
  return sumLines(INCOME);
}

export function totalOut() {
  return GROUPS.reduce((t, g) => t + groupTotal(g), 0);
}

export function leftToBudget() {
  return totalIncome() - totalOut();
}

// The 50/30/20 yardstick: shares of take-home pay going to needs,
// wants and the future, next to the classic targets.
export function shares() {
  const income = totalIncome() || 1;
  return [
    { id: 'need', label: 'Needs', target: 50, value: kindTotal('need'), pct: (kindTotal('need') / income) * 100 },
    { id: 'want', label: 'Wants', target: 30, value: kindTotal('want'), pct: (kindTotal('want') / income) * 100 },
    { id: 'future', label: 'Future', target: 20, value: kindTotal('future'), pct: (kindTotal('future') / income) * 100 },
  ];
}

// Months until a goal is funded at its current monthly contribution.
export function monthsToGoal(goal) {
  const remaining = goal.target - goal.saved;
  if (remaining <= 0) return 0;
  if (!goal.monthly) return Infinity;
  return Math.ceil(remaining / goal.monthly);
}

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];

// "March 2027" for a goal reached `months` after November 2026.
export function monthAfter(months) {
  const base = 2026 * 12 + 10; // November 2026 as a month index
  const idx = base + months;
  return `${MONTH_NAMES[idx % 12]} ${Math.floor(idx / 12)}`;
}

// How long the credit card takes to clear, and what it costs, paying a
// fixed amount each month. Returns null if the payment never wins.
export function cardPayoff(balance, aprPercent, monthly) {
  const rate = aprPercent / 100 / 12;
  let owed = balance;
  let interest = 0;
  let months = 0;
  while (owed > 0 && months < 600) {
    const charge = owed * rate;
    interest += charge;
    owed = owed + charge - monthly;
    months += 1;
  }
  if (months >= 600) return null;
  return { months, interest: Math.round(interest) };
}

export function money(n) {
  const rounded = Math.round(Number(n) || 0);
  return (rounded < 0 ? '-$' : '$') + Math.abs(rounded).toLocaleString('en-US');
}

export function moneyExact(n) {
  const v = Number(n) || 0;
  return (v < 0 ? '-$' : '$') + Math.abs(v).toLocaleString('en-US', {
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  });
}
