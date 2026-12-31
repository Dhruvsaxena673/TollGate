import { Types } from "mongoose";
import { Event, IEvent } from "../models/event.model.js";
import { maskDeep } from "../utils/mask.js";
import { bus, BusEvent } from "./eventBus.js";

export const logEvent = async (
  runId: Types.ObjectId | string,
  type: IEvent["type"],
  payload: Record<string, unknown> = {}
) => {
  const doc = await Event.create({ run: runId, type, payload: maskDeep(payload) as Record<string, unknown> });
  bus.emit("event", doc.toObject() as unknown as BusEvent);
  return doc;
};