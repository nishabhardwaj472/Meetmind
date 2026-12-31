import { Bar, CartesianGrid, ComposedChart, Line, XAxis, YAxis } from 'recharts'
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart'
import type { ActivityPoint } from '@/data/types'

const chartConfig = {
  meetings: { label: 'Meetings', color: 'var(--chart-1)' },
  hours: { label: 'Hours processed', color: 'var(--chart-2)' },
} satisfies ChartConfig

export function ActivityChart({ data, className }: { data: ActivityPoint[]; className?: string }) {
  return (
    <ChartContainer config={chartConfig} className={className ?? 'h-64 w-full'}>
      <ComposedChart data={data} margin={{ left: 0, right: 8, top: 12, bottom: 0 }}>
        <defs>
          <linearGradient id="activity-bar" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.95} />
            <stop offset="100%" stopColor="var(--chart-2)" stopOpacity={0.35} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} strokeDasharray="4 6" />
        <XAxis
          dataKey="week"
          tickLine={false}
          axisLine={false}
          tickMargin={10}
          fontSize={11}
        />
        <YAxis tickLine={false} axisLine={false} width={38} fontSize={11} allowDecimals={false} />
        <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="line" />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar
          dataKey="meetings"
          fill="url(#activity-bar)"
          radius={[6, 6, 2, 2]}
          barSize={18}
          name="Meetings"
        />
        <Line
          type="monotone"
          dataKey="hours"
          stroke="var(--chart-3)"
          strokeWidth={2}
          strokeDasharray="5 5"
          dot={{ r: 3, fill: 'var(--card)', strokeWidth: 2 }}
          activeDot={{ r: 4 }}
          name="Hours processed"
        />
      </ComposedChart>
    </ChartContainer>
  )
}
