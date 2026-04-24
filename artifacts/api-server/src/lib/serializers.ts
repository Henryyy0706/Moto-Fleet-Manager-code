import type {
  Driver,
  Motorcycle,
  Assignment,
  Payment,
  Expense,
} from "@workspace/db";

const toNumber = (v: string | number | null | undefined): number => {
  if (v == null) return 0;
  if (typeof v === "number") return v;
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

const dateOnly = (v: Date | string): string => {
  if (typeof v === "string") return v.slice(0, 10);
  return `${v.getUTCFullYear()}-${String(v.getUTCMonth() + 1).padStart(2, "0")}-${String(v.getUTCDate()).padStart(2, "0")}`;
};

const dateTimeIso = (v: Date | string): string => {
  if (typeof v === "string") return v;
  return v.toISOString();
};

export const serializeDriver = (d: Driver) => ({
  id: d.id,
  firstName: d.firstName,
  lastName: d.lastName,
  phone: d.phone,
  address: d.address ?? null,
  licenseNumber: d.licenseNumber ?? null,
  nationalId: d.nationalId ?? null,
  photoUrl: d.photoUrl ?? null,
  hireDate: dateOnly(d.hireDate),
  status: d.status,
  notes: d.notes ?? null,
  createdAt: dateTimeIso(d.createdAt),
});

export const serializeMotorcycle = (m: Motorcycle) => ({
  id: m.id,
  brand: m.brand,
  model: m.model,
  year: m.year ?? null,
  plateNumber: m.plateNumber,
  color: m.color ?? null,
  vin: m.vin ?? null,
  purchasePrice: toNumber(m.purchasePrice),
  purchaseDate: dateOnly(m.purchaseDate),
  mileage: m.mileage ?? null,
  photoUrl: m.photoUrl ?? null,
  status: m.status,
  notes: m.notes ?? null,
  createdAt: dateTimeIso(m.createdAt),
});

export const serializeAssignment = (a: Assignment) => ({
  id: a.id,
  driverId: a.driverId,
  motorcycleId: a.motorcycleId,
  startDate: dateOnly(a.startDate),
  endDate: a.endDate ? dateOnly(a.endDate) : null,
  dailyRate: toNumber(a.dailyRate),
  active: a.active,
  notes: a.notes ?? null,
  createdAt: dateTimeIso(a.createdAt),
});

export const serializePayment = (p: Payment) => ({
  id: p.id,
  assignmentId: p.assignmentId,
  driverId: p.driverId,
  motorcycleId: p.motorcycleId,
  paymentDate: dateOnly(p.paymentDate),
  amount: toNumber(p.amount),
  method: p.method,
  notes: p.notes ?? null,
  createdAt: dateTimeIso(p.createdAt),
});

export const serializeExpense = (e: Expense) => ({
  id: e.id,
  motorcycleId: e.motorcycleId ?? null,
  category: e.category,
  expenseDate: dateOnly(e.expenseDate),
  amount: toNumber(e.amount),
  description: e.description,
  createdAt: dateTimeIso(e.createdAt),
});

export { toNumber, dateOnly, dateTimeIso };
