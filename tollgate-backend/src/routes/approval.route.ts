import { Router } from "express";
import { getApprovals, approve, reject } from "../controllers/approval.controller.js";
import { verifyJWT, authorizeRoles } from "../middlewares/auth.middleware.js";

const router = Router();
router.use(verifyJWT, authorizeRoles("admin", "reviewer"));
router.get("/", getApprovals);
router.post("/:id/approve", approve);
router.post("/:id/reject", reject);
export default router;