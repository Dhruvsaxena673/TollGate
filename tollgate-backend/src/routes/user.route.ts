import { Router } from "express";
import {
  registerUser, loginUser, logoutUser, refreshAccessToken, getCurrentUser,
} from "../controllers/user.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { authLimiter } from "../middlewares/rateLimit.middleware.js";
import { authorizeRoles } from "../middlewares/auth.middleware.js";
import { getUsers, createUserByAdmin } from "../controllers/user.controller.js";

const router = Router();
router.post("/register", authLimiter, registerUser);
router.post("/login", authLimiter, loginUser);
router.post("/refresh-token", authLimiter, refreshAccessToken);
router.post("/logout", verifyJWT, logoutUser);
router.get("/me", verifyJWT, getCurrentUser);
router
  .route("/")
  .get(verifyJWT, authorizeRoles("admin"), getUsers)
  .post(verifyJWT, authorizeRoles("admin"), createUserByAdmin);
export default router;