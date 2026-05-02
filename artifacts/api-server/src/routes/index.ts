import { Router, type IRouter } from "express";
import healthRouter from "./health";
import blendsRouter from "./blends";

const router: IRouter = Router();

router.use(healthRouter);
router.use(blendsRouter);

export default router;
