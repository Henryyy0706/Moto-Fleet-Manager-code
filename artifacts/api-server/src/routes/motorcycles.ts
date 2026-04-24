import { Router, type IRouter } from "express";
import { eq, and, sum, desc } from "drizzle-orm";
import {
  db,
  motorcyclesTable,
  assignmentsTable,
  driversTable,
  paymentsTable,
  expensesTable,
} from "@workspace/db";
import {
  CreateMotorcycleBody,
  UpdateMotorcycleBody,
  GetMotorcycleParams,
  UpdateMotorcycleParams,
  DeleteMotorcycleParams,
} from "@workspace/api-zod";
import {
  serializeMotorcycle,
  serializeAssignment,
  toNumber,
  dateOnly,
} from "../lib/serializers";
import { billableDaysBetween, todayUtcDateString } from "../lib/billing";

const router: IRouter = Router();

router.get("/motorcycles", async (_req, res): Promise<void> => {
  const rows = await db
    .select()
    .from(motorcyclesTable)
    .orderBy(desc(motorcyclesTable.createdAt));
  res.json(rows.map(serializeMotorcycle));
});

router.post("/motorcycles", async (req, res): Promise<void> => {
  const parsed = CreateMotorcycleBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [row] = await db
    .insert(motorcyclesTable)
    .values({
      brand: parsed.data.brand,
      model: parsed.data.model,
      year: parsed.data.year ?? null,
      plateNumber: parsed.data.plateNumber,
      color: parsed.data.color ?? null,
      vin: parsed.data.vin ?? null,
      purchasePrice: String(parsed.data.purchasePrice),
      purchaseDate: dateOnly(parsed.data.purchaseDate),
      mileage: parsed.data.mileage ?? null,
      photoUrl: parsed.data.photoUrl ?? null,
      status: parsed.data.status,
      notes: parsed.data.notes ?? null,
    })
    .returning();
  res.status(201).json(serializeMotorcycle(row!));
});

router.get("/motorcycles/:id", async (req, res): Promise<void> => {
  const params = GetMotorcycleParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const id = params.data.id;
  const [moto] = await db
    .select()
    .from(motorcyclesTable)
    .where(eq(motorcyclesTable.id, id));
  if (!moto) {
    res.status(404).json({ error: "Moto introuvable" });
    return;
  }

  const [activeAssignment] = await db
    .select()
    .from(assignmentsTable)
    .where(
      and(
        eq(assignmentsTable.motorcycleId, id),
        eq(assignmentsTable.active, true),
      ),
    );

  let currentAssignment:
    | (ReturnType<typeof serializeAssignment> & Record<string, unknown>)
    | null = null;

  if (activeAssignment) {
    const [driver] = await db
      .select()
      .from(driversTable)
      .where(eq(driversTable.id, activeAssignment.driverId));

    const [paidAgg] = await db
      .select({ total: sum(paymentsTable.amount).as("total") })
      .from(paymentsTable)
      .where(eq(paymentsTable.assignmentId, activeAssignment.id));

    const totalPaid = toNumber(paidAgg?.total ?? null);
    const today = todayUtcDateString();
    const billableDays = billableDaysBetween(
      activeAssignment.startDate,
      today,
    );
    const expectedToDate = billableDays * toNumber(activeAssignment.dailyRate);

    currentAssignment = {
      ...serializeAssignment(activeAssignment),
      driverName: driver ? `${driver.firstName} ${driver.lastName}` : "",
      motorcyclePlate: moto.plateNumber,
      motorcycleLabel: `${moto.brand} ${moto.model}${moto.year ? ` (${moto.year})` : ""}`,
      totalPaid,
      expectedToDate,
      balance: expectedToDate - totalPaid,
    };
  }

  const [revAgg] = await db
    .select({ total: sum(paymentsTable.amount).as("total") })
    .from(paymentsTable)
    .where(eq(paymentsTable.motorcycleId, id));
  const totalRevenue = toNumber(revAgg?.total ?? null);

  const [expAgg] = await db
    .select({ total: sum(expensesTable.amount).as("total") })
    .from(expensesTable)
    .where(eq(expensesTable.motorcycleId, id));
  const totalExpenses = toNumber(expAgg?.total ?? null);

  res.json({
    ...serializeMotorcycle(moto),
    currentAssignment,
    totalRevenue,
    totalExpenses,
  });
});

router.patch("/motorcycles/:id", async (req, res): Promise<void> => {
  const params = UpdateMotorcycleParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateMotorcycleBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const updates: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(parsed.data)) {
    if (v === undefined) continue;
    if (k === "purchasePrice" && typeof v === "number") {
      updates[k] = String(v);
    } else if (k === "purchaseDate" && v instanceof Date) {
      updates[k] = dateOnly(v);
    } else {
      updates[k] = v;
    }
  }

  const [row] = await db
    .update(motorcyclesTable)
    .set(updates)
    .where(eq(motorcyclesTable.id, params.data.id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Moto introuvable" });
    return;
  }
  res.json(serializeMotorcycle(row));
});

router.delete("/motorcycles/:id", async (req, res): Promise<void> => {
  const params = DeleteMotorcycleParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [row] = await db
    .delete(motorcyclesTable)
    .where(eq(motorcyclesTable.id, params.data.id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Moto introuvable" });
    return;
  }
  res.sendStatus(204);
});

export default router;
