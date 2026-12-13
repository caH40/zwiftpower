import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';

import ButtonForFilterCheckbox from '../ButtonSimple/ButtonSimple';
import IconOpenClose from '../../../icons/IconOpenClose';
import PopupMenuCP from '../../PopupMenuCP/PopupMenuCP';

import styles from './FilterColumn.module.css';

function FilterColumn({ config = 'cp' }) {
  const [isOpened, setIsOpened] = useState(false);
  const boxRef = useRef(null);
  const location = useLocation();

  const openMenuCP = () => setIsOpened((prev) => !prev);

  // Закрываем меню при переходе на другую страницу.
  useEffect(() => {
    setIsOpened(false);
  }, [location.key]);

  // Закрываем меню при клике вне его области.
  useEffect(() => {
    const handlePointerDownOutside = (event) => {
      if (boxRef.current && !boxRef.current.contains(event.target)) {
        setIsOpened(false);
      }
    };

    if (isOpened) {
      document.addEventListener('pointerdown', handlePointerDownOutside);
    }

    return () => {
      document.removeEventListener('pointerdown', handlePointerDownOutside);
    };
  }, [isOpened]);

  return (
    <div className={styles.box} ref={boxRef}>
      <ButtonForFilterCheckbox getClick={openMenuCP}>
        <span>{config === 'cp' ? 'Данные CP' : 'Настроить'}</span>
        <IconOpenClose isOpened={isOpened} />
      </ButtonForFilterCheckbox>
      {isOpened && <PopupMenuCP setIsOpened={setIsOpened} config={config} />}
    </div>
  );
}

export default FilterColumn;
