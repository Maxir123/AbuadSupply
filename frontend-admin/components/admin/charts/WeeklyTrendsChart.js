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
    <ChartContainer 
      config={chartConfig} 
      className="h-[160px] sm:h-[200px] md:h-[250px] lg:h-[300px] w-full px-0.5 sm:px-1 md:px-2"
    >
      <AreaChart
        accessibilityLayer
        data={trends}
        margin={{ left: 2, right: 2, top: 4, bottom: 4 }}
      >
        <CartesianGrid vertical={false} strokeOpacity={0.3} />
        <XAxis
          dataKey="date"
          tickLine={false}
          axisLine={false}
          tickMargin={4}
          tickFormatter={(value) => value.slice(0, 3)}
          tick={{ fontSize: 8 }}
        />
        <YAxis
          yAxisId="left"
          tickLine={false}
          axisLine={false}
          tickFormatter={(value) => `₦${(value / 100000).toFixed(0)}k`}
          tick={{ fontSize: 8 }}
        />
        <YAxis
          yAxisId="right"
          orientation="right"
          tickLine={false}
          axisLine={false}
          tick={{ fontSize: 8 }}
        />
        <ChartTooltip
          cursor={false}
          content={<ChartTooltipContent indicator="line" className="text-[10px] sm:text-xs" />}
        />
        <Area
          yAxisId="left"
          dataKey="sales"
          type="monotone"
          fill="var(--color-sales)"
          fillOpacity={0.3}
          stroke="var(--color-sales)"
          strokeWidth={1.5}
        />
        <Area
          yAxisId="right"
          dataKey="orders"
          type="monotone"
          fill="var(--color-orders)"
          fillOpacity={0.3}
          stroke="var(--color-orders)"
          strokeWidth={1.5}
        />
      </AreaChart>
    </ChartContainer>
  );
};

export default WeeklyTrendsChart;