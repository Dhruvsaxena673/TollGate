import { Request, Response } from "express";

type Send = (data: unknown) => void;

// opens the stream; `listen` subscribes and returns a function that unsubscribes
export const startSSE = (req: Request, res: Response, listen: (send: Send) => () => void) => {
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no", // stops proxies (like Render's) from holding events back
  });
  res.write("retry: 3000\n\n");

  const send: Send = (data) => res.write(`data: ${JSON.stringify(data)}\n\n`);
  const stopListening = listen(send);
  const heartbeat = setInterval(() => res.write(": ping\n\n"), 25_000); // keeps the connection alive

  req.on("close", () => {
    clearInterval(heartbeat);
    stopListening();
  });
};