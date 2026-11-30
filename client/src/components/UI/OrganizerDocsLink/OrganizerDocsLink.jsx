import { Link } from 'react-router-dom';

import IconQuestion from '../../icons/IconQuestion';

import styles from './OrganizerDocsLink.module.css';

/**
 * Ссылка на документацию организатора (иконка-вопрос) для страниц кабинета организатора.
 *
 * @param {Object} props - Пропсы компонента.
 * @param {string} [props.to] - Адрес страницы документации.
 * @param {string} [props.text] - Текст ссылки.
 * @param {string} [props.tooltip] - Подсказка для иконки.
 */
export default function OrganizerDocsLink({
  to = '/documentation/organizer',
  text = 'Документация организатора',
  tooltip = 'Открыть документацию организатора',
}) {
  return (
    <div className={styles.wrapper}>
      <Link className={styles.link} to={to}>
        <IconQuestion squareSize={16} tooltip={tooltip} />
        <span>{text}</span>
      </Link>
    </div>
  );
}
