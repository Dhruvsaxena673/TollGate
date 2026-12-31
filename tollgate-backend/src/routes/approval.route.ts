import { Router } from "express";
import { getApprovals, approve, reject, streamApprovals } from "../controllers/approval.controller.js";
import { verifyJWT, authorizeRoles } from "../middlewares/auth.middleware.js";

const router = Router();
router.use(verifyJWT, authorizeRoles("admin", "reviewer"));
router.get("/", getApprovals);
router.post("/:id/approve", approve);
router.post("/:id/reject", reject);
router.get("/stream", streamApprovals);
export default router;