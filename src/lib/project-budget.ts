/** Lot 5 : lecture du budget d'un projet. Logique pure, testée ; la base reste l'autorité (alerte par déclencheur). */
export type BudgetState = { percent: number | null; remaining: number | null; over: boolean; balance: number };

export function budgetState(budget: number | null | undefined, expenses: number, revenues: number): BudgetState {
  const balance = round(revenues - expenses);
  if (budget === null || budget === undefined) return { percent: null, remaining: null, over: false, balance };
  const percent = budget > 0 ? Math.round((expenses / budget) * 100) : expenses > 0 ? 100 : 0;
  return { percent, remaining: round(budget - expenses), over: expenses > budget, balance };
}

function round(n: number) { return Math.round(n * 100) / 100; }

export function euros(n: number) {
  return n.toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
}
