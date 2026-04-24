import { Router, type IRouter } from "express";
import { eq, sum, gte, desc, and, count } from "drizzle-orm";
import {
  db,
  motorcyclesTable,
  driversTable,
  assignmentsTable,
  paymentsTable,
  expensesTable,
} from "@workspace/db";
import {
  billableDaysBetween,
  startOfMonthUtcString,
  todayUtcDateString,
  isSundayUtc,
} from "../lib/billing";
import { toNumber } from "../lib/serializers";

const router: IRouter = Router();

router.get("/dashboard/summary", async (_req, res): Promise<void> => {
  const motos = await db.select().from(motorcyclesTable);
  const drivers = await db.select().from(driversTable);
  const activeAssignments = await db
    .select()
    .from(assignmentsTable)
    .where(eq(assignmentsTable.active, true));

  const [revAgg] = await db
    .select({ total: sum(paymentsTable.amount).as("total") })
    .from(paymentsTable);
  const totalRevenue = toNumber(revAgg?.total ?? null);

  const [expAgg] = await db
    .select({ total: sum(expensesTable.amount).as("total") })
    .from(expensesTable);
  const totalExpenses = toNumber(expAgg?.total ?? null);

  const monthStart = startOfMonthUtcString();
  const today = todayUtcDateString();

  const [revMonthAgg] = await db
    .select({ total: sum(paymentsTable.amount).as("total") })
    .from(paymentsTable)
    .where(gte(paymentsTable.paymentDate, monthStart));
  const revenueThisMonth = toNumber(revMonthAgg?.total ?? null);

  const [expMonthAgg] = await db
    .select({ total: sum(expensesTable.amount).as("total") })
    .from(expensesTable)
    .where(gte(expensesTable.expenseDate, monthStart));
  const expensesThisMonth = toNumber(expMonthAgg?.total ?? null);

  const [revTodayAgg] = await db
    .select({ total: sum(paymentsTable.amount).as("total") })
    .from(paymentsTable)
    .where(eq(paymentsTable.paymentDate, today));
  const revenueToday = toNumber(revTodayAgg?.total ?? null);

  // Expected today and outstanding balance
  const isSunday = isSundayUtc(today);
  let expectedToday = 0;
  let outstandingBalance = 0;

  for (const a of activeAssignments) {
    const rate = toNumber(a.dailyRate);
    if (!isSunday) {
      expectedToday += rate;
    }
    const billableDays = billableDaysBetween(a.startDate, today);
    const expected = billableDays * rate;
    const [paidAgg] = await db
      .select({ total: sum(paymentsTable.amount).as("total") })
      .from(paymentsTable)
      .where(eq(paymentsTable.assignmentId, a.id));
    const paid = toNumber(paidAgg?.total ?? null);
    outstandingBalance += expected - paid;
  }

  const fleetInvestment = motos.reduce(
    (acc, m) => acc + toNumber(m.purchasePrice),
    0,
  );

  res.json({
    totalMotorcycles: motos.length,
    availableMotorcycles: motos.filter((m) => m.status === "available").length,
    assignedMotorcycles: motos.filter((m) => m.status === "assigned").length,
    maintenanceMotorcycles: motos.filter((m) => m.status === "maintenance")
      .length,
    totalDrivers: drivers.length,
    activeDrivers: drivers.filter((d) => d.status === "active").length,
    activeAssignments: activeAssignments.length,
    fleetInvestment,
    totalRevenue,
    totalExpenses,
    netProfit: totalRevenue - totalExpenses,
    revenueThisMonth,
    expensesThisMonth,
    revenueToday,
    expectedToday,
    outstandingBalance,
  });
});

router.get("/dashboard/today", async (_req, res): Promise<void> => {
  const today = todayUtcDateString();
  const isSunday = isSundayUtc(today);

  const rows = await db
    .select({
      a: assignmentsTable,
      driverFirst: driversTable.firstName,
      driverLast: driversTable.lastName,
      motoPlate: motorcyclesTable.plateNumber,
    })
    .from(assignmentsTable)
    .leftJoin(driversTable, eq(driversTable.id, assignmentsTable.driverId))
    .leftJoin(
      motorcyclesTable,
      eq(motorcyclesTable.id, assignmentsTable.motorcycleId),
    )
    .where(eq(assignmentsTable.active, true))
    .orderBy(driversTable.firstName);

  const out = await Promise.all(
    rows.map(async (r) => {
      const rate = toNumber(r.a.dailyRate);
      const expected = isSunday ? 0 : rate;
      const [paidAgg] = await db
        .select({ total: sum(paymentsTable.amount).as("total") })
        .from(paymentsTable)
        .where(
          and(
            eq(paymentsTable.assignmentId, r.a.id),
            eq(paymentsTable.paymentDate, today),
          ),
        );
      const collected = toNumber(paidAgg?.total ?? null);
      return {
        assignmentId: r.a.id,
        driverId: r.a.driverId,
        driverName:
          `${r.driverFirst ?? ""} ${r.driverLast ?? ""}`.trim() || "—",
        motorcyclePlate: r.motoPlate ?? "",
        expected,
        collected,
        balance: expected - collected,
        paid: collected >= expected && expected > 0,
      };
    }),
  );

  res.json(out);
});

router.get("/dashboard/revenue-trend", async (_req, res): Promise<void> => {
  const today = new Date();
  const days: { date: string; revenue: number; expenses: number }[] = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(
      Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - i),
    );
    const ds = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
    days.push({ date: ds, revenue: 0, expenses: 0 });
  }

  const fromDate = days[0]!.date;

  const revRows = await db
    .select({ date: paymentsTable.paymentDate, amount: paymentsTable.amount })
    .from(paymentsTable)
    .where(gte(paymentsTable.paymentDate, fromDate));
  for (const r of revRows) {
    const ds =
      typeof r.date === "string" ? r.date.slice(0, 10) : (r.date as Date).toISOString().slice(0, 10);
    const slot = days.find((d) => d.date === ds);
    if (slot) slot.revenue += toNumber(r.amount);
  }

  const expRows = await db
    .select({ date: expensesTable.expenseDate, amount: expensesTable.amount })
    .from(expensesTable)
    .where(gte(expensesTable.expenseDate, fromDate));
  for (const r of expRows) {
    const ds =
      typeof r.date === "string" ? r.date.slice(0, 10) : (r.date as Date).toISOString().slice(0, 10);
    const slot = days.find((d) => d.date === ds);
    if (slot) slot.expenses += toNumber(r.amount);
  }

  res.json(days);
});

router.get("/dashboard/recent-activity", async (_req, res): Promise<void> => {
  const recentPayments = await db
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
    .orderBy(desc(paymentsTable.createdAt))
    .limit(15);

  const recentExpenses = await db
    .select({ e: expensesTable, motoPlate: motorcyclesTable.plateNumber })
    .from(expensesTable)
    .leftJoin(
      motorcyclesTable,
      eq(motorcyclesTable.id, expensesTable.motorcycleId),
    )
    .orderBy(desc(expensesTable.createdAt))
    .limit(15);

  const recentAssignments = await db
    .select({
      a: assignmentsTable,
      driverFirst: driversTable.firstName,
      driverLast: driversTable.lastName,
      motoPlate: motorcyclesTable.plateNumber,
    })
    .from(assignmentsTable)
    .leftJoin(driversTable, eq(driversTable.id, assignmentsTable.driverId))
    .leftJoin(
      motorcyclesTable,
      eq(motorcyclesTable.id, assignmentsTable.motorcycleId),
    )
    .orderBy(desc(assignmentsTable.createdAt))
    .limit(15);

  type Item = {
    id: string;
    type: "payment" | "expense" | "assignment_start" | "assignment_end";
    timestamp: string;
    title: string;
    subtitle: string;
    amount: number | null;
  };

  const items: Item[] = [];

  for (const r of recentPayments) {
    items.push({
      id: `payment-${r.p.id}`,
      type: "payment",
      timestamp: r.p.createdAt.toISOString(),
      title: `Paiement reçu de ${r.driverFirst ?? ""} ${r.driverLast ?? ""}`.trim(),
      subtitle: r.motoPlate ? `Moto ${r.motoPlate}` : "Paiement",
      amount: toNumber(r.p.amount),
    });
  }

  for (const r of recentExpenses) {
    items.push({
      id: `expense-${r.e.id}`,
      type: "expense",
      timestamp: r.e.createdAt.toISOString(),
      title: `Dépense — ${r.e.description}`,
      subtitle: r.motoPlate
        ? `Moto ${r.motoPlate} · ${r.e.category}`
        : `${r.e.category}`,
      amount: -toNumber(r.e.amount),
    });
  }

  for (const r of recentAssignments) {
    items.push({
      id: `assignment-start-${r.a.id}`,
      type: "assignment_start",
      timestamp: r.a.createdAt.toISOString(),
      title: `Attribution — ${r.driverFirst ?? ""} ${r.driverLast ?? ""}`.trim(),
      subtitle: r.motoPlate ? `Moto ${r.motoPlate}` : "Attribution",
      amount: null,
    });
    if (!r.a.active && r.a.endDate) {
      items.push({
        id: `assignment-end-${r.a.id}`,
        type: "assignment_end",
        timestamp: r.a.createdAt.toISOString(),
        title: `Fin d'attribution — ${r.driverFirst ?? ""} ${r.driverLast ?? ""}`.trim(),
        subtitle: r.motoPlate ? `Moto ${r.motoPlate}` : "Fin",
        amount: null,
      });
    }
  }

  items.sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1));

  res.json(items.slice(0, 25));
});

router.get("/dashboard/top-drivers", async (_req, res): Promise<void> => {
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);

  const rows = await db
    .select({
      driverId: paymentsTable.driverId,
      total: sum(paymentsTable.amount).as("total"),
      paymentCount: count(paymentsTable.id).as("payment_count"),
    })
    .from(paymentsTable)
    .where(gte(paymentsTable.paymentDate, since))
    .groupBy(paymentsTable.driverId);

  const out: unknown[] = [];
  for (const r of rows) {
    const [driver] = await db
      .select()
      .from(driversTable)
      .where(eq(driversTable.id, r.driverId));
    if (!driver) continue;

    const [activeA] = await db
      .select({ plate: motorcyclesTable.plateNumber })
      .from(assignmentsTable)
      .leftJoin(
        motorcyclesTable,
        eq(motorcyclesTable.id, assignmentsTable.motorcycleId),
      )
      .where(
        and(
          eq(assignmentsTable.driverId, driver.id),
          eq(assignmentsTable.active, true),
        ),
      );

    out.push({
      driverId: driver.id,
      driverName: `${driver.firstName} ${driver.lastName}`,
      motorcyclePlate: activeA?.plate ?? null,
      totalPaid: toNumber(r.total ?? null),
      paymentCount: Number(r.paymentCount ?? 0),
    });
  }

  out.sort((a: any, b: any) => b.totalPaid - a.totalPaid);
  res.json(out.slice(0, 10));
});

export default router;
