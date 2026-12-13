import React, { useState } from 'react';

import ButtonForFilterCheckbox from '../ButtonSimple/ButtonSimple';
import IconOpenClose from '../../../icons/IconOpenClose';
import PopupMenuCP from '../../PopupMenuCP/PopupMenuCP';

import styles from './FilterColumn.module.css';

function FilterColumn({ fullConfig = false }) {
  const [isOpened, setIsOpened] = useState(false);

  const openMenuCP = () => setIsOpened((prev) => !prev);

  return (
    <div className={styles.box}>
      <ButtonForFilterCheckbox getClick={openMenuCP}>
        <span>{fullConfig ? 'Настроить' : 'Данные CP'}</span>
        <IconOpenClose isOpened={isOpened} />
      </ButtonForFilterCheckbox>
      {isOpened && <PopupMenuCP setIsOpened={setIsOpened} fullConfig={fullConfig} />}
    </div>
  );
}

export default FilterColumn;
