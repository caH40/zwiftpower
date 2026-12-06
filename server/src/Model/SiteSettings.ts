import { Schema, model } from 'mongoose';

import { TSiteSettingsDocument } from '../types/model.interface.js';

const WinterSkinsSchema = new Schema(
  {
    snow: { type: Boolean, default: true },
    santaHat: { type: Boolean, default: true },
    christmasTree: { type: Boolean, default: true },
  },
  { _id: false }
);

const SiteSettingsSchema = new Schema<TSiteSettingsDocument>(
  {
    key: { type: String, default: 'main', unique: true },
    winterSkins: { type: WinterSkinsSchema, default: () => ({}) },
  },
  { timestamps: true }
);

export const SiteSettingsModel = model<TSiteSettingsDocument>('SiteSettings', SiteSettingsSchema);
