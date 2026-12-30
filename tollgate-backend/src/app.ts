import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import userRouter from "./routes/user.route.js";
import { errorHandler } from "./middlewares/errorHandler.middleware.js";
import toolRouter from "./routes/tool.route.js"
import agentRouter from "./routes/agent.route.js"
import policyRouter from "./routes/policy.route.js"
import runRouter from "./routes/run.route.js"
import approvalRouter from "./routes/approval.route.js"
import helmet from "helmet";
import { apiLimiter } from "./middlewares/rateLimit.middleware.js";

const app = express();
app.set("trust proxy", 1);
app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN, credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use("/api", apiLimiter);
app.get("/api/v1/health", (_req, res) => {
  res.json({ success: true, message: "Tollgate is up" });
});

// routes go here in later steps

app.use("/api/v1/users", userRouter);
app.use("/api/v1/tools", toolRouter);
app.use("/api/v1/agents", agentRouter);
app.use("/api/v1/policies",policyRouter);
app.use("/api/v1/runs", runRouter);
app.use("/api/v1/approvals", approvalRouter);

app.use(errorHandler); // always last
export { app };