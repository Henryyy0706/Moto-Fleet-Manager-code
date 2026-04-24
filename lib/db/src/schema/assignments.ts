import {
  pgTable,
  serial,
  date,
  timestamp,
  integer,
  numeric,
  boolean,
  text,
} from "drizzle-orm/pg-core";
import { driversTable } from "./drivers";
import { motorcyclesTable } from "./motorcycles";

export const assignmentsTable = pgTable("assignments", {
  id: serial("id").primaryKey(),
  driverId: integer("driver_id")
    .notNull()
    .references(() => driversTable.id, { onDelete: "cascade" }),
  motorcycleId: integer("motorcycle_id")
    .notNull()
    .references(() => motorcyclesTable.id, { onDelete: "cascade" }),
  startDate: date("start_date").notNull(),
  endDate: date("end_date"),
  dailyRate: numeric("daily_rate", { precision: 14, scale: 2 })
    .notNull()
    .default("1000"),
  active: boolean("active").notNull().default(true),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type Assignment = typeof assignmentsTable.$inferSelect;
export type InsertAssignment = typeof assignmentsTable.$inferInsert;
