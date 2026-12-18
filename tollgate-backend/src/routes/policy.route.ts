import { Router } from "express";
import { createPolicy, getPolicies, updatePolicy, deletePolicy } from "../controllers/policy.controller.js";
import { verifyJWT, authorizeRoles } from "../middlewares/auth.middleware.js";

const router = Router();
router.use(verifyJWT);
router.route("/").get(getPolicies).post(authorizeRoles("admin"), createPolicy);
router
  .route("/:id")
  .patch(authorizeRoles("admin"), updatePolicy)
  .delete(authorizeRoles("admin"), deletePolicy);
export default router;