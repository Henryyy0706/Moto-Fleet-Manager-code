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
import { assignmentsTable } from "./assignments";
import { driversTable } from "./drivers";
import { motorcyclesTable } from "./motorcycles";

export const paymentMethodEnum = pgEnum("payment_method", [
  "cash",
  "moncash",
  "natcash",
  "bank",
  "other",
]);

export const paymentsTable = pgTable("payments", {
  id: serial("id").primaryKey(),
  assignmentId: integer("assignment_id")
    .notNull()
    .references(() => assignmentsTable.id, { onDelete: "cascade" }),
  driverId: integer("driver_id")
    .notNull()
    .references(() => driversTable.id, { onDelete: "cascade" }),
  motorcycleId: integer("motorcycle_id")
    .notNull()
    .references(() => motorcyclesTable.id, { onDelete: "cascade" }),
  paymentDate: date("payment_date").notNull(),
  amount: numeric("amount", { precision: 14, scale: 2 }).notNull(),
  method: paymentMethodEnum("method").notNull().default("cash"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type Payment = typeof paymentsTable.$inferSelect;
export type InsertPayment = typeof paymentsTable.$inferInsert;
