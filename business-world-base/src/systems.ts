/** BUSINESS WORLD domain systems. Pure TypeScript; no renderer or DOM dependency. */
export type BusinessKind = 'supermarket' | 'restaurant' | 'waste';
export type EmployeeRole = 'cashier' | 'cook' | 'stock' | 'driver' | 'collector' | 'manager';
export type VehicleKind = 'car' | 'van' | 'truck' | 'garbage-truck';
export type LedgerKind = 'sale' | 'purchase' | 'salary' | 'rent' | 'loan' | 'loan-payment' | 'delivery' | 'upgrade' | 'property' | 'franchise' | 'maintenance';
export type LedgerEntry = { id: string; at: number; kind: LedgerKind; amount: number; account: 'personal' | 'business'; note: string; businessId?: string };
export type Business = { id: string; kind: BusinessKind; name: string; plotId: string; level: number; reputation: number; balance: number; revenue: number; expenses: number; customers: number; stock: Record<string, number>; priceIndex: number; staffIds: string[]; active: boolean; franchises: number };
export type Employee = { id: string; name: string; role: EmployeeRole; salaryPerDay: number; skill: number; morale: number; businessId: string; active: boolean };
export type Vehicle = { id: string; kind: VehicleKind; name: string; cost: number; condition: number; fuel: number; businessId: string | null; owned: boolean };
export type Plot = { id: string; name: string; district: string; price: number; rentPerDay: number; owner: string | null; businessId: string | null; level: number };
export type Loan = { id: string; principal: number; balance: number; dailyRate: number; dueAt: number; account: 'personal' | 'business'; businessId: string | null };
export type Delivery = { id: string; businessId: string; vehicleId: string | null; kind: 'stock' | 'waste' | 'contract'; status: 'queued' | 'in-transit' | 'delivered' | 'failed'; progress: number; reward: number; payload: Record<string, number> };
export type Mission = { id: string; title: string; description: string; target: number; progress: number; reward: number; done: boolean };
export type SaveV2 = { version: 2; playerName: string; companyName: string; personalBalance: number; businesses: Business[]; employees: Employee[]; vehicles: Vehicle[]; plots: Plot[]; loans: Loan[]; deliveries: Delivery[]; ledger: LedgerEntry[]; missions: Mission[]; completedDays: number; lastTickAt: number };
export interface StorageLike { getItem(key: string): string | null; setItem(key: string, value: string): void }

const SAVE_KEY = 'business-world-save-v2';
const money = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, Number.isFinite(n) ? n : min));
const makeId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export const BUSINESS_CATALOG: Record<BusinessKind, { label: string; setupCost: number; dailyRent: number; baseCustomers: number; products: string[]; roles: EmployeeRole[] }> = {
  supermarket: { label: 'Supermarkt', setupCost: 1800, dailyRent: 45, baseCustomers: 28, products: ['food', 'drinks', 'household'], roles: ['cashier', 'stock', 'manager', 'driver'] },
  restaurant: { label: 'Restaurant', setupCost: 2400, dailyRent: 58, baseCustomers: 20, products: ['meals', 'drinks', 'desserts'], roles: ['cook', 'cashier', 'manager', 'driver'] },
  waste: { label: 'Müllabfuhr', setupCost: 3200, dailyRent: 35, baseCustomers: 12, products: ['residential', 'commercial', 'recycling'], roles: ['driver', 'collector', 'manager'] }
};
export const VEHICLE_CATALOG: Record<VehicleKind, { label: string; cost: number; capacity: number; dailyCost: number }> = {
  car: { label: 'Kleinwagen', cost: 4500, capacity: 0, dailyCost: 8 }, van: { label: 'Transporter', cost: 12500, capacity: 80, dailyCost: 24 },
  truck: { label: 'LKW', cost: 28000, capacity: 260, dailyCost: 55 }, 'garbage-truck': { label: 'Müllwagen', cost: 36000, capacity: 400, dailyCost: 70 }
};
export function defaultPlots(): Plot[] { return [
  { id: 'plot-market', name: 'Marktplatz', district: 'Innenstadt', price: 6000, rentPerDay: 45, owner: null, businessId: null, level: 1 },
  { id: 'plot-harbor', name: 'Hafengebiet', district: 'Hafen', price: 4200, rentPerDay: 32, owner: null, businessId: null, level: 1 },
  { id: 'plot-industrial', name: 'Industriepark', district: 'Industrie', price: 5200, rentPerDay: 35, owner: null, businessId: null, level: 1 },
  { id: 'plot-suburb', name: 'Wohnviertel', district: 'Vorstadt', price: 3500, rentPerDay: 28, owner: null, businessId: null, level: 1 }
]; }
export function newSave(playerName = 'Spieler', companyName = 'Mein Unternehmen', now = Date.now()): SaveV2 {
  return { version: 2, playerName, companyName, personalBalance: 5000, businesses: [], employees: [], vehicles: [], plots: defaultPlots(), loans: [], deliveries: [], ledger: [], completedDays: 0, lastTickAt: now,
    missions: [
      { id: 'first-business', title: 'Gründe dein erstes Unternehmen', description: 'Eröffne einen Geschäftszweig.', target: 1, progress: 0, reward: 500, done: false },
      { id: 'first-employee', title: 'Stelle Hilfe ein', description: 'Beschäftige einen Mitarbeiter.', target: 1, progress: 0, reward: 250, done: false },
      { id: 'first-vehicle', title: 'Eigene Logistik', description: 'Kaufe ein Fahrzeug.', target: 1, progress: 0, reward: 400, done: false }
    ] };
}
function normalize(raw: any, now: number): SaveV2 {
  const s = newSave(String(raw?.playerName ?? 'Spieler'), String(raw?.companyName ?? 'Mein Unternehmen'), now);
  if (raw?.version === 2) Object.assign(s, raw);
  else {
    if (Number.isFinite(raw?.money)) s.personalBalance = Math.max(0, money(raw.money));
    if (Array.isArray(raw?.items) && raw.items.length) {
      const b: Business = { id: 'legacy-supermarket', kind: 'supermarket', name: s.companyName, plotId: 'plot-market', level: 1, reputation: clamp(Number(raw.rep ?? 50), 0, 100), balance: 0, revenue: 0, expenses: 0, customers: Number(raw.sales ?? 0), stock: Object.fromEntries(raw.items.map((p: any) => [String(p.name), Math.max(0, Number(p.stock) || 0)])), priceIndex: 1, staffIds: [], active: true, franchises: 0 };
      s.businesses.push(b); s.plots[0].owner = 'player'; s.plots[0].businessId = b.id;
    }
  }
  s.version = 2; s.businesses = Array.isArray(s.businesses) ? s.businesses : []; s.employees = Array.isArray(s.employees) ? s.employees : [];
  s.vehicles = Array.isArray(s.vehicles) ? s.vehicles : []; s.plots = Array.isArray(s.plots) && s.plots.length ? s.plots : defaultPlots();
  s.loans = Array.isArray(s.loans) ? s.loans : []; s.deliveries = Array.isArray(s.deliveries) ? s.deliveries : []; s.ledger = Array.isArray(s.ledger) ? s.ledger.slice(-500) : [];
  s.missions = Array.isArray(s.missions) ? s.missions : []; s.personalBalance = Math.max(0, money(Number(s.personalBalance) || 0));
  s.completedDays = Math.max(0, Number(s.completedDays) || 0); s.lastTickAt = Number.isFinite(s.lastTickAt) ? s.lastTickAt : now; return s;
}
export function loadSave(storage: StorageLike, now = Date.now()): SaveV2 {
  const current = storage.getItem(SAVE_KEY);
  if (current) { try { const parsed = JSON.parse(current); if (parsed?.version === 2) return normalize(parsed, now); } catch { /* Recover from the untouched legacy save below. */ } }
  try { const old = storage.getItem('bw1'); return normalize(old ? JSON.parse(old) : null, now); }
  catch { return newSave('Spieler', 'Mein Unternehmen', now); }
}
export function saveGame(storage: StorageLike, save: SaveV2): void { save.ledger = save.ledger.slice(-500); storage.setItem(SAVE_KEY, JSON.stringify(save)); }
function post(save: SaveV2, kind: LedgerKind, amount: number, account: 'personal' | 'business', note: string, now: number, businessId?: string): void {
  const value = money(amount);
  if (account === 'personal') save.personalBalance = money(save.personalBalance + value);
  else { const b = save.businesses.find(x => x.id === businessId); if (!b) throw new Error('Unternehmen nicht gefunden.'); b.balance = money(b.balance + value); if (value > 0 && (kind === 'sale' || kind === 'delivery')) b.revenue = money(b.revenue + value); if (value < 0 && ['purchase','salary','rent','maintenance','upgrade'].includes(kind)) b.expenses = money(b.expenses - value); }
  save.ledger.push({ id: makeId('tx'), at: now, kind, amount: value, account, note, businessId }); if (save.ledger.length > 500) save.ledger.shift();
}
export function createBusiness(save: SaveV2, kind: BusinessKind, plotId: string, name: string, now = Date.now()): Business {
  const plot = save.plots.find(p => p.id === plotId), catalog = BUSINESS_CATALOG[kind];
  if (!plot || (plot.owner && plot.owner !== 'player') || plot.businessId) throw new Error('Dieses Grundstück ist nicht verfügbar.'); if (!catalog) throw new Error('Unbekannter Geschäftszweig.');
  if (save.personalBalance < catalog.setupCost) throw new Error('Nicht genügend persönliches Kapital.'); if (!name.trim() || name.trim().length > 40) throw new Error('Der Firmenname muss 1 bis 40 Zeichen lang sein.');
  post(save, 'purchase', -catalog.setupCost, 'personal', `${catalog.label} gegründet`, now);
  const b: Business = { id: makeId('biz'), kind, name: name.trim(), plotId, level: 1, reputation: 50, balance: 0, revenue: 0, expenses: 0, customers: 0, stock: Object.fromEntries(catalog.products.map(p => [p, 0])), priceIndex: 1, staffIds: [], active: true, franchises: 0 };
  save.businesses.push(b); plot.owner = 'player'; plot.businessId = b.id; const m = save.missions.find(x => x.id === 'first-business'); if (m) m.progress = 1; return b;
}
export function transferToBusiness(save: SaveV2, businessId: string, amount: number, now = Date.now()): void {
  const b = save.businesses.find(x => x.id === businessId); if (!b || !Number.isFinite(amount) || amount <= 0 || save.personalBalance < amount) throw new Error('Überweisung nicht möglich.');
  post(save, 'purchase', -amount, 'personal', `Einlage für ${b.name}`, now); post(save, 'purchase', amount, 'business', 'Private Einlage', now, businessId);
}
export function takeLoan(save: SaveV2, amount: number, account: 'personal' | 'business', businessId: string | null = null, now = Date.now()): Loan {
  if (!Number.isFinite(amount) || amount < 500 || amount > 50000) throw new Error('Kredite sind zwischen 500 € und 50.000 € möglich.');
  if (account === 'business' && !save.businesses.some(b => b.id === businessId)) throw new Error('Unternehmen nicht gefunden.');
  const loan: Loan = { id: makeId('loan'), principal: money(amount), balance: money(amount), dailyRate: .0015, dueAt: now + 30 * 86400000, account, businessId };
  save.loans.push(loan); post(save, 'loan', amount, account, 'Kreditauszahlung', now, businessId ?? undefined); return loan;
}
export function repayLoan(save: SaveV2, loanId: string, amount: number, now = Date.now()): number {
  const loan = save.loans.find(l => l.id === loanId); if (!loan || !Number.isFinite(amount) || amount <= 0) throw new Error('Kreditrate ungültig.'); const paid = money(Math.min(amount, loan.balance));
  if (loan.account === 'personal') { if (save.personalBalance < paid) throw new Error('Nicht genügend Guthaben.'); post(save, 'loan-payment', -paid, 'personal', 'Kreditrate', now); }
  else { const b = save.businesses.find(x => x.id === loan.businessId); if (!b || b.balance < paid) throw new Error('Nicht genügend Geschäftsguthaben.'); post(save, 'loan-payment', -paid, 'business', 'Kreditrate', now, b.id); }
  loan.balance = money(loan.balance - paid); if (loan.balance <= 0) save.loans = save.loans.filter(l => l.id !== loanId); return paid;
}
export function buyPlot(save: SaveV2, plotId: string, now = Date.now()): void { const p = save.plots.find(x => x.id === plotId); if (!p || p.owner) throw new Error('Grundstück nicht verfügbar.'); if (save.personalBalance < p.price) throw new Error('Nicht genügend Guthaben.'); post(save, 'property', -p.price, 'personal', `Grundstück ${p.name} gekauft`, now); p.owner = 'player'; }
export function hireEmployee(save: SaveV2, businessId: string, role: EmployeeRole, name: string): Employee {
  const b = save.businesses.find(x => x.id === businessId); if (!b || !BUSINESS_CATALOG[b.kind].roles.includes(role)) throw new Error('Diese Rolle passt nicht zu diesem Unternehmen.'); if (b.staffIds.length >= 12) throw new Error('Maximal 12 Mitarbeiter pro Standort.'); if (!name.trim() || name.trim().length > 30) throw new Error('Ungültiger Mitarbeitername.');
  const salary = ({ cashier: 65, cook: 85, stock: 55, driver: 95, collector: 80, manager: 120 } as Record<EmployeeRole, number>)[role]; const e: Employee = { id: makeId('emp'), name: name.trim(), role, salaryPerDay: salary, skill: 1, morale: 75, businessId, active: true };
  save.employees.push(e); b.staffIds.push(e.id); const m = save.missions.find(x => x.id === 'first-employee'); if (m) m.progress = 1; return e;
}
export function buyVehicle(save: SaveV2, kind: VehicleKind, businessId: string | null = null, now = Date.now()): Vehicle {
  const c = VEHICLE_CATALOG[kind]; if (!c || (businessId && !save.businesses.some(b => b.id === businessId)) || save.personalBalance < c.cost) throw new Error('Nicht genügend Guthaben für dieses Fahrzeug.'); post(save, 'purchase', -c.cost, 'personal', `${c.label} gekauft`, now);
  const v: Vehicle = { id: makeId('veh'), kind, name: c.label, cost: c.cost, condition: 100, fuel: 100, businessId, owned: true }; save.vehicles.push(v); const m = save.missions.find(x => x.id === 'first-vehicle'); if (m) m.progress = 1; return v;
}
export function dispatchDelivery(save: SaveV2, businessId: string, kind: Delivery['kind'], payload: Record<string, number>, reward: number): Delivery {
  const business = save.businesses.find(b => b.id === businessId);
  if (!business || (kind === 'waste' && business.kind !== 'waste') || (kind !== 'waste' && business.kind === 'waste') || !Number.isFinite(reward) || reward < 0 || Object.values(payload).some(v => !Number.isFinite(v) || v < 0)) throw new Error('Lieferauftrag ungültig.');
  const needed: VehicleKind = kind === 'waste' ? 'garbage-truck' : 'van'; const v = save.vehicles.find(x => x.owned && x.kind === needed && (!x.businessId || x.businessId === businessId)); if (!v) throw new Error(`Für diesen Auftrag wird ein ${VEHICLE_CATALOG[needed].label} benötigt.`);
  const d: Delivery = { id: makeId('delivery'), businessId, vehicleId: v.id, kind, status: 'queued', progress: 0, reward: money(reward), payload: { ...payload } }; save.deliveries.push(d); return d;
}
export function upgradeBusiness(save: SaveV2, businessId: string, now = Date.now()): void { const b = save.businesses.find(x => x.id === businessId), cost = b ? 1500 * b.level : Infinity; if (!b || b.level >= 5 || b.balance < cost) throw new Error('Upgrade nicht möglich: Guthaben oder Level reicht nicht.'); post(save, 'upgrade', -cost, 'business', `Standort auf Level ${b.level + 1} erweitert`, now, businessId); b.level++; }
export function createFranchise(save: SaveV2, businessId: string, plotId: string, now = Date.now()): Business {
  const source = save.businesses.find(b => b.id === businessId), plot = save.plots.find(p => p.id === plotId); if (!source || !plot || (plot.owner && plot.owner !== 'player') || plot.businessId || source.level < 3 || source.balance < 10000) throw new Error('Franchise benötigt Level 3, 10.000 € Geschäftskapital und ein freies Grundstück.');
  post(save, 'franchise', -10000, 'business', 'Franchise-Standort eröffnet', now, source.id); const branch: Business = { ...source, id: makeId('biz'), name: `${source.name} – Filiale ${source.franchises + 1}`, plotId, level: 1, balance: 0, revenue: 0, expenses: 0, customers: 0, staffIds: [], stock: { ...source.stock }, franchises: 0 };
  source.franchises++; save.businesses.push(branch); plot.owner = 'player'; plot.businessId = branch.id; return branch;
}

const RESTOCK_COST: Record<string, number> = { food: 5.5, drinks: 3.2, household: 4.8, meals: 8, desserts: 4.5, residential: 2.5, commercial: 4, recycling: 1.8 };
export function restockBusiness(save: SaveV2, businessId: string, product: string, quantity = 10, now = Date.now()): number {
  const b = save.businesses.find(x => x.id === businessId);
  if (!b || !Object.prototype.hasOwnProperty.call(b.stock, product) || !Number.isInteger(quantity) || quantity < 1 || quantity > 100) throw new Error('Ungültige Warenbestellung.');
  const cost = money((RESTOCK_COST[product] ?? 5) * quantity);
  if (b.balance < cost) throw new Error(`Nicht genug Geschäftskapital. Benötigt werden ${cost.toFixed(2)} €.`);
  post(save, 'purchase', -cost, 'business', `${quantity} × ${product} eingelagert`, now, b.id); b.stock[product] += quantity; return cost;
}
export function completeBusinessTask(save: SaveV2, businessId: string, now = Date.now()): number {
  const b = save.businesses.find(x => x.id === businessId && x.active); if (!b) throw new Error('Betrieb nicht gefunden oder geschlossen.');
  let reward = 0;
  if (b.kind === 'waste') {
    if (!save.vehicles.some(v => v.owned && v.kind === 'garbage-truck' && (!v.businessId || v.businessId === b.id))) throw new Error('Für eine Abholtour brauchst du einen eigenen Müllwagen.');
    const driver = save.employees.some(e => e.businessId === b.id && e.active && e.role === 'driver');
    const collector = save.employees.some(e => e.businessId === b.id && e.active && e.role === 'collector');
    if (!driver || !collector) throw new Error('Für eine Tour brauchst du mindestens einen Fahrer und einen Müllwerker.');
    reward = 95;
  } else {
    const product = b.kind === 'restaurant' ? 'meals' : 'food';
    if ((b.stock[product] ?? 0) < 1) throw new Error(`Kein Bestand (${product}). Fülle zuerst das Lager über die Unternehmenszentrale auf.`);
    b.stock[product]--;
    reward = b.kind === 'restaurant' ? 32 : 18;
  }
  post(save, b.kind === 'waste' ? 'delivery' : 'sale', reward, 'business', b.kind === 'waste' ? 'Mülltour abgeschlossen' : b.kind === 'restaurant' ? 'Mahlzeit verkauft' : 'Kassenvorgang abgeschlossen', now, b.id);
  b.customers++; b.reputation = clamp(b.reputation + .4, 0, 100); return reward;
}

export function advanceSimulation(save: SaveV2, elapsedMs: number, now = Date.now(), random = Math.random): void {
  const days = Math.min(7, Math.floor(Math.max(0, elapsedMs) / 86400000)); if (!days) return;
  for (let day = 0; day < days; day++) {
    for (const b of save.businesses.filter(x => x.active)) {
      const c = BUSINESS_CATALOG[b.kind], staff = save.employees.filter(e => e.businessId === b.id && e.active), wages = staff.reduce((sum, e) => sum + e.salaryPerDay, 0);
      const demand = c.baseCustomers * (1 + b.level * .12) * (.7 + b.reputation / 100) * (.85 + random() * .3);
      const capacity = b.kind === 'waste' ? staff.filter(e => e.role === 'driver' || e.role === 'collector').length / 2 : .35 + staff.length * .22;
      const served = Math.round(demand * Math.min(1, capacity)); const unitProfit = b.kind === 'restaurant' ? 7.5 : b.kind === 'waste' ? 9 : 2.2;
      const revenue = money(served * unitProfit * b.priceIndex), expense = money(c.dailyRent * b.level + wages + (b.kind === 'waste' ? 35 : 18));
      post(save, 'sale', revenue, 'business', `${served} Kunden/Aufträge`, now + day * 86400000, b.id); post(save, 'rent', -expense, 'business', 'Tageskosten inkl. Miete und Personal', now + day * 86400000, b.id);
      b.customers += served; b.reputation = clamp(b.reputation + (served > 0 ? .3 : -1), 0, 100);
    }
    for (const loan of save.loans) loan.balance = money(loan.balance + loan.balance * loan.dailyRate);
    for (const d of save.deliveries.filter(x => x.status === 'queued' || x.status === 'in-transit')) { d.status = 'in-transit'; d.progress = clamp(d.progress + 50, 0, 100); if (d.progress >= 100) { d.status = 'delivered'; if (d.reward) post(save, 'delivery', d.reward, 'business', 'Lieferauftrag abgeschlossen', now + day * 86400000, d.businessId); } }
    save.completedDays++;
  }
  save.lastTickAt = now;
}
export function claimMissionReward(save: SaveV2, missionId: string, now = Date.now()): number { const m = save.missions.find(x => x.id === missionId); if (!m || m.done || m.progress < m.target) throw new Error('Aufgabe noch nicht abgeschlossen.'); m.done = true; post(save, 'sale', m.reward, 'personal', `Aufgabe: ${m.title}`, now); return m.reward; }
