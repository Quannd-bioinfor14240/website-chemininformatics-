import { memo, lazy, Suspense } from 'react';

const Plot = lazy(() => import('react-plotly.js'));

// VGN color palette
const VGN_COLORS = [
  '#2E90FF', '#2ECC71', '#FF9F43', '#A855F7',
  '#EF4444', '#06B6D4', '#F59E0B', '#EC4899',
  '#8B5CF6', '#10B981', '#3B82F6', '#F97316',
];

const defaultLayout = {
  font: { family: 'Inter, sans-serif', color: '#475569' },
  paper_bgcolor: 'transparent',
  plot_bgcolor: 'rgba(0,0,0,0)',
  margin: { t: 40, r: 20, b: 50, l: 60 },
  hoverlabel: {
    bgcolor: 'rgba(10, 37, 64, 0.92)',
    font: { family: 'Inter, sans-serif', size: 12, color: '#fff' },
    bordercolor: 'transparent',
  },
  xaxis: {
    gridcolor: 'rgba(0,0,0,0.06)',
    zerolinecolor: 'rgba(0,0,0,0.1)',
  },
  yaxis: {
    gridcolor: 'rgba(0,0,0,0.06)',
    zerolinecolor: 'rgba(0,0,0,0.1)',
  },
};

const defaultConfig = {
  displayModeBar: true,
  modeBarButtonsToRemove: ['lasso2d', 'select2d', 'sendDataToCloud'],
  displaylogo: false,
  responsive: true,
};

/**
 * VGNPlotly — Wrapper for Plotly.js with VGN design theme
 *
 * Props:
 *  - data: Plotly data array
 *  - layout: Plotly layout object (merged with defaults)
 *  - config: Plotly config (merged with defaults)
 *  - title: string — chart title
 *  - height: number (default 400)
 *  - width: string (default '100%')
 */
function VGNPlotly({ data, layout = {}, config = {}, title, height = 400, width = '100%' }) {
  const mergedLayout = {
    ...defaultLayout,
    ...layout,
    title: title ? {
      text: title,
      font: { family: 'Inter, sans-serif', size: 14, color: '#0a2540', weight: 'bold' },
      x: 0.02,
    } : layout.title,
    height,
    width: undefined, // let responsive handle width
  };

  const mergedConfig = { ...defaultConfig, ...config };

  // Auto-assign colors if not set
  const coloredData = data.map((trace, i) => ({
    ...trace,
    marker: {
      ...trace.marker,
      color: trace.marker?.color || VGN_COLORS[i % VGN_COLORS.length],
    },
  }));

  return (
    <div style={{ width }}>
      <Suspense
        fallback={
          <div style={{ height, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{
              width: 24, height: 24, borderRadius: '50%',
              border: '2px solid #2E90FF', borderTopColor: 'transparent',
              animation: 'spin 0.8s linear infinite',
            }} />
          </div>
        }
      >
        <Plot
          data={coloredData}
          layout={mergedLayout}
          config={mergedConfig}
          style={{ width: '100%', height }}
          useResizeHandler
        />
      </Suspense>
    </div>
  );
}

export { VGN_COLORS };
export default memo(VGNPlotly);
