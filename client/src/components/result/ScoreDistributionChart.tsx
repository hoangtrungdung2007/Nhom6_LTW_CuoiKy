import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ScoreDistributionBin } from '../../types/result';

interface ScoreDistributionChartProps {
  distribution: ScoreDistributionBin[];
}

const BAR_COLORS = ['#f43f5e', '#f97316', '#eab308', '#3b82f6', '#10b981'];

export default function ScoreDistributionChart({
  distribution,
}: ScoreDistributionChartProps) {
  return (
    <div className="rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-4 sm:p-6 shadow-sm">
      <div className="mb-4">
        <h2 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white">
          Biểu đồ phổ điểm
        </h2>
        <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
          Phân bố số lượng thí sinh theo từng khoảng điểm (thang 10)
        </p>
      </div>

      <div className="h-64 sm:h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={distribution}
            margin={{ top: 10, right: 16, left: -12, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
            <XAxis
              dataKey="range"
              tick={{ fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              formatter={(value) => [`${value ?? 0} thí sinh`, 'Số lượng']}
              labelFormatter={(label) => `Khoảng điểm: ${label}`}
              contentStyle={{
                borderRadius: '8px',
                border: '1px solid #e5e7eb',
                fontSize: '13px',
              }}
            />
            <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={56}>
              {distribution.map((entry, index) => (
                <Cell
                  key={entry.range}
                  fill={BAR_COLORS[index % BAR_COLORS.length]}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}