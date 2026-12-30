import { WithSkiaWeb } from '@shopify/react-native-skia/lib/module/web';

import type { LineChartProps } from './LineChart.native';

/** A browser has to download the drawing engine before the chart code can load. */
export function LineChart(props: LineChartProps) {
  return (
    <WithSkiaWeb
      componentProps={props}
      getComponent={async () => ({ default: (await import('./LineChart.native')).LineChart })}
      opts={{ locateFile: (file) => `/${file}` }}
    />
  );
}
