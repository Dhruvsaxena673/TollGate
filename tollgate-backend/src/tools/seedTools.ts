import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../db/index.js";
import { Tool } from "../models/tool.model.js";
import { toolRegistry } from "../tools/registry.js";

(async () => {
  await connectDB();
  for (const t of Object.values(toolRegistry)) {
    // $setOnInsert = never overwrite settings an admin already changed
    await Tool.updateOne(
      { name: t.name },
      { $setOnInsert: { name: t.name, description: t.description, riskLevel: t.defaultRisk, isEnabled: true } },
      { upsert: true }
    );
    console.log(`seeded: ${t.name}`);
  }
  await mongoose.disconnect();
})();