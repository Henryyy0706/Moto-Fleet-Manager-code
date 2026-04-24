import { Router, type IRouter } from "express";
import { eq, and, sum, desc } from "drizzle-orm";
import {
  db,
  assignmentsTable,
  driversTable,
  motorcyclesTable,
  paymentsTable,
} from "@workspace/db";
import {
  CreateAssignmentBody,
  EndAssignmentParams,
  EndAssignmentBody,
} from "@workspace/api-zod";
import { serializeAssignment, toNumber, dateOnly } from "../lib/serializers";
import { billableDaysBetween, todayUtcDateString } from "../lib/billing";

const router: IRouter = Router();

router.get("/assignments", async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      a: assignmentsTable,
      driverFirst: driversTable.firstName,
      driverLast: driversTable.lastName,
      motoBrand: motorcyclesTable.brand,
      motoModel: motorcyclesTable.model,
      motoYear: motorcyclesTable.year,
      motoPlate: motorcyclesTable.plateNumber,
    })
    .from(assignmentsTable)
    .leftJoin(driversTable, eq(driversTable.id, assignmentsTable.driverId))
    .leftJoin(
      motorcyclesTable,
      eq(motorcyclesTable.id, assignmentsTable.motorcycleId),
    )
    .orderBy(desc(assignmentsTable.active), desc(assignmentsTable.startDate));

  const today = todayUtcDateString();
  const out: unknown[] = [];

  for (const r of rows) {
    const a = r.a;
    const [paidAgg] = await db
      .select({ total: sum(paymentsTable.amount).as("total") })
      .from(paymentsTable)
      .where(eq(paymentsTable.assignmentId, a.id));
    const totalPaid = toNumber(paidAgg?.total ?? null);

    const upTo = a.active ? today : (a.endDate ?? today);
    const billableDays = billableDaysBetween(a.startDate, upTo);
    const expectedToDate = billableDays * toNumber(a.dailyRate);

    out.push({
      ...serializeAssignment(a),
      driverName: `${r.driverFirst ?? ""} ${r.driverLast ?? ""}`.trim(),
      motorcyclePlate: r.motoPlate ?? "",
      motorcycleLabel: r.motoBrand
        ? `${r.motoBrand} ${r.motoModel ?? ""}${r.motoYear ? ` (${r.motoYear})` : ""}`.trim()
        : "",
      totalPaid,
      expectedToDate,
      balance: expectedToDate - totalPaid,
    });
  }

  res.json(out);
});

router.post("/assignments", async (req, res): Promise<void> => {
  const parsed = CreateAssignmentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  // Verify driver exists and not already active
  const [activeForDriver] = await db
    .select()
    .from(assignmentsTable)
    .where(
      and(
        eq(assignmentsTable.driverId, parsed.data.driverId),
        eq(assignmentsTable.active, true),
      ),
    );
  if (activeForDriver) {
    res
      .status(400)
      .json({ error: "Ce chauffeur a déjà une moto attribuée" });
    return;
  }

  const [activeForMoto] = await db
    .select()
    .from(assignmentsTable)
    .where(
      and(
        eq(assignmentsTable.motorcycleId, parsed.data.motorcycleId),
        eq(assignmentsTable.active, true),
      ),
    );
  if (activeForMoto) {
    res.status(400).json({ error: "Cette moto est déjà attribuée" });
    return;
  }

  const [row] = await db
    .insert(assignmentsTable)
    .values({
      driverId: parsed.data.driverId,
      motorcycleId: parsed.data.motorcycleId,
      startDate: dateOnly(parsed.data.startDate),
      dailyRate: String(parsed.data.dailyRate),
      notes: parsed.data.notes ?? null,
      active: true,
    })
    .returning();

  // Update motorcycle status to assigned
  await db
    .update(motorcyclesTable)
    .set({ status: "assigned" })
    .where(eq(motorcyclesTable.id, parsed.data.motorcycleId));

  res.status(201).json(serializeAssignment(row!));
});

router.post("/assignments/:id/end", async (req, res): Promise<void> => {
  const params = EndAssignmentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = EndAssignmentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [existing] = await db
    .select()
    .from(assignmentsTable)
    .where(eq(assignmentsTable.id, params.data.id));
  if (!existing) {
    res.status(404).json({ error: "Attribution introuvable" });
    return;
  }

  const [row] = await db
    .update(assignmentsTable)
    .set({
      active: false,
      endDate: dateOnly(parsed.data.endDate),
      notes: parsed.data.notes ?? existing.notes,
    })
    .where(eq(assignmentsTable.id, params.data.id))
    .returning();

  // Free up the motorcycle
  await db
    .update(motorcyclesTable)
    .set({ status: "available" })
    .where(eq(motorcyclesTable.id, existing.motorcycleId));

  res.json(serializeAssignment(row!));
});

export default router;
