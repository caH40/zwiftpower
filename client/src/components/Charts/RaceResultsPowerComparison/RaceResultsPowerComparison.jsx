import { memo, useMemo, useRef } from 'react';
import { useSelector } from 'react-redux';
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

const formatDuration = (seconds) =>
  seconds < 60 ? `${seconds} сек` : `${seconds / 60} мин`;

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
function RaceResultsPowerComparison({ selectedResults }) {
  const { isPortrait } = useScreenOrientation();
  const { column } = useSelector((state) => state.filterWatts.value);
  const powerSource = useSelector((state) => state.filterPowerSource.value);
  const tooltipRef = useRef(null);

  const { data, options } = useMemo(() => {
    const curves = [...selectedResults.values()]
      .map((result) => ({
        label: getRiderName(result),
        points: getCpBestEfforts(result, powerSource)
          .map((effort) => ({
            duration: Number(effort.duration),
            value: effort[column]?.value,
          }))
          .filter(
            ({ duration, value }) =>
              Number.isFinite(duration) &&
              value !== null &&
              value !== undefined &&
              Number.isFinite(Number(value))
          )
          .map(({ duration, value }) => ({ duration, value: Number(value) }))
          .sort((a, b) => a.duration - b.duration),
      }))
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

    return {
      data: {
        labels: durations.map(formatDuration),
        datasets,
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        aspectRatio: isPortrait ? 1 / 1.45 : 2.5,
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
            title: {
              display: !isPortrait,
              text: 'Длительность',
              font: { weight: 400, size: 14 },
            },
            ticks: {
              font: { size: isPortrait ? 11 : 14 },
            },
          },
          y: {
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
  }, [column, isPortrait, powerSource, selectedResults]);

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
