import "dotenv/config"; 
import  connectDB  from "./db/index.js";
import { app } from "./app.js";
import { startApprovalExpiryJob } from "./jobs/approvalExpiry.job.js";

const PORT = process.env.PORT || 8000;

connectDB()
  .then(async () => {
    startApprovalExpiryJob();
    const server = app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`)
  });
    server.on("error", (error) => {
      console.error("Server error: ", error);
  });
  })
  .catch((err) => {
    console.error("MongoDB connection failed:", err);
    process.exit(1);
  });