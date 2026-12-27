import { Router } from "express";
import { createRun, getRuns, getRunById } from "../controllers/run.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();
router.use(verifyJWT);
router.route("/").get(getRuns).post(createRun);
router.get("/:id", getRunById);
export default router;