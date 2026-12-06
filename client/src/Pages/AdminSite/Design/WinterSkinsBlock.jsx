import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { fetchWinterSkins, saveWinterSkins } from '../../../redux/features/siteSettingsSlice';

import styles from './WinterSkinsBlock.module.css';

// Настройки зимних украшений: ключ в winterSkins, название и описание.
const skinOptions = [
  {
    key: 'snow',
    title: 'Снегопад',
    description: 'Снежинки падают поверх страниц сайта.',
  },
  {
    key: 'santaHat',
    title: 'Шапка Деда Мороза на логотипе',
    description: 'Шапка на Z-логотипе в шапке сайта.',
  },
  {
    key: 'christmasTree',
    title: 'Ёлочка в футере',
    description: 'Ёлочка справа внизу в подвале сайта.',
  },
];

/**
 * Блок «Зимнее оформление»: раздельное включение зимних украшений сайта.
 */
export default function WinterSkinsBlock() {
  const dispatch = useDispatch();
  const { winterSkins, status } = useSelector((state) => state.siteSettings);

  useEffect(() => {
    dispatch(fetchWinterSkins());
  }, [dispatch]);

  const isSaving = status === 'saving';

  const toggleSkin = (key) => {
    if (isSaving) {
      return;
    }

    dispatch(saveWinterSkins({ ...winterSkins, [key]: !winterSkins[key] }));
  };

  return (
    <div className={styles.wrapper}>
      <h3 className={styles.title}>Зимнее оформление</h3>
      <p className={styles.description}>
        Включение зимних украшений для всех посетителей сайта.
      </p>

      <ul className={styles.list}>
        {skinOptions.map(({ key, title, description }) => (
          <li className={styles.item} key={key}>
            <label className={styles.label}>
              <input
                className={styles.checkbox}
                type="checkbox"
                checked={winterSkins[key]}
                onChange={() => toggleSkin(key)}
                disabled={isSaving}
              />
              <span>
                <span className={styles.label__title}>{title}</span>
                <span className={styles.label__description}>{description}</span>
              </span>
            </label>
          </li>
        ))}
      </ul>

      {isSaving && <p className={styles.status}>Сохранение…</p>}
    </div>
  );
}
