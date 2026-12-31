import { EventEmitter } from "events";
import { Types } from "mongoose";
import { IEvent } from "../models/event.model.js";

export type BusEvent = IEvent & { _id: Types.ObjectId; createdAt: Date };

export const bus = new EventEmitter();
bus.setMaxListeners(0); // many browsers can listen at once