import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, expensesTable, motorcyclesTable } from "@workspace/db";
import {
  CreateExpenseBody,
  DeleteExpenseParams,
} from "@workspace/api-zod";
import { serializeExpense, dateOnly } from "../lib/serializers";

const router: IRouter = Router();

router.get("/expenses", async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      e: expensesTable,
      motoBrand: motorcyclesTable.brand,
      motoModel: motorcyclesTable.model,
      motoYear: motorcyclesTable.year,
      motoPlate: motorcyclesTable.plateNumber,
    })
    .from(expensesTable)
    .leftJoin(
      motorcyclesTable,
      eq(motorcyclesTable.id, expensesTable.motorcycleId),
    )
    .orderBy(desc(expensesTable.expenseDate), desc(expensesTable.createdAt));

  res.json(
    rows.map((r) => ({
      ...serializeExpense(r.e),
      motorcyclePlate: r.motoPlate ?? null,
      motorcycleLabel: r.motoBrand
        ? `${r.motoBrand} ${r.motoModel ?? ""}${r.motoYear ? ` (${r.motoYear})` : ""}`.trim()
        : null,
    })),
  );
});

router.post("/expenses", async (req, res): Promise<void> => {
  const parsed = CreateExpenseBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [row] = await db
    .insert(expensesTable)
    .values({
      motorcycleId: parsed.data.motorcycleId ?? null,
      category: parsed.data.category,
      expenseDate: dateOnly(parsed.data.expenseDate),
      amount: String(parsed.data.amount),
      description: parsed.data.description,
    })
    .returning();

  res.status(201).json(serializeExpense(row!));
});

router.delete("/expenses/:id", async (req, res): Promise<void> => {
  const params = DeleteExpenseParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [row] = await db
    .delete(expensesTable)
    .where(eq(expensesTable.id, params.data.id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Dépense introuvable" });
    return;
  }
  res.sendStatus(204);
});

export default router;
