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
    <div
      className={config === 'cp' ? styles.box : `${styles.box} ${styles.box__word}`}
      ref={boxRef}
    >
      <ButtonForFilterCheckbox getClick={openMenuCP}>
        {config === 'cp' ? (
          <span>Данные CP</span>
        ) : (
          <span>Столбцы</span>
        )}
        <IconOpenClose isOpened={isOpened} />
      </ButtonForFilterCheckbox>
      {isOpened && (
        <PopupMenuCP setIsOpened={setIsOpened} config={config} anchorRef={boxRef} />
      )}
    </div>
  );
}

export default FilterColumn;
