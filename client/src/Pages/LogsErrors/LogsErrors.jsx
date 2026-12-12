import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { CheckBoxTotal } from '../../components/UI/CheckBoxForArray/CheckboxTotal';
import BoxAction from '../../components/UI/BoxAction/BoxAction';
import useTitle from '../../hook/useTitle';
import TableLogsErrors from '../../components/Tables/TableLogsErrors/TableLogsErrors';
import { fetchLogsErrors, resetLogsErrors } from '../../redux/features/api/logsErrorsSlice';
import Pagination from '../../components/UI/Pagination/Pagination';
import FilterBoxForTable from '../../components/UI/FilterBoxForTable/FilterBoxForTable';
import FilterSeverity from '../../components/UI/FilterSeverity/FilterSeverity';
import IconTrash from '../../components/icons/IconTrash';
import { fetchLogDelete } from '../../redux/features/api/logDeleteSlice';
import { useLastPage } from '../../hook/useLastPage';

import styles from './LogsErrors.module.css';

function LogsErrors() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [severity, setSeverity] = useState('all');
  const [arrayId, setArrayId] = useState([]);
  const [checkedTotal, setCheckedTotal] = useState(false);

  const initialDocsOnPage = localStorage.getItem('recordsOnPageLogs') || 20;
  const [docsOnPage, setDocsOnPage] = useState(initialDocsOnPage);
  useTitle('Логи ошибок на сервере');
  const {
    logs,
    page: pageFromServer,
    quantityPages,
    severityCounts,
  } = useSelector((state) => state.logsErrors);
  const { trigger } = useSelector((state) => state.logErrorDelete);
  const dispatch = useDispatch();

  useLastPage(setPage, quantityPages, pageFromServer, page);

  useEffect(() => {
    // не делать запрос на API так как необходимо только поменять номер
    // активной страницы в пагинации
    if (quantityPages < page && quantityPages !== 0) {
      return;
    }
    localStorage.setItem('recordsOnPageLogs', docsOnPage);
    dispatch(fetchLogsErrors({ page, docsOnPage, search, severity }));
    setArrayId([]);
  }, [dispatch, page, docsOnPage, search, severity, trigger]);

  // очистка setCheckedTotal и массива logs errors
  useEffect(() => {
    setCheckedTotal(false);
    setArrayId([]);
  }, [logs]);

  useEffect(() => {
    return () => {
      dispatch(resetLogsErrors());
    };
  }, []);

  const deleteLogError = () => {
    // если нет логов для удаления, то не выполнять функцию
    if (!arrayId[0]) {
      return;
    }
    dispatch(fetchLogDelete({ ids: arrayId, path: 'errors' }));
  };

  const ids = logs?.map((log) => log._id);
  return (
    <section className={styles.wrapper}>
      <div className={styles.direction}>
        <div className={styles.direction__checkbox}>
          <CheckBoxTotal
            checked={checkedTotal}
            setChecked={setCheckedTotal}
            arrayId={arrayId}
            setArrayId={setArrayId}
            ids={ids}
          />
          <BoxAction Icon={IconTrash} getClick={deleteLogError} isActive={arrayId[0]}>
            Удалить
          </BoxAction>
        </div>

        <FilterBoxForTable
          search={search}
          setSearch={setSearch}
          docsOnPage={docsOnPage}
          setDocsOnPage={setDocsOnPage}
          placeholder={'поиск'}
          setPage={setPage}
        />
      </div>

      <FilterSeverity
        severity={severity}
        setSeverity={setSeverity}
        severityCounts={severityCounts}
        setPage={setPage}
      />
      {logs[0] && (
        <>
          <TableLogsErrors
            checkedTotal={checkedTotal}
            arrayId={arrayId}
            setArrayId={setArrayId}
            logs={logs}
          />
          <Pagination quantityPages={quantityPages} page={page} setPage={setPage} />
        </>
      )}
    </section>
  );
}

export default LogsErrors;
