import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import useTitle from '../../hook/useTitle';
import { useLastPage } from '../../hook/useLastPage';
import { fetchUsersZwiftpower } from '../../redux/features/api/user_zwiftpower/fetchUsersZwiftpower';
import { resetUsers } from '../../redux/features/api/user_zwiftpower/usersZwiftpowerSlice';
import TableUsers from '../../components/Tables/TableUsers/TableUsers';
import Pagination from '../../components/UI/Pagination/Pagination';
import FilterBoxForTable from '../../components/UI/FilterBoxForTable/FilterBoxForTable';

import styles from './Users.module.css';

const localStoragePageSizeKey = 'recordsOnPageUsers';

function Users() {
  useTitle('Управление пользователями');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');

  const initialDocsOnPage = localStorage.getItem(localStoragePageSizeKey) || 20;
  const [docsOnPage, setDocsOnPage] = useState(initialDocsOnPage);

  const { users, page: pageFromServer, quantityPages } = useSelector(
    (state) => state.getUsers
  );
  const dispatch = useDispatch();

  useLastPage(setPage, quantityPages, pageFromServer, page);

  useEffect(() => {
    return () => {
      dispatch(resetUsers());
    };
  }, [dispatch]);

  useEffect(() => {
    localStorage.setItem(localStoragePageSizeKey, docsOnPage);
    dispatch(fetchUsersZwiftpower({ page, docsOnPage, search }));
  }, [dispatch, page, docsOnPage, search]);

  return (
    <div className={styles.wrapper}>
      <div className={styles.control}>
        <FilterBoxForTable
          search={search}
          setSearch={setSearch}
          docsOnPage={docsOnPage}
          setDocsOnPage={setDocsOnPage}
          placeholder={'поиск: имя, username, почта, zwiftId'}
          setPage={setPage}
        />
      </div>
      {users[0] && (
        <section className={styles.wrapper__wide}>
          <TableUsers users={users} startNumber={(page - 1) * docsOnPage} />
        </section>
      )}
      {quantityPages > 1 && (
        <Pagination quantityPages={quantityPages} page={page} setPage={setPage} />
      )}
    </div>
  );
}

export default Users;
