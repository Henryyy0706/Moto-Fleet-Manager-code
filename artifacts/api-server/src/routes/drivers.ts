import { Router, type IRouter } from "express";
import { eq, and, sum, desc } from "drizzle-orm";
import {
  db,
  driversTable,
  assignmentsTable,
  motorcyclesTable,
  paymentsTable,
} from "@workspace/db";
import {
  CreateDriverBody,
  UpdateDriverBody,
  GetDriverParams,
  UpdateDriverParams,
  DeleteDriverParams,
} from "@workspace/api-zod";
import {
  serializeDriver,
  serializeAssignment,
  toNumber,
  dateOnly,
} from "../lib/serializers";
import { billableDaysBetween, todayUtcDateString } from "../lib/billing";

const router: IRouter = Router();

router.get("/drivers", async (_req, res): Promise<void> => {
  const rows = await db
    .select()
    .from(driversTable)
    .orderBy(desc(driversTable.createdAt));
  res.json(rows.map(serializeDriver));
});

router.post("/drivers", async (req, res): Promise<void> => {
  const parsed = CreateDriverBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [row] = await db
    .insert(driversTable)
    .values({
      firstName: parsed.data.firstName,
      lastName: parsed.data.lastName,
      phone: parsed.data.phone,
      address: parsed.data.address ?? null,
      licenseNumber: parsed.data.licenseNumber ?? null,
      nationalId: parsed.data.nationalId ?? null,
      photoUrl: parsed.data.photoUrl ?? null,
      hireDate: dateOnly(parsed.data.hireDate),
      status: parsed.data.status,
      notes: parsed.data.notes ?? null,
    })
    .returning();
  res.status(201).json(serializeDriver(row!));
});

router.get("/drivers/:id", async (req, res): Promise<void> => {
  const params = GetDriverParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const id = params.data.id;
  const [driver] = await db
    .select()
    .from(driversTable)
    .where(eq(driversTable.id, id));
  if (!driver) {
    res.status(404).json({ error: "Chauffeur introuvable" });
    return;
  }

  const [activeAssignment] = await db
    .select()
    .from(assignmentsTable)
    .where(
      and(eq(assignmentsTable.driverId, id), eq(assignmentsTable.active, true)),
    );

  let currentAssignment: ReturnType<typeof serializeAssignment> &
    Record<string, unknown> | null = null;
  let balance = 0;

  if (activeAssignment) {
    const [moto] = await db
      .select()
      .from(motorcyclesTable)
      .where(eq(motorcyclesTable.id, activeAssignment.motorcycleId));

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
    balance = expectedToDate - totalPaid;

    const motoLabel = moto
      ? `${moto.brand} ${moto.model}${moto.year ? ` (${moto.year})` : ""}`
      : "";
    const motoPlate = moto?.plateNumber ?? "";

    currentAssignment = {
      ...serializeAssignment(activeAssignment),
      driverName: `${driver.firstName} ${driver.lastName}`,
      motorcyclePlate: motoPlate,
      motorcycleLabel: motoLabel,
      totalPaid,
      expectedToDate,
      balance,
    };
  }

  const [allPaidAgg] = await db
    .select({ total: sum(paymentsTable.amount).as("total") })
    .from(paymentsTable)
    .where(eq(paymentsTable.driverId, id));
  const totalPaid = toNumber(allPaidAgg?.total ?? null);

  res.json({
    ...serializeDriver(driver),
    currentAssignment,
    balance,
    totalPaid,
  });
});

router.patch("/drivers/:id", async (req, res): Promise<void> => {
  const params = UpdateDriverParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateDriverBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const updates: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(parsed.data)) {
    if (v === undefined) continue;
    if (k === "hireDate" && v instanceof Date) {
      updates[k] = dateOnly(v);
    } else {
      updates[k] = v;
    }
  }

  const [row] = await db
    .update(driversTable)
    .set(updates)
    .where(eq(driversTable.id, params.data.id))
    .returning();

  if (!row) {
    res.status(404).json({ error: "Chauffeur introuvable" });
    return;
  }
  res.json(serializeDriver(row));
});

router.delete("/drivers/:id", async (req, res): Promise<void> => {
  const params = DeleteDriverParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [row] = await db
    .delete(driversTable)
    .where(eq(driversTable.id, params.data.id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Chauffeur introuvable" });
    return;
  }
  res.sendStatus(204);
});

export default router;
