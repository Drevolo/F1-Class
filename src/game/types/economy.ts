export interface TeamEconomy {
  teamId: string;
  researchCost?: number;
  sponsor?: string;
  sponsorUntil?: number;
  cash: number;
  sponsorsIncome: number;
  salaries: number;
  partsCost: number;
  partsSales?: number;
  prizeMoney: number;
}
