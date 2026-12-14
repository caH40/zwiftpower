import { useDispatch } from 'react-redux';
import cn from 'classnames';

import styles from './ButtonForFilter.module.css';

function ButtonForFilter({ positionClassName, children, active, reducer, label, getClick }) {
  const dispatch = useDispatch();

  const handleClick =
    getClick || (() => dispatch(reducer({ name: children, isActive: true })));

  return (
    <button
      onClick={handleClick}
      className={cn(styles.button, styles[positionClassName], {
        [styles.active]: active,
      })}
    >
      {label || children}
    </button>
  );
}

export default ButtonForFilter;
