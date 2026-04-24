import { Router, type IRouter } from "express";
import { eq, and, gte, lte, desc } from "drizzle-orm";
import {
  db,
  paymentsTable,
  assignmentsTable,
  driversTable,
  motorcyclesTable,
} from "@workspace/db";
import {
  CreatePaymentBody,
  DeletePaymentParams,
  ListPaymentsQueryParams,
} from "@workspace/api-zod";
import { serializePayment, dateOnly } from "../lib/serializers";

const router: IRouter = Router();

router.get("/payments", async (req, res): Promise<void> => {
  const parsed = ListPaymentsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const conditions = [] as ReturnType<typeof eq>[];
  if (parsed.data.driverId !== undefined) {
    conditions.push(eq(paymentsTable.driverId, parsed.data.driverId));
  }
  if (parsed.data.from) {
    conditions.push(gte(paymentsTable.paymentDate, dateOnly(parsed.data.from)));
  }
  if (parsed.data.to) {
    conditions.push(lte(paymentsTable.paymentDate, dateOnly(parsed.data.to)));
  }

  const baseQuery = db
    .select({
      p: paymentsTable,
      driverFirst: driversTable.firstName,
      driverLast: driversTable.lastName,
      motoPlate: motorcyclesTable.plateNumber,
    })
    .from(paymentsTable)
    .leftJoin(driversTable, eq(driversTable.id, paymentsTable.driverId))
    .leftJoin(
      motorcyclesTable,
      eq(motorcyclesTable.id, paymentsTable.motorcycleId),
    )
    .orderBy(desc(paymentsTable.paymentDate), desc(paymentsTable.createdAt));

  const rows =
    conditions.length > 0
      ? await baseQuery.where(and(...conditions))
      : await baseQuery;

  res.json(
    rows.map((r) => ({
      ...serializePayment(r.p),
      driverName: `${r.driverFirst ?? ""} ${r.driverLast ?? ""}`.trim(),
      motorcyclePlate: r.motoPlate ?? "",
    })),
  );
});

router.post("/payments", async (req, res): Promise<void> => {
  const parsed = CreatePaymentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [assignment] = await db
    .select()
    .from(assignmentsTable)
    .where(eq(assignmentsTable.id, parsed.data.assignmentId));
  if (!assignment) {
    res.status(400).json({ error: "Attribution introuvable" });
    return;
  }

  const [row] = await db
    .insert(paymentsTable)
    .values({
      assignmentId: assignment.id,
      driverId: assignment.driverId,
      motorcycleId: assignment.motorcycleId,
      paymentDate: dateOnly(parsed.data.paymentDate),
      amount: String(parsed.data.amount),
      method: parsed.data.method,
      notes: parsed.data.notes ?? null,
    })
    .returning();

  res.status(201).json(serializePayment(row!));
});

router.delete("/payments/:id", async (req, res): Promise<void> => {
  const params = DeletePaymentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [row] = await db
    .delete(paymentsTable)
    .where(eq(paymentsTable.id, params.data.id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Paiement introuvable" });
    return;
  }
  res.sendStatus(204);
});

export default router;
