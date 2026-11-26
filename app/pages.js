// pages.js — the four pages of Ledger & Larder and their interactions.
// Each page is a function returning HTML; the router in app.js puts it
// on the page and then calls the matching wire* function to attach the
// controls. Editing a figure re-renders the planner so every total,
// share and chart stays honest.

import {
  HOUSEHOLD, INCOME, GROUPS, BILLS, GOALS, CARD,
  sumLines, groupTotal, kindTotal, totalIncome, totalOut, leftToBudget,
  shares, monthsToGoal, monthAfter, cardPayoff, money, moneyExact,
} from './ledger.js';
import { donut, hbars, gauge, progress } from './draw.js';

// ---- shared bits -----------------------------------------------------

function verdict() {
  const left = leftToBudget();
  if (left > 0) return { cls: 'good', text: `${money(left)} unassigned — give it a job below, or it drifts.` };
  if (left === 0) return { cls: 'good', text: 'Every dollar has a job. This is a zero-based month.' };
  return { cls: 'bad', text: `${money(-left)} over budget — trim a line below until this turns green.` };
}

function summaryCards() {
  const v = verdict();
  return `<section class="cards">
    <div class="card"><div class="card-label">Money in</div><div class="card-value">${money(totalIncome())}</div><div class="card-note">${INCOME.length} sources</div></div>
    <div class="card"><div class="card-label">Planned out</div><div class="card-value">${money(totalOut())}</div><div class="card-note">${GROUPS.reduce((n, g) => n + g.lines.length, 0)} budget lines</div></div>
    <div class="card"><div class="card-label">Left to assign</div><div class="card-value ${v.cls}">${money(leftToBudget())}</div><div class="card-note">${v.text}</div></div>
  </section>`;
}

// ---- planner ---------------------------------------------------------

function lineRow(scope, groupId, line) {
  return `<div class="line">
    <label class="line-label" for="amt-${line.id}">${line.label}</label>
    <span class="line-input"><span class="dollar">$</span><input id="amt-${line.id}" data-scope="${scope}" data-group="${groupId || ''}" data-line="${line.id}" type="number" min="0" step="1" value="${line.amount}"></span>
  </div>`;
}

export function plannerPage() {
  const incomeRows = INCOME.map((line) => {
    const row = lineRow('income', '', line);
    return line.note ? row.replace('</div>', `<span class="line-note">${line.note}</span></div>`) : row;
  }).join('');

  const groupBlocks = GROUPS.map((group) => `
    <section class="panel group" id="group-${group.id}">
      <div class="group-head"><h3>${group.title}</h3><span class="group-total" data-group-total="${group.id}">${money(groupTotal(group))}</span></div>
      ${group.lines.map((line) => lineRow('expense', group.id, line)).join('')}
    </section>`).join('');

  const shareRows = shares().map((s) => gauge(s.label, s.pct, s.target,
    `${s.pct.toFixed(0)}% · ${money(s.value)}`)).join('');

  const chartParts = GROUPS.map((g) => ({ label: g.title, value: groupTotal(g) }));

  return `
  <section class="page-head">
    <h2>Monthly planner</h2>
    <p class="lede">The whole month on one page for ${HOUSEHOLD.name} — ${HOUSEHOLD.members}.
    Change any figure and the totals, the shares and the chart follow. The aim is a plan the
    family can actually keep: every dollar in is given a job out, including the jobs called
    “saving” and “paying off the card”.</p>
  </section>
  <div id="summary">${summaryCards()}</div>
  <div class="columns">
    <div class="main-col">
      <section class="panel">
        <div class="group-head"><h3>Money in</h3><span class="group-total">${money(totalIncome())}</span></div>
        ${incomeRows}
      </section>
      ${groupBlocks}
    </div>
    <aside class="side-col">
      <section class="panel">
        <h3>Where it goes</h3>
        <div id="donut">${donut(chartParts, money(totalOut()))}</div>
        <div class="legend">${chartParts.map((p) => `<div class="legend-row"><span class="legend-name">${p.label}</span><span>${money(p.value)}</span></div>`).join('')}</div>
      </section>
      <section class="panel">
        <h3>The 50 / 30 / 20 yardstick</h3>
        <p class="small">A rule of thumb, not a law: about half of take-home pay on needs,
        a third on wants, a fifth kept for the future. The marker on each bar is the goal.</p>
        <div id="shares">${shareRows}</div>
      </section>
      <section class="panel tip">
        <h3>Trying something?</h3>
        <p class="small">Type a new figure over any line — groceries at $700 instead of $780,
        say — and watch “Left to assign” before you commit. Nothing is saved anywhere but
        this page; the <a href="#/bills">bills calendar</a> and <a href="#/goals">goals</a>
        pages use the same books.</p>
      </section>
    </aside>
  </div>`;
}

export function wirePlanner(root, rerender) {
  root.querySelectorAll('input[data-line]').forEach((input) => {
    input.addEventListener('change', () => {
      const value = Math.max(0, Number(input.value) || 0);
      input.value = value;
      if (input.dataset.scope === 'income') {
        const line = INCOME.find((l) => l.id === input.dataset.line);
        if (line) line.amount = value;
      } else {
        const group = GROUPS.find((g) => g.id === input.dataset.group);
        const line = group && group.lines.find((l) => l.id === input.dataset.line);
        if (line) line.amount = value;
      }
      rerender();
    });
  });
}

// ---- bills -----------------------------------------------------------

export function billsPage() {
  const today = 14; // the demo books are kept as of the 14th of the month
  const ordered = [...BILLS].sort((a, b) => a.day - b.day);
  const paidSum = sumLines(BILLS.filter((b) => b.paid));
  const dueSum = sumLines(BILLS.filter((b) => !b.paid));
  const next = ordered.find((b) => !b.paid);

  const rows = ordered.map((bill) => {
    const state = bill.paid
      ? '<span class="pill paid">paid</span>'
      : bill.day <= today + 3
        ? '<span class="pill soon">due soon</span>'
        : '<span class="pill due">to pay</span>';
    return `<div class="bill">
      <span class="bill-day">${bill.day}<small>${HOUSEHOLD.monthLabel.split(' ')[0].slice(0, 3)}</small></span>
      <span class="bill-main"><span class="bill-label">${bill.label}</span><span class="bill-method">${bill.method}</span></span>
      <span class="bill-amount">${money(bill.amount)}</span>
      ${state}
      <button class="bill-toggle" data-bill="${bill.id}">${bill.paid ? 'Mark unpaid' : 'Mark paid'}</button>
    </div>`;
  }).join('');

  return `
  <section class="page-head">
    <h2>Bills calendar</h2>
    <p class="lede">Every fixed bill for ${HOUSEHOLD.monthLabel}, in the order it leaves the
    account. The point of this page is a boring month: no surprises, and enough left in the
    account on the 24th for the last bill of the month. Today in these books is the 14th.</p>
  </section>
  <section class="cards">
    <div class="card"><div class="card-label">Bills this month</div><div class="card-value">${money(sumLines(BILLS))}</div><div class="card-note">${BILLS.length} fixed bills</div></div>
    <div class="card"><div class="card-label">Already paid</div><div class="card-value good">${money(paidSum)}</div><div class="card-note">${BILLS.filter((b) => b.paid).length} of ${BILLS.length} done</div></div>
    <div class="card"><div class="card-label">Still to leave</div><div class="card-value">${money(dueSum)}</div><div class="card-note">${next ? `next: ${next.label}, ${money(next.amount)} on the ${next.day}th` : 'all clear'}</div></div>
  </section>
  <section class="panel bills">${rows}</section>
  <section class="panel tip">
    <h3>The payday shuffle</h3>
    <p>Two paydays (the 15th and the last day) cover this list comfortably — but only because
    the big bills sit early in the month. If a bill's date fights your payday, ask the provider
    to move it: most will, free, once a year. A bill moved from the 12th to the 16th costs
    nothing and removes the tightest week of the month. See the
    <a href="#/guides">guides page</a> for the family's weekly money routine.</p>
  </section>`;
}

export function wireBills(root, rerender) {
  root.querySelectorAll('button[data-bill]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const bill = BILLS.find((b) => b.id === btn.dataset.bill);
      if (bill) bill.paid = !bill.paid;
      rerender();
    });
  });
}

// ---- goals -----------------------------------------------------------

export function goalsPage() {
  const goalCards = GOALS.map((goal) => {
    const months = monthsToGoal(goal);
    const when = months === 0
      ? 'Fully funded — well done.'
      : months === Infinity
        ? 'No monthly amount set — add one in the planner to give this goal a date.'
        : `Funded by ${monthAfter(months)} at ${money(goal.monthly)} a month (${months} month${months === 1 ? '' : 's'} to go).`;
    return `<section class="panel goal">
      <div class="group-head"><h3>${goal.label}</h3><span class="group-total">${money(goal.saved)} of ${money(goal.target)}</span></div>
      ${progress(goal.saved, goal.target)}
      <p class="small">${goal.note}</p>
      <p class="goal-when">${when}</p>
    </section>`;
  }).join('');

  const minimumOnly = cardPayoff(CARD.balance, CARD.apr, CARD.minimum);
  const withExtraLine = GROUPS.flatMap((g) => g.lines).find((l) => l.id === 'card-extra');
  const boosted = cardPayoff(CARD.balance, CARD.apr, CARD.minimum + (withExtraLine ? withExtraLine.amount : 0));

  return `
  <section class="page-head">
    <h2>Goals & the card</h2>
    <p class="lede">What the “Future & safety net” lines in the <a href="#/planner">planner</a>
    are for. Goals first, then the one debt the family is clearing — with the real cost of
    paying it slowly.</p>
  </section>
  <div class="goal-grid">${goalCards}</div>
  <section class="panel debt">
    <div class="group-head"><h3>${CARD.label}</h3><span class="group-total">${money(CARD.balance)} at ${CARD.apr}% APR</span></div>
    <p>Paying only the ${money(CARD.minimum)} minimum, this card takes
    <strong>${minimumOnly.months} months</strong> to clear and costs
    <strong>${money(minimumOnly.interest)}</strong> in interest. The planner already adds an
    extra payment on top; at ${money(CARD.minimum + (withExtraLine ? withExtraLine.amount : 0))}
    a month all-in it is gone in <strong>${boosted.months} months</strong> and the interest
    falls to <strong>${money(boosted.interest)}</strong> — a saving of
    <strong>${money(minimumOnly.interest - boosted.interest)}</strong> for money the family
    was spending anyway.</p>
    <label class="pay-label" for="pay-extra">Try your own extra payment ($ a month, on top of the minimum)</label>
    <div class="pay-row">
      <span class="line-input"><span class="dollar">$</span><input id="pay-extra" type="number" min="0" step="5" value="${withExtraLine ? withExtraLine.amount : 0}"></span>
      <span id="pay-result" class="pay-result"></span>
    </div>
  </section>`;
}

export function wireGoals(root) {
  const input = root.querySelector('#pay-extra');
  const out = root.querySelector('#pay-result');
  if (!input || !out) return;
  const update = () => {
    const extra = Math.max(0, Number(input.value) || 0);
    const plan = cardPayoff(CARD.balance, CARD.apr, CARD.minimum + extra);
    out.textContent = plan
      ? `Gone in ${plan.months} months · ${money(plan.interest)} interest in total`
      : 'That payment never clears the balance — the interest eats it.';
  };
  input.addEventListener('input', update);
  update();
}

// ---- guides ----------------------------------------------------------

const GUIDES = [
  {
    id: 'sunday-ten', title: 'The Sunday ten minutes',
    body: `Once a week, same time, ten minutes: open the bank app, look at what actually left
    the account, and compare it with this planner. Not to judge — to notice. A subscription
    nobody uses, a grocery pattern creeping up, a bill that changed without warning. Ten
    minutes weekly beats three guilty hours at the end of the month, because a small drift
    caught in week one is a tweak; caught in week four it is an overdraft.`,
  },
  {
    id: 'sinking-funds', title: 'Sinking funds: smoothing the lumpy year',
    body: `Some costs are monthly in disguise. Car repairs, clothes, gifts and the dentist do
    not arrive evenly, so this budget carries them as small monthly lines marked “smoothed” —
    $60 for car care, $85 for clothes, $55 for gifts. The money waits in the account until the
    real bill lands, and a $400 repair becomes a shrug instead of a crisis. If a smoothed line
    is never spent, it is not a saving to raid: it is next year's bill arriving early.`,
  },
  {
    id: 'groceries', title: 'Feeding the family for $780',
    body: `The grocery line is the biggest flexible cost in these books, so it gets a system:
    one main shop a week from a list written after checking the cupboards, one small top-up
    shop midweek, and a “use it up” meal the night before the main shop. Batch-cooking two
    dinners a week (and packing the leftovers for lunches) is worth roughly $90 a month here.
    The rule that does the heavy lifting is the dullest one: nobody shops hungry, and the list
    is the list.`,
  },
  {
    id: 'one-percent', title: 'The 1% rule for raises and windfalls',
    body: `When income rises — a raise, a good market-stall month — the family splits it before
    it lands: half to the future (the emergency fund until it reaches three months of needs,
    then the card, then holidays), half to life now. Deciding the split in advance is the whole
    trick: money that arrives with a plan already attached does not quietly become a bigger
    grocery bill and a second streaming bundle.`,
  },
  {
    id: 'annual-review', title: 'The once-a-year afternoon',
    body: `Once a year the fixed bills get renegotiated: broadband, phones, both insurances.
    Providers price loyalty as a tax — the same broadband package is routinely $10–15 a month
    cheaper for a new customer. One afternoon of phone calls in these books is worth about
    $300 a year, every year, for the same services. The bills calendar shows the renewal
    months; the review happens the month before each one.`,
  },
];

export function guidesPage() {
  const index = GUIDES.map((g) => `<li><a href="#/guides/${g.id}">${g.title}</a></li>`).join('');
  const articles = GUIDES.map((g) => `
    <article class="panel guide" id="guide-${g.id}">
      <h3>${g.title}</h3>
      <p>${g.body}</p>
    </article>`).join('');
  return `
  <section class="page-head">
    <h2>Guides</h2>
    <p class="lede">The routines behind the numbers — how this household keeps the plan in
    the <a href="#/planner">planner</a> true month after month. Short, specific, and in the
    order the family actually uses them.</p>
  </section>
  <section class="panel"><h3>In this section</h3><ul class="guide-index">${index}</ul></section>
  ${articles}`;
}
