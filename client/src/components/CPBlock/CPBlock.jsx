import React from 'react';

import CPBox from '../CPBox/CPBox';
import { cpBoxFireThresholds } from '../../assets/constants';

import styles from './CPBlock.module.css';

const empty = [
  { duration: 15, value: 0 },
  { duration: 60, value: 0 },
  { duration: 300, value: 0 },
  { duration: 1200, value: 0 },
];

function CPBlock({ criticalPowers = [], label }) {
  const criticalPowersCurrent = criticalPowers.length ? criticalPowers : empty;
  const criticalPowersFiltered = criticalPowersCurrent.filter((cp) =>
    [15, 60, 300, 1200].includes(cp.duration)
  );

  const title = label === 'watts' ? 'МОЩНОСТЬ (ватты)' : 'УДЕЛЬНАЯ МОЩНОСТЬ (вт/кг)';
  const thresholdKey = label === 'watts' ? 'watts' : 'wattsPerKg';

  return (
    !!criticalPowersFiltered.length && (
      <div className={styles.wrapper}>
        <h3 className={styles.title}>{title}</h3>
        {criticalPowersFiltered.map((cp) => {
          // Бар выделяется огнём, если его значение строго выше порога для интервала.
          const threshold = cpBoxFireThresholds[cp.duration]?.[thresholdKey] ?? null;

          return (
            <CPBox
              value={cp.value}
              duration={cp.duration}
              date={cp.date}
              name={cp.name}
              weightInGrams={cp.weightInGrams}
              isFire={threshold != null && (cp.value || 0) > threshold}
              label={label}
              key={cp.duration}
            />
          );
        })}
      </div>
    )
  );
}

export default CPBlock;
