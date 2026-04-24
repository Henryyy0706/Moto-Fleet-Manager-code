import { Router, type IRouter } from "express";
import healthRouter from "./health";
import driversRouter from "./drivers";
import motorcyclesRouter from "./motorcycles";
import assignmentsRouter from "./assignments";
import paymentsRouter from "./payments";
import expensesRouter from "./expenses";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(driversRouter);
router.use(motorcyclesRouter);
router.use(assignmentsRouter);
router.use(paymentsRouter);
router.use(expensesRouter);
router.use(dashboardRouter);

export default router;
