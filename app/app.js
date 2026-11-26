// app.js — hash router and boot for Ledger & Larder.
// Routes: #/planner (the default), #/bills, #/goals, #/guides.
// A guide anchor such as #/guides/sinking-funds lands on the guides
// page and scrolls to that article once it has rendered.

import { plannerPage, wirePlanner, billsPage, wireBills, goalsPage, wireGoals, guidesPage } from './pages.js';

const pageEl = document.getElementById('page');

const ROUTES = {
  planner: { render: plannerPage, wire: wirePlanner },
  bills: { render: billsPage, wire: wireBills },
  goals: { render: goalsPage, wire: wireGoals },
  guides: { render: guidesPage, wire: null },
};

function currentRoute() {
  const raw = (location.hash || '#/planner').replace(/^#\//, '');
  const [name, anchor] = raw.split('/');
  return { name: ROUTES[name] ? name : 'planner', anchor: anchor || null };
}

function show() {
  const { name, anchor } = currentRoute();
  const route = ROUTES[name];
  pageEl.innerHTML = route.render();
  if (route.wire) route.wire(pageEl, show);
  document.querySelectorAll('[data-nav]').forEach((link) => {
    link.classList.toggle('active', link.dataset.nav === name);
  });
  if (anchor) {
    const target = document.getElementById(`guide-${anchor}`);
    if (target) {
      target.scrollIntoView();
      return;
    }
  }
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', show);
show();
