import { Types } from "mongoose";
import { Event, IEvent } from "../models/event.model";

export const logEvent = async (
  runId: Types.ObjectId | string,
  type: IEvent["type"],
  payload: Record<string, unknown> = {}
) => {
  // later: sensitive-data masking will run on `payload` right here
  return Event.create({ run: runId, type, payload });
};