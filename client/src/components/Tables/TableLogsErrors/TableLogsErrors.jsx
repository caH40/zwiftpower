import { useNavigate } from 'react-router-dom';

import { CheckBoxForArray } from '../../UI/CheckBoxForArray/CheckBoxForArray';
import SeverityBadge from '../../UI/SeverityBadge/SeverityBadge';
import { getTimerLocal } from '../../../utils/date-local';

import styles from '../Table.module.css';

import Thead from './Thead';

function TableLogsErrors({ checkedTotal, arrayId, setArrayId, logs }) {
  const navigate = useNavigate();

  const getNavigate = (id) => {
    navigate(`/admin/logs/errors/${id}`);
  };

  return (
    <>
      <table className={styles.table}>
        <Thead />
        <tbody>
          {logs?.map((log) => (
            <tr className={styles.trLink} key={log._id}>
              <td className={styles.clear}>
                <CheckBoxForArray
                  checkedTotal={checkedTotal}
                  arrayId={arrayId}
                  setArrayId={setArrayId}
                  id={log._id}
                />
              </td>
              <td onClick={() => getNavigate(log._id)}>
                {getTimerLocal(log.timestamp, 'DDMMYYHm')}
              </td>
              <td onClick={() => getNavigate(log._id)}>
                <SeverityBadge severity={log.severity} reason={log.severityReason} />
              </td>
              <td onClick={() => getNavigate(log._id)}>{log.method}</td>
              <td onClick={() => getNavigate(log._id)}>{log.route || log.url}</td>
              <td onClick={() => getNavigate(log._id)}>{log.message}</td>
              <td onClick={() => getNavigate(log._id)}>{log.type}</td>
              <td onClick={() => getNavigate(log._id)}>{log.responseData}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

export default TableLogsErrors;
