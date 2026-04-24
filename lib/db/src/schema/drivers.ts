import {
  pgTable,
  serial,
  text,
  date,
  timestamp,
  pgEnum,
} from "drizzle-orm/pg-core";

export const driverStatusEnum = pgEnum("driver_status", ["active", "inactive"]);

export const driversTable = pgTable("drivers", {
  id: serial("id").primaryKey(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  phone: text("phone").notNull(),
  address: text("address"),
  licenseNumber: text("license_number"),
  nationalId: text("national_id"),
  photoUrl: text("photo_url"),
  hireDate: date("hire_date").notNull(),
  status: driverStatusEnum("status").notNull().default("active"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type Driver = typeof driversTable.$inferSelect;
export type InsertDriver = typeof driversTable.$inferInsert;
