import { Cloud } from '../cloud.js';
import { ImagesService } from '../Images.js';
import { convertMulterFileToWebFile } from '../../utils/file.js';

// types
import { TResponseService } from '../../types/http.interface.js';

export type TNotificationImageDto = {
  url: string; // Полный адрес сохраненного изображения в облаке.
  fileName: string; // Название файла в облачном хранилище.
};

/**
 * Сохранение изображения письма-оповещения в облачное хранилище.
 * Изображение оптимизированные версии не создаются, в облако сохраняется оригинал.
 */
export async function saveNotificationImageService(
  file: Express.Multer.File
): Promise<TResponseService<TNotificationImageDto>> {
  const imagesService = new ImagesService();

  const [fileName] = await imagesService.saveFileToCloud({
    file: convertMulterFileToWebFile({ file }),
    type: 'image',
    suffix: 'notification-image-',
    needOptimizedImages: false,
  });

  if (!fileName) {
    throw new Error('Не получено название сохраненного в облаке файла!');
  }

  const cloud = new Cloud({ cloudName: 'vk' });
  const url = `https://${cloud.bucketName}.${cloud.endpointDomain}/${fileName}`;

  return {
    data: { url, fileName },
    message: 'Изображение сохранено в облаке!',
  };
}
