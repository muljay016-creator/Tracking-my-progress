// Tabel rute tunggal. Modul dimuat lazy. Learning/Expenses disembunyikan sampai v1.1 (keputusan D4).
export const DEFAULT_ROUTE = 'overview';

export const routes = {
  overview: { icon: 'layout-grid', title: 'nav.overview', short: 'nav.home', load: () => import('./modules/dashboard.js'), sidebar: true, bottom: true },
  tasks:    { icon: 'check-square', title: 'nav.tasks', load: () => import('./modules/tasks.js'), sidebar: true, bottom: true },
  goals:    { icon: 'target', title: 'nav.goals', load: () => import('./modules/goals.js'), sidebar: true, bottom: true },
  projects: { icon: 'folder', title: 'nav.projects', desc: 'more.projects', load: () => import('./modules/projects.js'), sidebar: true, more: true },
  habits:   { icon: 'zap', title: 'nav.habits', desc: 'more.habits', load: () => import('./modules/habits.js'), sidebar: true, more: true },
  calendar: { icon: 'calendar-days', title: 'nav.calendar', load: () => import('./modules/calendar.js'), sidebar: true, bottom: true },
  reports:  { icon: 'trending-up', title: 'nav.reports', desc: 'more.reports', load: () => import('./modules/reports.js'), sidebar: true, more: true },
  settings: { icon: 'settings', title: 'nav.settings', desc: 'more.settings', load: () => import('./modules/settings.js'), sidebar: true, more: true },
  rules:    { icon: 'sliders-horizontal', title: 'nav.rules', desc: 'more.rules', load: () => import('./modules/rules.js'), sidebar: true, more: true },
  more:     { icon: 'menu', title: 'nav.more', load: () => import('./modules/more.js'), bottom: true },
  login:    { title: 'auth.login', public: true, layout: 'auth', load: () => import('./modules/auth.js') },
  register: { title: 'auth.register', public: true, layout: 'auth', load: () => import('./modules/auth.js') },
  reset:    { title: 'auth.reset', public: true, layout: 'auth', load: () => import('./modules/auth.js') },
  'design-system': { icon: 'layout-grid', title: 'nav.designSystem', load: () => import('./modules/design-system.js') } // halaman dev, tidak di menu
};

const pick = flag => Object.entries(routes).filter(([, r]) => r[flag]);
export const sidebarItems = pick('sidebar');
export const bottomItems = pick('bottom');
export const moreItems = pick('more');
