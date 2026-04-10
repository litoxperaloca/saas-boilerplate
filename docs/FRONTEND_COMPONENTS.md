# Frontend Reusable Components

This template includes reusable components in `components/ui` designed for generated projects.

## Import Pattern

```tsx
import { Button, Card, CardContent, PageHeader } from '@/components/ui';
```

## Core Primitives

- `Button`:
  - variants: `primary | secondary | outline | ghost | danger`
  - sizes: `sm | md | lg | icon`
  - supports `loading` and `asChild`
- `Input`
- `Textarea`
- `Badge`
- `Modal`
- `EmptyState`
- `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter`
- `PageHeader`
- `StatCard`
- `DataTable`
- `Pagination`
- `FiltersBar`
- `DateRangePicker`

## KPI Components

- `KpiCard`:
  - props: `title`, `value`, `subtitle`, `icon`, `trend`
  - trend supports direction: `up | down | neutral`
- `KpiGrid`:
  - responsive KPI layout wrapper

## Chart Components

- `ChartCard`: standard card wrapper for chart sections
- `SparklineChart`
- `LineChart`
- `BarChart`
- `DonutChart`

All charts are dependency-free (SVG/CSS), theme-aware, and support empty-state labels.

## Example: KPI + Charts

```tsx
import {
  ChartCard,
  KpiCard,
  KpiGrid,
  LineChart,
  BarChart,
  DonutChart,
} from '@/components/ui';

const trend = [
  { label: 'Mon', value: 3 },
  { label: 'Tue', value: 8 },
  { label: 'Wed', value: 6 },
];

<KpiGrid>
  <KpiCard title="Revenue" value="$12.4k" trend={{ label: '+8.2%', direction: 'up' }} />
  <KpiCard title="Churn" value="1.6%" trend={{ label: '-0.3%', direction: 'up' }} />
</KpiGrid>

<ChartCard title="Weekly trend">
  <LineChart data={trend} />
</ChartCard>
```

## Existing Reference Screens

- `app/dashboard/page.tsx`: real KPI + chart usage with live post data
- `app/dashboard/ui-kit/page.tsx`: visual component showcase and quick copy source
- `components/agent-interface.tsx`: complex modal/action panel usage
