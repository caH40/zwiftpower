import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import axios from 'axios';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Legend,
  Tooltip,
} from 'chart.js';

import { serverExpress } from '../../../config/environment';
import { getCpBestEfforts } from '../../../utils/power-source';
import useScreenOrientation from '../../../hook/useScreenOrientation';

import styles from './RaceResultsPowerComparison.module.css';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Legend, Tooltip);

const POWER_CURVE_COLORS = [
  '#0f4fa8',
  '#ff7c00',
  '#2e8b57',
  '#d74444',
  '#8e44ad',
  '#008b8b',
  '#b8860b',
  '#d81b60',
  '#5d4037',
  '#7cb342',
  '#455a64',
  '#ad1457',
];

// Основные интервалы, подписи которых всегда показываем, если они есть в данных.
const MAIN_DURATION_TICKS = [5, 10, 15, 30, 60, 180, 300, 600, 1200, 2400, 3600];

// Повторяет nice-шаг Chart.js, чтобы найти границы оси Y до её построения.
const getNiceNumber = (range) => {
  const roundedRange = Math.round(range);
  const normalizedRange =
    Math.abs(range - roundedRange) <= range / 1000 ? roundedRange : range;
  const exponent = Math.floor(Math.log10(normalizedRange));
  const fraction = normalizedRange / 10 ** exponent;
  const niceFraction = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 5 ? 5 : 10;

  return niceFraction * 10 ** exponent;
};

const getAutoYAxisBounds = (dataMin, dataMax) => {
  const range = dataMax - dataMin;
  if (!Number.isFinite(range) || range <= 0) {
    return null;
  }

  const maxSpaces = 10;
  let spacing = getNiceNumber(range / maxSpaces);
  const spaces = Math.ceil(dataMax / spacing) - Math.floor(dataMin / spacing);

  if (spaces > maxSpaces) {
    spacing = getNiceNumber((spaces * spacing) / maxSpaces);
  }

  return {
    min: Math.floor(dataMin / spacing) * spacing,
    max: Math.ceil(dataMax / spacing) * spacing,
  };
};

// Уменьшаем пустые поля сверху и снизу вдвое и пропорционально уменьшаем высоту
// всей диаграммы за счёт этих полей.
const getTrimmedYAxis = (dataMin, dataMax, baseAspectRatio) => {
  const autoBounds = getAutoYAxisBounds(dataMin, dataMax);
  if (!autoBounds) {
    return { aspectRatio: baseAspectRatio };
  }

  const autoRange = autoBounds.max - autoBounds.min;
  const digits = autoRange >= 30 ? 0 : 1;
  const factor = 10 ** digits;
  const min = Math.floor((dataMin - (dataMin - autoBounds.min) / 2) * factor) / factor;
  const max = Math.ceil((dataMax + (autoBounds.max - dataMax) / 2) * factor) / factor;
  const trimmedRange = max - min;

  if (trimmedRange <= 0) {
    return { aspectRatio: baseAspectRatio };
  }

  return {
    min,
    max,
    aspectRatio: (baseAspectRatio * autoRange) / trimmedRange,
  };
};

const formatDuration = (seconds) => {
  if (seconds < 60) return `${seconds} сек`;

  const minutes = Math.floor(seconds / 60);
  const rest = Math.round(seconds % 60);

  return rest ? `${minutes} мин ${rest} сек` : `${minutes} мин`;
};

const getRiderName = (result) =>
  `${result.profileData?.firstName ?? ''} ${result.profileData?.lastName ?? ''}`.trim();

/**
 * Горизонтальная и вертикальная линии на уровне курсора в области построения графика.
 */
const hoverCrosshairPlugin = {
  id: 'powerComparisonHoverCrosshair',
  afterEvent(chart, args) {
    const { event } = args;
    const { chartArea } = chart;
    const isInside =
      event.type === 'mousemove' &&
      event.x >= chartArea.left &&
      event.x <= chartArea.right &&
      event.y >= chartArea.top &&
      event.y <= chartArea.bottom;
    const nextPoint = isInside ? { x: event.x, y: event.y } : null;
    const previousPoint = chart.$powerComparisonHoverPoint;
    const changed =
      previousPoint?.x !== nextPoint?.x || previousPoint?.y !== nextPoint?.y;
    chart.$powerComparisonHoverPoint = nextPoint;

    if (changed) {
      args.changed = true;
      chart.draw();
    }

    return changed;
  },
  afterDraw(chart) {
    const point = chart.$powerComparisonHoverPoint;

    if (!point) {
      return;
    }

    const { chartArea, ctx } = chart;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(chartArea.left, point.y);
    ctx.lineTo(chartArea.right, point.y);
    ctx.moveTo(point.x, chartArea.top);
    ctx.lineTo(point.x, chartArea.bottom);
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 5]);
    ctx.stroke();
    ctx.restore();
  },
};

/**
 * Кривые мощности выбранных райдеров по результатам текущего заезда.
 */
function RaceResultsPowerComparison({ selectedResults, eventId }) {
  const { isPortrait } = useScreenOrientation();
  const { column } = useSelector((state) => state.filterWatts.value);
  const powerSource = useSelector((state) => state.filterPowerSource.value);
  const tooltipRef = useRef(null);
  const fullCurveCacheRef = useRef(new Map());
  const [fullCurveState, setFullCurveState] = useState({
    key: null,
    items: [],
    status: 'idle',
  });

  const selectedIdsKey = useMemo(
    () =>
      [...selectedResults.keys()]
        .map(Number)
        .filter(Number.isInteger)
        .sort((a, b) => a - b)
        .join(','),
    [selectedResults]
  );

  useEffect(() => {
    if (powerSource !== 'fit' || !selectedIdsKey || !eventId) {
      return undefined;
    }

    const cachedItems = fullCurveCacheRef.current.get(selectedIdsKey);
    if (cachedItems) {
      setFullCurveState({ key: selectedIdsKey, items: cachedItems, status: 'resolved' });
      return undefined;
    }

    const controller = new AbortController();
    setFullCurveState({ key: selectedIdsKey, items: [], status: 'loading' });

    axios
      .get(`${serverExpress}/api/race/results/${eventId}/power-curve`, {
        params: { profileIds: selectedIdsKey },
        signal: controller.signal,
      })
      .then((response) => {
        const items = Array.isArray(response.data?.data) ? response.data.data : [];
        fullCurveCacheRef.current.set(selectedIdsKey, items);
        setFullCurveState({ key: selectedIdsKey, items, status: 'resolved' });
      })
      .catch((error) => {
        if (axios.isCancel(error) || error.code === 'ERR_CANCELED') {
          return;
        }
        setFullCurveState({ key: selectedIdsKey, items: [], status: 'rejected' });
      });

    return () => controller.abort();
  }, [eventId, powerSource, selectedIdsKey]);

  const { data, options } = useMemo(() => {
    const fullCurveByProfileId =
      powerSource === 'fit' && fullCurveState.key === selectedIdsKey
        ? new Map(
            fullCurveState.items.map((item) => [Number(item.profileId), item.cpBestEfforts])
          )
        : new Map();

    const mapEffortsToPoints = (efforts) =>
      efforts
        .map((effort) => {
          const rawValue = effort[column];
          const value =
            rawValue !== null && typeof rawValue === 'object' ? rawValue.value : rawValue;

          return { duration: Number(effort.duration), value };
        })
        .filter(
          ({ duration, value }) =>
            Number.isFinite(duration) &&
            value !== null &&
            value !== undefined &&
            Number.isFinite(Number(value))
        )
        .map(({ duration, value }) => ({ duration, value: Number(value) }))
        .sort((a, b) => a.duration - b.duration);

    const curves = [...selectedResults.values()]
      .map((result) => {
        const fullCurve = fullCurveByProfileId.get(Number(result.profileId));
        const fullPoints = fullCurve?.length ? mapEffortsToPoints(fullCurve) : [];
        const points = fullPoints.length
          ? fullPoints
          : mapEffortsToPoints(getCpBestEfforts(result, powerSource));

        return { label: getRiderName(result), points };
      })
      .filter((curve) => curve.points.length);

    if (!curves.length) {
      return { data: null, options: null };
    }

    const durations = [...new Set(curves.flatMap((curve) => curve.points.map((p) => p.duration)))].sort(
      (a, b) => a - b
    );

    const datasets = curves.map((curve, index) => {
      const valuesByDuration = new Map(
        curve.points.map(({ duration, value }) => [duration, value])
      );
      const color = POWER_CURVE_COLORS[index % POWER_CURVE_COLORS.length];

      return {
        label: curve.label,
        data: durations.map((duration) => valuesByDuration.get(duration) ?? null),
        borderColor: color,
        backgroundColor: color,
        fill: false,
        spanGaps: true,
        borderWidth: 2.5,
        pointRadius: 0,
        pointHoverRadius: 4,
        pointHitRadius: 8,
      };
    });

    const isWatts = column === 'watts';
    const unit = isWatts ? 'Вт' : 'Вт/кг';
    const yAxisTitle = isWatts ? 'Мощность, ватты' : 'Удельная мощность, вт/кг';
    const baseAspectRatio = isPortrait ? 1 / 1.45 : 2.5;
    const values = curves.flatMap((curve) => curve.points.map((point) => point.value));
    const yAxis = getTrimmedYAxis(
      Math.min(...values),
      Math.max(...values),
      baseAspectRatio
    );

    return {
      data: {
        labels: durations.map(formatDuration),
        datasets,
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        aspectRatio: yAxis.aspectRatio,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            display: true,
            labels: {
              color: 'black',
              usePointStyle: true,
            },
          },
          tooltip: {
            enabled: false,
            external: ({ tooltip }) => {
              const element = tooltipRef.current;

              if (!element) {
                return;
              }

              const points = (tooltip.dataPoints ?? []).filter((point) =>
                Number.isFinite(point.parsed?.y)
              );

              if (!tooltip.opacity || !points.length) {
                element.classList.remove(styles.tooltipVisible);
                element.replaceChildren();
                delete element.dataset.signature;
                return;
              }

              const signature = `${unit}|${tooltip.title?.join(' ') ?? ''}|${points
                .map((point) => `${point.datasetIndex}:${point.parsed.y}`)
                .join('|')}`;

              if (element.dataset.signature !== signature) {
                element.replaceChildren();

                const title = document.createElement('div');
                title.className = styles.tooltipTitle;
                title.textContent = tooltip.title?.join(' ') ?? '';
                element.append(title);

                const body = document.createElement('div');
                body.className = styles.tooltipBody;

                for (const point of points) {
                  const row = document.createElement('div');
                  row.className = styles.tooltipRow;

                  const marker = document.createElement('span');
                  marker.className = styles.tooltipMarker;
                  marker.style.backgroundColor =
                    point.dataset.borderColor || point.dataset.backgroundColor || '#fff';

                  const label = document.createElement('span');
                  label.className = styles.tooltipLabel;
                  label.textContent = point.dataset.label ?? '';

                  const value = document.createElement('span');
                  value.className = styles.tooltipValue;
                  value.textContent = `${Number(point.parsed.y).toLocaleString('ru-RU', {
                    maximumFractionDigits: 2,
                  })} ${unit}`;

                  row.append(marker, label, value);
                  body.append(row);
                }

                element.append(body);
                element.dataset.signature = signature;
              }

              element.classList.add(styles.tooltipVisible);
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            title: {
              display: !isPortrait,
              text: 'Длительность',
              font: { weight: 400, size: 14 },
            },
            ticks: {
              autoSkip: false,
              maxRotation: isPortrait ? 90 : 0,
              minRotation: isPortrait ? 90 : 0,
              font: { size: isPortrait ? 10 : 13 },
              callback: (_value, index) => {
                const duration = durations[index];

                return MAIN_DURATION_TICKS.includes(duration) ? formatDuration(duration) : '';
              },
            },
          },
          y: {
            ...(yAxis.min !== undefined ? { min: yAxis.min, max: yAxis.max } : {}),
            title: {
              display: !isPortrait,
              text: yAxisTitle,
              font: { weight: 400, size: 14 },
            },
            ticks: {
              font: { size: isPortrait ? 11 : 14 },
            },
          },
        },
      },
    };
  }, [
    column,
    fullCurveState.items,
    fullCurveState.key,
    isPortrait,
    powerSource,
    selectedIdsKey,
    selectedResults,
  ]);

  if (!data) {
    return null;
  }

  return (
    <section
      className={styles.wrapper}
      aria-label="Сравнение кривых мощности выбранных райдеров"
    >
      <Line
        options={options}
        data={data}
        plugins={[hoverCrosshairPlugin]}
        className={styles.chart}
      />
      <div ref={tooltipRef} className={styles.tooltip} aria-hidden="true" />
    </section>
  );
}

export default memo(RaceResultsPowerComparison);
