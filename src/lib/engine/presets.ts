import research from "../../../data/akshara-order/research-order.json";
import ap from "../../../data/akshara-order/ap-textbook-order.json";
import seed from "../../../data/wordbank/seed.json";
import type { AksharaOrder, WordBank } from "./types";

export const researchOrder = research as AksharaOrder;
/** The order of letters in the Class 1 textbook; see its `status` field. */
export const apTextbookOrder = ap as AksharaOrder;
export const seedWordBank = seed as WordBank;

export const PRESETS: Record<string, AksharaOrder> = {
  [researchOrder.id]: researchOrder,
  [apTextbookOrder.id]: apTextbookOrder,
};
