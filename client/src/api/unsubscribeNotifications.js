import axios from 'axios';

import { serverExpress } from '../config/environment';

const getUrl = (token) =>
  `${serverExpress}/api/notifications/unsubscribe/${encodeURIComponent(token)}`;

export async function getUnsubscribeNotifications(token) {
  const res = await axios.get(getUrl(token));

  return res.data;
}

export async function updateUnsubscribeNotifications(token, notifications) {
  const res = await axios.patch(getUrl(token), { notifications });

  return res.data;
}
