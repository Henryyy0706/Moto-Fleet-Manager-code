import {
  pgTable,
  serial,
  date,
  timestamp,
  integer,
  numeric,
  text,
  pgEnum,
} from "drizzle-orm/pg-core";
import { motorcyclesTable } from "./motorcycles";

export const expenseCategoryEnum = pgEnum("expense_category", [
  "maintenance",
  "fuel",
  "parts",
  "insurance",
  "registration",
  "repair",
  "other",
]);

export const expensesTable = pgTable("expenses", {
  id: serial("id").primaryKey(),
  motorcycleId: integer("motorcycle_id").references(() => motorcyclesTable.id, {
    onDelete: "set null",
  }),
  category: expenseCategoryEnum("category").notNull(),
  expenseDate: date("expense_date").notNull(),
  amount: numeric("amount", { precision: 14, scale: 2 }).notNull(),
  description: text("description").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type Expense = typeof expensesTable.$inferSelect;
export type InsertExpense = typeof expensesTable.$inferInsert;
