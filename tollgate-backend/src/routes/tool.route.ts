import { Router } from "express";
import { createTool, getTools, updateTool, deleteTool } from "../controllers/tool.controller.js";
import { verifyJWT, authorizeRoles } from "../middlewares/auth.middleware.js";

const router = Router();
router.use(verifyJWT);
router.route("/").get(getTools).post(authorizeRoles("admin"), createTool);
router.route("/:id").patch(authorizeRoles("admin"), updateTool).delete(authorizeRoles("admin"), deleteTool);
export default router;