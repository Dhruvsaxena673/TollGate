import { Approval } from "../models/approval.model.js";
import { settleApproval } from "../services/approval.service.js";

export const startApprovalExpiryJob = () => {
  const tick = async () => {
    try {
      const due = await Approval.find({ status: "pending", expiresAt: { $lte: new Date() } }).select("_id");
      for (const d of due) {
        try {
          // atomic claim, so a reviewer clicking at the same moment can't clash
          const approval = await Approval.findOneAndUpdate(
            { _id: d._id, status: "pending" },
            { status: "expired" },
            { returnDocument: "after" }
          );
          if (approval) await settleApproval(approval, "expired");
        } catch (e) {
          console.error("failed to expire approval:", d._id, e);
        }
      }
    } catch (e) {
      console.error("expiry job failed:", e);
    }
  };
  setInterval(tick, 30_000);
};