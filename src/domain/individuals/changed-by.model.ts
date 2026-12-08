import { Schema } from 'mongoose';

export interface ChangedByModel {
  changedById: string;
  changedByName: string;
  changedByEmail: string;
  changedDate: Date;
}

export const ChangedBySchema = new Schema<ChangedByModel>(
  {
    changedById: { type: String, required: true },
    changedByName: { type: String, required: true },
    changedByEmail: { type: String, required: true },
    changedDate: { type: Date, required: true, default: () => new Date() },
  },
  { _id: false },
);
