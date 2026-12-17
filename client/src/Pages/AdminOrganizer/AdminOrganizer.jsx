import { useDispatch, useSelector } from 'react-redux';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { getAlert } from '../../redux/features/alertMessageSlice';
import { resetOrganizers } from '../../redux/features/api/organizer_admin/organizerAdminSlice';
import Button from '../../components/UI/Button/Button';
import TableOrganizer from '../../components/Tables/TableOrganizer/TableOrganizer';
import FormOrganizerAdmin from '../../components/UI/FormOrganizerAdmin/FormOrganizerAdmin';
import useTitle from '../../hook/useTitle';
import {
  fetchDeleteOrganizerAdmin,
  fetchGetOrganizerAdmin,
} from '../../redux/features/api/organizer_admin/fetchOrganizerAdmin';
import { setAdminOrganizerId } from '../../redux/features/api/organizer/adminOrganizerSlice';
import { lsAdminOrganizerId } from '../../constants/localstorage';

import styles from './AdminOrganizer.module.css';

/**
 * Страница модерации Организаторами заездов
 */
function AdminOrganizer() {
  const [showForm, setShowFrom] = useState(false);
  const [cabinetOrganizerId, setCabinetOrganizerId] = useState('');
  useTitle('Модерация Организаторов заездов');
  const { organizers } = useSelector((state) => state.organizerAdmin);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    dispatch(fetchGetOrganizerAdmin());
    return () => dispatch(resetOrganizers());
  }, [dispatch]);

  // По умолчанию в селекте кабинета — первый организатор.
  useEffect(() => {
    if (!cabinetOrganizerId && organizers.length) {
      setCabinetOrganizerId(organizers[0]._id);
    }
  }, [organizers, cabinetOrganizerId]);

  // Открытие кабинета выбранного организатора от имени админа.
  const openOrganizerCabinet = () => {
    if (!cabinetOrganizerId) {
      return;
    }

    window.localStorage.setItem(lsAdminOrganizerId, cabinetOrganizerId);
    dispatch(setAdminOrganizerId(cabinetOrganizerId));
    navigate('/organizer/main');
  };

  const getForm = () => {
    setShowFrom((prev) => !prev);
  };

  const deleteOrganizer = (organizerId, name) => {
    const confirm = window.confirm(`Вы действительно хотите удалить организатора "${name}"?`);
    if (confirm) {
      dispatch(fetchDeleteOrganizerAdmin(organizerId));
    } else {
      dispatch(
        getAlert({
          message: `Отмена удаления организатора "${name}!"`,
          type: 'warning',
          isOpened: true,
        })
      );
    }
  };

  return (
    <div className={styles.wrapper}>
      <div className={styles.cabinet}>
        <span className={styles.cabinet__label}>Кабинет организатора:</span>

        <select
          className={styles.cabinet__select}
          aria-label="Организатор"
          value={cabinetOrganizerId}
          onChange={(event) => setCabinetOrganizerId(event.target.value)}
        >
          {organizers.map((organizer) => (
            <option key={organizer._id} value={organizer._id}>
              {organizer.name}
            </option>
          ))}
        </select>

        <Button getClick={openOrganizerCabinet} disabled={!cabinetOrganizerId}>
          Открыть кабинет
        </Button>
      </div>

      <div className={styles.wrapper__wide}>
        <TableOrganizer organizers={organizers} deleteOrganizer={deleteOrganizer} />
      </div>

      <div className={styles.button__right}>
        <Button getClick={getForm}>Добавление организатора</Button>
      </div>
      {showForm && (
        <>
          <h2 className={styles.title}>Добавление организатора</h2>
          <div className={styles.group}>
            <FormOrganizerAdmin />
          </div>
        </>
      )}
    </div>
  );
}

export default AdminOrganizer;
