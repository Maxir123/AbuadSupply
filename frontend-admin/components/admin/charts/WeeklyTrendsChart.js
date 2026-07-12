import React from "react";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";

const WeeklyTrendsChart = ({ trends }) => {
  const chartConfig = {
    sales: {
      label: "Sales (NGN)",
      color: "hsl(var(--primary))",
    },
    orders: {
      label: "Orders",
      color: "hsl(var(--destructive))",
    },
  };

  return (
    <ChartContainer config={chartConfig} className="min-h-[300px] w-full">
      <AreaChart
        accessibilityLayer
        data={trends}
        margin={{
          left: 12,
          right: 12,
          top: 12,
          bottom: 12,
        }}
      >
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="date"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          tickFormatter={(value) => value.slice(0, 3)}
        />
        <YAxis
          yAxisId="left"
          tickLine={false}
          axisLine={false}
          tickFormatter={(value) => `₦${(value / 1000).toFixed(0)}k`}
        />
        <YAxis
          yAxisId="right"
          orientation="right"
          tickLine={false}
          axisLine={false}
        />
        <ChartTooltip
          cursor={false}
          content={<ChartTooltipContent indicator="line" />}
        />
        <Area
          yAxisId="left"
          dataKey="sales"
          type="monotone"
          fill="var(--color-sales)"
          fillOpacity={0.4}
          stroke="var(--color-sales)"
          strokeWidth={2}
        />
        <Area
          yAxisId="right"
          dataKey="orders"
          type="monotone"
          fill="var(--color-orders)"
          fillOpacity={0.4}
          stroke="var(--color-orders)"
          strokeWidth={2}
        />
      </AreaChart>
    </ChartContainer>
  );
};

export default WeeklyTrendsChart;
