import { Types } from "mongoose";
import { Event, IEvent } from "../models/event.model.js";
import { maskDeep } from "../utils/mask.js";

export const logEvent = async (
  runId: Types.ObjectId | string,
  type: IEvent["type"],
  payload: Record<string, unknown> = {}
) => {
  return Event.create({ run: runId, type, payload: maskDeep(payload) as Record<string, unknown> });
};