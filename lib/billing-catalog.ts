/**
 * Prices Cortex sells. Amounts live here so a fresh Stripe account works
 * without creating products first: checkout builds the line item from these
 * numbers. When a real price object exists, point the matching env variable at
 * it and that object is used instead.
 *
 * 1 credit = 1 USD, the rate shown on the top-up page ($15 for 15 credits).
 */
export type PlanId = "monthly" | "annual";

export type Plan = {
  id: PlanId;
  name: string;
  unitAmount: number;
  interval: "month" | "year";
  priceIdEnv: string;
};

export const PLANS: Record<PlanId, Plan> = {
  monthly: {
    id: "monthly",
    name: "Cortex Maker (monthly)",
    unitAmount: 1500,
    interval: "month",
    priceIdEnv: "STRIPE_PRICE_MONTHLY",
  },
  annual: {
    id: "annual",
    name: "Cortex Maker (annual)",
    unitAmount: 15000,
    interval: "year",
    priceIdEnv: "STRIPE_PRICE_ANNUAL",
  },
};

export type CreditPack = {
  credits: number;
  name: string;
  unitAmount: number;
  priceIdEnv: string;
};

export const CREDIT_PACKS: Record<number, CreditPack> = {
  5: {
    credits: 5,
    name: "5 Cortex credits",
    unitAmount: 500,
    priceIdEnv: "STRIPE_PRICE_CREDITS_5",
  },
  10: {
    credits: 10,
    name: "10 Cortex credits",
    unitAmount: 1000,
    priceIdEnv: "STRIPE_PRICE_CREDITS_10",
  },
  15: {
    credits: 15,
    name: "15 Cortex credits",
    unitAmount: 1500,
    priceIdEnv: "STRIPE_PRICE_CREDITS_15",
  },
  25: {
    credits: 25,
    name: "25 Cortex credits",
    unitAmount: 2500,
    priceIdEnv: "STRIPE_PRICE_CREDITS_25",
  },
  30: {
    credits: 30,
    name: "30 Cortex credits",
    unitAmount: 3000,
    priceIdEnv: "STRIPE_PRICE_CREDITS_30",
  },
  50: {
    credits: 50,
    name: "50 Cortex credits",
    unitAmount: 5000,
    priceIdEnv: "STRIPE_PRICE_CREDITS_50",
  },
  100: {
    credits: 100,
    name: "100 Cortex credits",
    unitAmount: 10000,
    priceIdEnv: "STRIPE_PRICE_CREDITS_100",
  },
};
