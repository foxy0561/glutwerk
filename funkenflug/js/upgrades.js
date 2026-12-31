// Aufwertungen bei Ahnin Brasa (nur im Nebelhorst). Jeder Spieler kauft für sich.
// save.crystals zählt alles je Gesammelte (Erfolge lesen es), ausgegeben wird über save.spent.
export const UPGRADES = [
  { id: 'hearts', icon: '❤️', cost: [60, 120, 200] },
  { id: 'breath', icon: '🔥', cost: [50, 100, 180] },
  { id: 'claws', icon: '⚔️', cost: [50, 100, 180] },
];
export const level = (save, id) => save.up[id] || 0;
export const wallet = (save) => Math.max(0, save.crystals - save.spent);
export const nextCost = (save, u) => u.cost[level(save, u.id)] ?? null; // null = voll
export const canBuy = (save, u) => { const c = nextCost(save, u); return c !== null && wallet(save) >= c; };
export function buy(save, id) {
  const u = UPGRADES.find((x) => x.id === id);
  if (!u || !canBuy(save, u)) return false;
  save.spent += nextCost(save, u); save.up[id] = level(save, id) + 1; return true;
}
// Wirkung
export const maxHearts = (save) => 5 + level(save, 'hearts');
export const breathPower = (save) => 1 + 0.2 * level(save, 'breath');
export const clawPower = (save) => 1 + 0.15 * level(save, 'claws');
export const airClaws = (save) => 3 + level(save, 'claws');
// Werte aus dem Spielstand prüfen (alte Stände haben keine)
export function cleanUpgrades(raw) {
  const o = {};
  for (const u of UPGRADES) o[u.id] = Math.min(u.cost.length, Math.max(0, Math.floor(Number(raw && raw[u.id]) || 0)));
  return o;
}
