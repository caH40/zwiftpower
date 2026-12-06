import { SiteSettingsModel } from '../Model/SiteSettings.js';

// types
import { TSiteSettings, TWinterSkins } from '../types/model.interface.js';

const DEFAULT_WINTER_SKINS: TWinterSkins = {
  snow: true,
  santaHat: true,
  christmasTree: true,
};

/**
 * Получение настроек зимних украшений сайта.
 */
export async function getWinterSkinsService(): Promise<{ winterSkins: TWinterSkins }> {
  const settingsDB = await SiteSettingsModel.findOne({ key: 'main' }).lean<TSiteSettings>();

  return { winterSkins: { ...DEFAULT_WINTER_SKINS, ...settingsDB?.winterSkins } };
}

/**
 * Сохранение настроек зимних украшений сайта.
 */
export async function putWinterSkinsService(
  winterSkins: TWinterSkins
): Promise<{ winterSkins: TWinterSkins }> {
  const settingsDB = await SiteSettingsModel.findOneAndUpdate(
    { key: 'main' },
    { $set: { winterSkins } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  ).lean<TSiteSettings>();

  return { winterSkins: { ...DEFAULT_WINTER_SKINS, ...settingsDB?.winterSkins } };
}
