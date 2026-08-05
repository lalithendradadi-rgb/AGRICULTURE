import { Router, type IRouter } from "express";
import { requireAuth } from "@clerk/express";
import healthRouter from "./health";
import agriwiseRouter from "./agriwise";

const router: IRouter = Router();

router.use(healthRouter);
router.use(requireAuth(), agriwiseRouter);

export default router;
