import { Router } from "express";
import { createRun, getRuns, getRunById, streamRun } from "../controllers/run.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { runLimiter } from "../middlewares/rateLimit.middleware.js";

const router = Router();
router.use(verifyJWT);
router.route("/").get(getRuns).post(runLimiter, createRun);
router.get("/:id", getRunById);
router.get("/:id/stream", streamRun);
export default router;