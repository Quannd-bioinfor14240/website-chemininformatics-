import { memo } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  RadialLinearScale,
  Filler,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar, Line, Doughnut, Radar, Pie } from 'react-chartjs-2';

// Register all Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  RadialLinearScale,
  Filler,
  Title,
  Tooltip,
  Legend
);

// Default theme matching VGN design
const VGN_COLORS = [
  '#2E90FF', '#2ECC71', '#FF9F43', '#A855F7',
  '#EF4444', '#06B6D4', '#F59E0B', '#EC4899',
  '#8B5CF6', '#10B981', '#3B82F6', '#F97316',
];

const defaultOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      labels: {
        font: { family: 'Inter, sans-serif', size: 11 },
        color: '#475569',
        padding: 12,
      },
    },
    title: {
      font: { family: 'Inter, sans-serif', size: 13, weight: 'bold' },
      color: '#0a2540',
      padding: { bottom: 16 },
    },
    tooltip: {
      backgroundColor: 'rgba(10, 37, 64, 0.9)',
      titleFont: { family: 'Inter, sans-serif', size: 12 },
      bodyFont: { family: 'Inter, sans-serif', size: 11 },
      cornerRadius: 6,
      padding: 10,
    },
  },
  scales: {
    x: {
      grid: { color: 'rgba(0,0,0,0.04)' },
      ticks: { font: { family: 'Inter, sans-serif', size: 10 }, color: '#64748b' },
    },
    y: {
      grid: { color: 'rgba(0,0,0,0.06)' },
      ticks: { font: { family: 'Inter, sans-serif', size: 10 }, color: '#64748b' },
    },
  },
};

/**
 * VGNChart — Wrapper for Chart.js with VGN design theme
 *
 * Props:
 *  - type: 'bar' | 'line' | 'doughnut' | 'radar' | 'pie'
 *  - data: Chart.js data object
 *  - options: Chart.js options (merged with defaults)
 *  - title: string — chart title
 *  - height: number (default 300)
 */
function VGNChart({ type = 'bar', data, options = {}, title, height = 300 }) {
  const mergedOptions = {
    ...defaultOptions,
    ...options,
    plugins: {
      ...defaultOptions.plugins,
      ...(options.plugins || {}),
      title: {
        ...defaultOptions.plugins.title,
        ...(options.plugins?.title || {}),
        display: !!title,
        text: title || '',
      },
    },
  };

  // Remove scales for radial/arc charts
  if (['doughnut', 'pie', 'radar'].includes(type)) {
    delete mergedOptions.scales;
  }

  // Auto-assign VGN colors if not provided
  const coloredData = {
    ...data,
    datasets: (data.datasets || []).map((ds, i) => ({
      ...ds,
      backgroundColor: ds.backgroundColor || (
        ['doughnut', 'pie'].includes(type)
          ? VGN_COLORS
          : VGN_COLORS[i % VGN_COLORS.length] + '99'
      ),
      borderColor: ds.borderColor || VGN_COLORS[i % VGN_COLORS.length],
      borderWidth: ds.borderWidth ?? (['doughnut', 'pie'].includes(type) ? 2 : 2),
    })),
  };

  const ChartComponent = { bar: Bar, line: Line, doughnut: Doughnut, radar: Radar, pie: Pie }[type] || Bar;

  return (
    <div style={{ height, position: 'relative' }}>
      <ChartComponent data={coloredData} options={mergedOptions} />
    </div>
  );
}

export { VGN_COLORS };
export default memo(VGNChart);
