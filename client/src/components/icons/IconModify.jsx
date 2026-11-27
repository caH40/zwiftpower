import cn from 'classnames';

import { addClasses as cns } from '../../utils/additional-classes';
import MyTooltip from '../../HOC/MyTooltip';

import styles from './icon.module.css';

/**
 * Иконка "Ключ и Молоток"
 */
function IconModify({ isActive, getClick, tooltip, addCls = ' ', bgColor }) {
  const activeColorFill = isActive ? styles.active__fill : undefined;
  return (
    <MyTooltip tooltip={tooltip}>
      <div
        className={cn(styles.box, styles.box__alone, cns(styles, addCls))}
        onClick={getClick}
      >
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            className={cn(styles.alone__success, activeColorFill)}
            d="M20.5718 20.6174L8.98943 7.96242C9.17993 7.43536 9.29435 6.87916 9.32859 6.31372C9.37054 5.71267 9.30621 5.10842 9.13911 4.53394C8.93202 3.78442 8.55446 3.10448 8.04169 2.55763C7.58299 2.05317 7.03259 1.65941 6.42602 1.40176C5.81945 1.14411 5.17018 1.02828 4.52011 1.06176H4.43029C3.93697 1.08164 3.45069 1.19621 2.99371 1.40024L5.19849 3.81327L5.83691 4.51209L6.32581 5.0471C6.31831 5.69889 6.16777 6.3392 5.88685 6.91424C5.81907 7.02699 5.74227 7.13295 5.65735 7.23086C5.08058 7.70864 4.37594 7.96572 3.65217 7.96242L1.21799 5.29828L0.320088 4.31553C0.181381 4.69708 0.0907586 5.09745 0.0507084 5.50565L0.0207082 5.73497C-0.0804124 6.90502 0.190891 8.07738 0.788848 9.05426C0.962372 9.33567 1.15942 9.59887 1.37747 9.84047C1.79046 10.2938 2.2819 10.6528 2.82314 10.8965C3.36439 11.1402 3.94461 11.2637 4.52999 11.2599C5.14521 11.2567 5.7544 11.1271 6.32577 10.8778L15.913 21.3598L18.3172 23.9803H19.654L20.9809 22.5281V21.0649L20.5718 20.6174ZM7.50061 14.485L10.233 17.4708L4.25783 24H2.41115L1.51041 23.0157V21.0143L7.50061 14.485ZM24 7.92301L20.3819 11.8766L17.7846 9.21898L15.0222 12.2376L12.2898 9.25182L15.0372 6.23323L11.7943 2.68978L13.1606 1L17.6646 1.98437L24 7.92301Z"
            fill={bgColor ? bgColor : 'black'}
          />
        </svg>
      </div>
    </MyTooltip>
  );
}

export default IconModify;
