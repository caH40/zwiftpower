import React, { useEffect, useState } from 'react';
import styled, { css, keyframes } from 'styled-components';

import useRatioBoxValue from '../../hook/useRatioBoxValue';
import MyTooltip from '../../HOC/MyTooltip';
import { getTimerLocal } from '../../utils/date-local';
import {
  cpBoxFillDurationMs,
  cpBoxFireBackground,
  cpBoxFireGlow,
} from '../../assets/constants';

const Wrapper = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 0 15px;
  align-items: center;
`;
const Title = styled.h5`
  font-weight: 400;
  font-size: 11px;
  letter-spacing: 0.03em;
`;

const Block = styled.div`
  flex: 0 0 160px;
  height: 20px;
  background-color: #ffffff;
  border: 1px solid
    ${(props) =>
      props.$isFire ? '#ff7c00' : props.$myLabel === 'watts' ? '#6d809d' : '#30872e'};
  border-radius: 0.4em;
  overflow: hidden;
  box-shadow: ${(props) => (props.$isFire ? '0 0 6px rgba(255, 124, 0, 0.55)' : 'none')};
  transition:
    border-color 250ms,
    box-shadow 250ms;
`;

const showBar = (width) => keyframes`
from {
  width: 32px;
}
to {
  width: ${width}px;
}
`;

const Bar = styled.div`
  position: relative;
  min-width: 32px;
  max-width: 158px;
  height: 100%;
  border-radius: 0 0.35em 0.35em 0;
  background: ${(props) =>
    props.$isFire ? cpBoxFireBackground : props.$myLabel === 'watts' ? '#6d809d' : '#30872e'};
  text-align: right;
  animation: ${(props) => showBar(props.$myWidth)} ${cpBoxFillDurationMs}ms ease-out;
  width: ${(props) => props.$myWidth}px;
  box-shadow: ${(props) => (props.$isFire ? cpBoxFireGlow : 'none')};
  transition:
    background 250ms,
    box-shadow 250ms;
  & > span {
    position: relative;
    z-index: 1;
    font-weight: 500;
    font-size: 11px;
    line-height: 13px;
    color: #ffffff;
    padding: 2px 5px 2px 2px;
    cursor: default;
  }
  ${(props) =>
    props.$isFire &&
    css`
      & > span {
        text-shadow: 0 1px 2px rgba(0, 0, 0, 0.45);
      }
    `}
  &:hover {
    opacity: 0.8;
  }
`;

function CPBox({ value = 0, duration, date, name, label, weightInGrams, isFire }) {
  // Бар становится огненным после завершения анимации заполнения.
  const [isFilled, setIsFilled] = useState(false);

  useEffect(() => {
    if (!isFire) {
      setIsFilled(false);
      return undefined;
    }

    const timer = setTimeout(() => setIsFilled(true), cpBoxFillDurationMs);

    return () => clearTimeout(timer);
  }, [isFire]);

  const fireActive = isFire && isFilled;

  // Вес райдера, по которому рассчитана удельная мощность (только для бара «вт/кг»).
  const weightInKilogram = weightInGrams > 0 ? Math.round(weightInGrams / 100) / 10 : null;
  const weightText =
    label === 'wattsPerKg' && weightInKilogram ? ` · вес ${weightInKilogram} кг` : '';

  const dateCP = date ? `${getTimerLocal(date, 'DDMMYY')}, ${name}${weightText}` : 'нет данных';
  const title = duration <= 60 ? `${duration} сек` : `${duration / 60} мин`;
  const ratio = useRatioBoxValue(duration, label);
  return (
    <Wrapper>
      <Title>{title}</Title>
      <MyTooltip tooltip={dateCP}>
        <Block $myLabel={label} $isFire={fireActive}>
          <Bar $myWidth={160 * value * ratio} $myLabel={label} $isFire={fireActive}>
            <span>{value}</span>
          </Bar>
        </Block>
      </MyTooltip>
    </Wrapper>
  );
}

export default CPBox;
