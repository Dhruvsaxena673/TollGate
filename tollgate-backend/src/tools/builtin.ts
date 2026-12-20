import { z } from "zod";
import { defineTool } from "./types.js";

const orders = [
  { id: "ORD-1001", customerEmail: "asha@example.com", total: 2499, status: "delivered" },
  { id: "ORD-1002", customerEmail: "asha@example.com", total: 8999, status: "delivered" },
  { id: "ORD-1003", customerEmail: "ravi@example.com", total: 75000, status: "delivered" },
];
const refunds: { refundId: string; orderId: string; amount: number }[] = [];

export const searchOrders = defineTool({
  name: "search_orders",
  description: "Find orders by customer email or order id",
  defaultRisk: "low",
  inputSchema: z.object({
    customerEmail: z.string().email().optional().describe("Customer's email"),
    orderId: z.string().optional().describe("Order id like ORD-1001"),
  }),
  execute: async ({ customerEmail, orderId }) =>
    orders.filter(
      (o) => (!customerEmail || o.customerEmail === customerEmail) && (!orderId || o.id === orderId)
    ),
});

export const sendEmail = defineTool({
  name: "send_email",
  description: "Send an email to a customer",
  defaultRisk: "medium",
  inputSchema: z.object({
    to: z.string().email(),
    subject: z.string().min(1),
    body: z.string().min(1),
  }),
  execute: async ({ to, subject }) => {
    console.log(`[MOCK EMAIL] to=${to} subject=${subject}`);
    return { status: "sent", messageId: `msg_${Date.now()}` };
  },
});

export const issueRefund = defineTool({
  name: "issue_refund",
  description: "Refund money for an order, amount in rupees",
  defaultRisk: "high",
  inputSchema: z.object({
    orderId: z.string(),
    amount: z.number().positive().describe("Refund amount in rupees"),
    reason: z.string().min(3),
  }),
  execute: async ({ orderId, amount }) => {
    const order = orders.find((o) => o.id === orderId);
    if (!order) throw new Error("Order not found");
    if (amount > order.total) throw new Error("Refund exceeds order total");
    const refundId = `RF-${refunds.length + 1}`;
    refunds.push({ refundId, orderId, amount });
    return { refundId, orderId, amount };
  },
});

export const deleteAllCustomerData = defineTool({
  name: "delete_all_customer_data",
  description: "Permanently delete all customer data",
  defaultRisk: "blocked",
  inputSchema: z.object({ confirm: z.boolean() }),
  execute: async () => {
    throw new Error("This tool must never run");
  },
});

export const builtinTools = [searchOrders, sendEmail, issueRefund, deleteAllCustomerData];