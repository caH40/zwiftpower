import { Types } from 'mongoose';
import { TExternalAccountVk, TExternalAccountYandex } from './model.interface.js';
import { TExternalAccountService } from './types.interface.js';

export interface GenerateToken {
  username: string;
  email: string;
  zwiftId?: number;
  id: Types.ObjectId;
  role: string;
  photoProfile?: string | null;
  team?: {
    id: string;
    isCreator: boolean;
  };
  moderator?: {
    clubs: string[];
  };
  externalAccounts?: {
    vk?: Pick<TExternalAccountVk, 'firstName' | 'lastName' | 'avatarSrc'>;
    yandex?: Pick<TExternalAccountYandex, 'firstName' | 'lastName' | 'avatarSrc'>;
  };
  externalAccountServices?: TExternalAccountService[];
  organizer?: string;
  emailConfirm?: boolean;
}

/**
 * Ответ с сервисов регистрации/авторизации.
 */
export type ResponseAuthService = {
  user: GenerateToken;
  tokens: { accessToken: string; refreshToken: string };
};
