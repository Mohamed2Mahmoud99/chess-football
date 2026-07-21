import { Router, type IRouter } from "express";
import healthRouter from "./health";
import { roomsRouter } from "./rooms";
import stripeRouter from "./stripe";
import paymobRouter from "./paymob";
import privacyRouter from "./privacy";

const router: IRouter = Router();

router.use(healthRouter);
router.use(roomsRouter);
router.use(stripeRouter);
router.use(paymobRouter);
router.use(privacyRouter);

export default router;
