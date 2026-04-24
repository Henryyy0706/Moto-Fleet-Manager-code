import {
  pgTable,
  serial,
  text,
  date,
  timestamp,
  integer,
  numeric,
  pgEnum,
} from "drizzle-orm/pg-core";

export const motorcycleStatusEnum = pgEnum("motorcycle_status", [
  "available",
  "assigned",
  "maintenance",
  "sold",
]);

export const motorcyclesTable = pgTable("motorcycles", {
  id: serial("id").primaryKey(),
  brand: text("brand").notNull(),
  model: text("model").notNull(),
  year: integer("year"),
  plateNumber: text("plate_number").notNull(),
  color: text("color"),
  vin: text("vin"),
  purchasePrice: numeric("purchase_price", { precision: 14, scale: 2 })
    .notNull()
    .default("0"),
  purchaseDate: date("purchase_date").notNull(),
  mileage: integer("mileage"),
  photoUrl: text("photo_url"),
  status: motorcycleStatusEnum("status").notNull().default("available"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type Motorcycle = typeof motorcyclesTable.$inferSelect;
export type InsertMotorcycle = typeof motorcyclesTable.$inferInsert;
