import WinterSkinsBlock from './WinterSkinsBlock';

import styles from './AdminSiteDesign.module.css';

/**
 * Страница оформления сайта: блоки настроек внешнего вида.
 */
export default function AdminSiteDesign() {
  return (
    <section className={styles.wrapper}>
      <div>
        <h2 className={styles.title}>Оформление</h2>
        <p className={styles.description}>Настройки внешнего вида сайта.</p>
      </div>

      <WinterSkinsBlock />
    </section>
  );
}
