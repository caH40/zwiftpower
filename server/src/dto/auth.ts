import { Types } from 'mongoose';

// types
import { GenerateToken } from '../types/auth.interface.js';
import { UserSchema } from '../types/model.interface.js';

type Params = {
  user: UserSchema;
  team?: { id: string; isCreator: boolean };
  riderImg?: string | null;
  organizerId: Types.ObjectId | undefined;
};

/**
 * Формирование данных пользователя, его авторизации для клиента и токена доступа после авторизации.
 */
export function dtoProfileDataForClient({
  user,
  riderImg,
  organizerId,
  team,
}: Params): GenerateToken {
  const vkProfile = user.externalAccounts?.vk;
  const vk = vkProfile && {
    firstName: vkProfile.firstName,
    lastName: vkProfile.lastName,
    avatarSrc: vkProfile.avatarSrc,
  };
  const yandexProfile = user.externalAccounts?.yandex;
  const yandex = yandexProfile && {
    firstName: yandexProfile.firstName,
    lastName: yandexProfile.lastName,
    avatarSrc: yandexProfile.avatarSrc,
  };
  return {
    username: user.username,
    email: user.email,
    id: user._id!,
    role: user.role,
    photoProfile: riderImg,
    zwiftId: user.zwiftId,
    moderator: user.moderator,
    team,
    externalAccounts: {
      vk,
      yandex,
    },
    externalAccountServices: user.externalAccountServices,
    emailConfirm: user.emailConfirm,
    ...(organizerId && { organizer: String(organizerId) }),
  };
}

/**
 * Формирование данных пользователя, его авторизации для клиента и токена доступа после регистрации.
 */
export function dtoProfileDataForClientAfterReg({ user }: { user: UserSchema }): GenerateToken {
  const vkProfile = user.externalAccounts?.vk;
  const vk = vkProfile && {
    firstName: vkProfile.firstName,
    lastName: vkProfile.lastName,
    avatarSrc: vkProfile.avatarSrc,
  };
  const yandexProfile = user.externalAccounts?.yandex;
  const yandex = yandexProfile && {
    firstName: yandexProfile.firstName,
    lastName: yandexProfile.lastName,
    avatarSrc: yandexProfile.avatarSrc,
  };
  return {
    username: user.username,
    email: user.email,
    id: user._id!,
    role: user.role,
    externalAccounts: {
      vk,
      yandex,
    },
    emailConfirm: user.emailConfirm,
  };
}
