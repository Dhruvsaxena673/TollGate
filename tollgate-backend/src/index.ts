import "dotenv/config"; 
import  connectDB  from "./db/index.js";
import { app } from "./app.js";

const PORT = process.env.PORT || 8000;

connectDB()
  .then(async () => {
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