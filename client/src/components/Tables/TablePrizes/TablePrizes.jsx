import { Link } from 'react-router-dom';
import classnames from 'classnames/bind';

import TdImage from '../Td/TdImage/TdImage';
import IconEdit from '../../icons/IconEdit';
import IconDelete from '../../icons/IconDelete';
import SimpleLogo from '../../SimpleLogo/SimpleLogo';

import styles from '../Table.module.css';

import Thead from './Thead';

const cx = classnames.bind(styles);

/**
 * Таблица со списком розыгрышей призов.
 *
 * @param {Object} props - Пропсы компонента.
 * @param {Array<Object>} props.draws - Список розыгрышей.
 * @param {(id: string) => void} props.onEdit - Обработчик редактирования розыгрыша.
 * @param {(id: string, name: string) => void} props.onDelete - Обработчик удаления розыгрыша.
 * @param {boolean} [props.withOrganizer] - Показывать столбец с организатором.
 * @param {boolean} [props.withActions] - Показывать столбцы редактирования и удаления.
 */
function TablePrizes({
  draws,
  onEdit,
  onDelete,
  withOrganizer = false,
  withActions = true,
}) {
  return (
    <table className={cx('table')}>
      <caption className={styles.caption}>Розыгрыши призов</caption>
      <Thead withOrganizer={withOrganizer} withActions={withActions} />
      <tbody>
        {draws.map((elm) => {
          return (
            <tr className={styles.hover} key={elm.id}>
              <td className={styles.centerTd}>{elm.number}</td>
              <td>
                <TdImage url={elm.imageUrl} width={100} height={65} />
              </td>
              <td>
                <Link className={cx('link', 'name')} to={elm.sourceUrl}>
                  {elm.name}
                </Link>
                <span className={styles.small}>
                  {elm.sourceLabel}
                  {elm.sourceDate ? ` · ${elm.sourceDate}` : ''}
                </span>
              </td>
              {withOrganizer && (
                <td>
                  {elm.organizerUrl ? (
                    <Link to={elm.organizerUrl}>
                      <SimpleLogo
                        squareSize={28}
                        name={elm.organizerName}
                        sources={elm.organizerLogoUrls}
                      />
                    </Link>
                  ) : elm.organizerName ? (
                    <SimpleLogo
                      squareSize={28}
                      name={elm.organizerName}
                      sources={elm.organizerLogoUrls}
                    />
                  ) : (
                    '—'
                  )}
                </td>
              )}
              <td>
                {elm.prizeUrl ? (
                  <a
                    className={styles.link}
                    href={elm.prizeUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {elm.prizeName}
                  </a>
                ) : (
                  elm.prizeName
                )}
              </td>
              <td className={styles.wrap}>{elm.description}</td>
              <td className={styles.centerTd}>{elm.prizeQuantity}</td>
              <td>{elm.statusLabel}</td>
              <td>{elm.drawnDate}</td>
              <td>
                <Link className={styles.link} to={elm.drawUrl}>
                  открыть
                </Link>
              </td>
              {withActions && (
                <>
                  <td>
                    <IconEdit
                      tooltip={'Редактирование розыгрыша'}
                      getClick={() => onEdit(elm.id)}
                      squareSize={20}
                    />
                  </td>
                  <td>
                    <div className={cx('centerBlock')}>
                      <IconDelete
                        tooltip="Удаление розыгрыша"
                        getClick={() => onDelete(elm.id, elm.prizeName)}
                        squareSize={20}
                      />
                    </div>
                  </td>
                </>
              )}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export default TablePrizes;
