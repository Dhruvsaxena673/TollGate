import { Router } from "express";
import {
  createAgent, getAgents, getAgentById, updateAgent, deleteAgent,
} from "../controllers/agent.controller.js";
import { verifyJWT, authorizeRoles } from "../middlewares/auth.middleware.js";

const router = Router();
router.use(verifyJWT);
router.route("/").get(getAgents).post(authorizeRoles("admin"), createAgent);
router
  .route("/:id")
  .get(getAgentById)
  .patch(authorizeRoles("admin"), updateAgent)
  .delete(authorizeRoles("admin"), deleteAgent);
export default router;