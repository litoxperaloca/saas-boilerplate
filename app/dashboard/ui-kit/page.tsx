'use client';

import { useState } from 'react';
import { Bot, Rocket } from 'lucide-react';
import { getDictionary } from '@/lib/i18n';
import { useSitePreferences } from '@/hooks/use-site-preferences';
import { featureFlags } from '@/lib/feature-flags';
import {
  Badge,
  BarChart,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  ChartCard,
  DataTable,
  DateRangePicker,
  DonutChart,
  EmptyState,
  FiltersBar,
  Input,
  KpiCard,
  KpiGrid,
  LineChart,
  Modal,
  Pagination,
  PageHeader,
  SparklineChart,
  StatCard,
  type DataTableColumn,
  Textarea,
} from '@/components/ui';

interface UiKitTableRow {
  id: string;
  project: string;
  owner: string;
  status: 'Active' | 'Paused' | 'Draft';
  createdAt: string;
}

export default function UiKitPage() {
  const { locale } = useSitePreferences();
  const t = getDictionary(locale);
  const [showModal, setShowModal] = useState(false);
  const [tableQuery, setTableQuery] = useState('');
  const [tableFrom, setTableFrom] = useState('');
  const [tableTo, setTableTo] = useState('');
  const [tablePage, setTablePage] = useState(1);
  const [tablePageSize, setTablePageSize] = useState(5);

  if (!featureFlags.enableUiKit) {
    return (
      <div className="text-sm text-[var(--text-secondary)]">
        Feature disabled by flag: NEXT_PUBLIC_FEATURE_UI_KIT
      </div>
    );
  }
  const trendData = [
    { label: 'Mon', value: 4 },
    { label: 'Tue', value: 7 },
    { label: 'Wed', value: 3 },
    { label: 'Thu', value: 8 },
    { label: 'Fri', value: 6 },
    { label: 'Sat', value: 5 },
    { label: 'Sun', value: 9 },
  ];
  const monthlyData = [
    { label: 'Jan', value: 14 },
    { label: 'Feb', value: 12 },
    { label: 'Mar', value: 20 },
    { label: 'Apr', value: 18 },
    { label: 'May', value: 24 },
    { label: 'Jun', value: 22 },
  ];
  const sourceData = [
    { label: 'API', value: 54 },
    { label: 'Web', value: 33 },
    { label: 'Mobile', value: 19 },
    { label: 'Batch', value: 12 },
  ];
  const tableRows: UiKitTableRow[] = [
    { id: 'p1', project: 'Customer Portal', owner: 'Ana', status: 'Active', createdAt: '2026-04-02' },
    { id: 'p2', project: 'Billing Sync', owner: 'Luis', status: 'Paused', createdAt: '2026-03-24' },
    { id: 'p3', project: 'AI Assistant', owner: 'Maria', status: 'Active', createdAt: '2026-03-17' },
    { id: 'p4', project: 'Partner API', owner: 'Nico', status: 'Draft', createdAt: '2026-02-05' },
    { id: 'p5', project: 'Ops Console', owner: 'Ana', status: 'Active', createdAt: '2026-01-28' },
    { id: 'p6', project: 'Growth Site', owner: 'Leo', status: 'Paused', createdAt: '2026-01-14' },
  ];

  const filteredTableRows = tableRows.filter((row) => {
    const q = tableQuery.trim().toLowerCase();
    if (q && !`${row.project} ${row.owner} ${row.status}`.toLowerCase().includes(q)) {
      return false;
    }
    const createdMs = new Date(`${row.createdAt}T00:00:00`).getTime();
    if (tableFrom) {
      const fromMs = new Date(`${tableFrom}T00:00:00`).getTime();
      if (createdMs < fromMs) return false;
    }
    if (tableTo) {
      const toMs = new Date(`${tableTo}T23:59:59.999`).getTime();
      if (createdMs > toMs) return false;
    }
    return true;
  });

  const tableTotalPages = Math.max(1, Math.ceil(filteredTableRows.length / tablePageSize));
  const safeTablePage = Math.min(Math.max(tablePage, 1), tableTotalPages);
  const tablePageRows = filteredTableRows.slice(
    (safeTablePage - 1) * tablePageSize,
    safeTablePage * tablePageSize,
  );

  const tableColumns: DataTableColumn<UiKitTableRow>[] = [
    { id: 'project', header: 'Project', accessor: 'project' },
    { id: 'owner', header: 'Owner', accessor: 'owner' },
    {
      id: 'status',
      header: 'Status',
      cell: (row) => (
        <Badge
          variant={
            row.status === 'Active'
              ? 'success'
              : row.status === 'Paused'
                ? 'warning'
                : 'neutral'
          }
        >
          {row.status}
        </Badge>
      ),
    },
    {
      id: 'createdAt',
      header: 'Created',
      cell: (row) => new Date(`${row.createdAt}T00:00:00`).toLocaleDateString(locale),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.dashboard.navUiKit || 'UI Kit'}
        description={t.dashboard.uiKitDescription}
        actions={
          <Button variant="outline" onClick={() => setShowModal(true)}>
            <Rocket size={14} />
            Open Demo Modal
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Components" value="9+" helperText="Base primitives in this template" />
        <StatCard label="Theme" value="Dark/Light" helperText="Driven by CSS variables" />
        <StatCard label="i18n" value="en/es/pt" helperText="Ready for extension" />
      </div>

      <KpiGrid>
        <KpiCard title="MRR" value="$48.2k" subtitle="Monthly recurring revenue" trend={{ label: '+12.6%', direction: 'up' }} />
        <KpiCard title="Churn" value="1.8%" subtitle="Customer churn rate" trend={{ label: '-0.4%', direction: 'up' }} />
        <KpiCard title="Avg. latency" value="286ms" subtitle="API response time" trend={{ label: '-9.2%', direction: 'up' }} />
        <KpiCard title="Error rate" value="0.42%" subtitle="Failed requests" trend={{ label: '+0.05%', direction: 'down' }} />
      </KpiGrid>

      <div className="grid gap-4 xl:grid-cols-3">
        <ChartCard title="Line + Sparkline" description="Weekly trend components">
          <div className="space-y-3">
            <SparklineChart data={trendData.map((item) => item.value)} emptyLabel={t.dashboard.chartNoData} />
            <LineChart data={trendData} height={170} emptyLabel={t.dashboard.chartNoData} />
          </div>
        </ChartCard>
        <ChartCard title="Bar chart" description="Monthly totals">
          <BarChart data={monthlyData} height={210} emptyLabel={t.dashboard.chartNoData} />
        </ChartCard>
        <ChartCard title="Donut chart" description="Traffic source split">
          <DonutChart data={sourceData} centerLabel="Total" centerValue="118" emptyLabel={t.dashboard.chartNoData} />
        </ChartCard>
      </div>

      <ChartCard title="Data table primitives" description="Search + date range + pagination pattern">
        <div className="space-y-3">
          <FiltersBar
            searchValue={tableQuery}
            onSearchChange={(value) => {
              setTableQuery(value);
              setTablePage(1);
            }}
            searchPlaceholder={t.dashboard.filterSearchPlaceholder}
            onReset={() => {
              setTableQuery('');
              setTableFrom('');
              setTableTo('');
              setTablePage(1);
            }}
            resetLabel={t.dashboard.filterReset}
            rightContent={
              <DateRangePicker
                from={tableFrom}
                to={tableTo}
                onFromChange={(value) => {
                  setTableFrom(value);
                  setTablePage(1);
                }}
                onToChange={(value) => {
                  setTableTo(value);
                  setTablePage(1);
                }}
                fromLabel={t.dashboard.filterDateFrom}
                toLabel={t.dashboard.filterDateTo}
              />
            }
          />
          <DataTable
            data={tablePageRows}
            columns={tableColumns}
            rowKey={(row) => row.id}
            emptyLabel={t.dashboard.tableNoResults}
          />
          <Pagination
            totalItems={filteredTableRows.length}
            page={safeTablePage}
            pageSize={tablePageSize}
            onPageChange={setTablePage}
            onPageSizeChange={(size) => {
              setTablePageSize(size);
              setTablePage(1);
            }}
            labels={{
              rowsPerPage: t.dashboard.paginationRowsPerPage,
              page: t.dashboard.paginationPage,
              prev: t.dashboard.paginationPrev,
              next: t.dashboard.paginationNext,
            }}
          />
        </div>
      </ChartCard>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Buttons & Badges</CardTitle>
            <CardDescription>Common action styles for CRUD, wizards, and agent views.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Button>Primary</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="danger">Danger</Button>
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge>Neutral</Badge>
              <Badge variant="success">Success</Badge>
              <Badge variant="warning">Warning</Badge>
              <Badge variant="danger">Danger</Badge>
              <Badge variant="info">Info</Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Form Primitives</CardTitle>
            <CardDescription>Reusable input patterns with theme-safe focus states.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Input placeholder="Project name" />
            <Input type="email" placeholder="Contact email" />
            <Textarea rows={5} placeholder="Describe the project scope..." />
          </CardContent>
          <CardFooter className="justify-end">
            <Button size="sm" variant="secondary">
              Cancel
            </Button>
            <Button size="sm">Save</Button>
          </CardFooter>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Empty State Pattern</CardTitle>
          <CardDescription>Ready for onboarding, no-data screens, and first-run UX.</CardDescription>
        </CardHeader>
        <CardContent>
          <EmptyState
            title="No workflows yet"
            description="Create your first workflow to start automating tasks."
            action={
              <Button size="sm">
                <Bot size={14} />
                Create Workflow
              </Button>
            }
          />
        </CardContent>
      </Card>

      <Modal
        open={showModal}
        onClose={() => setShowModal(false)}
        title="Reusable Modal"
        description="This modal component is shared and configurable for any feature."
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setShowModal(false)}>
              Close
            </Button>
            <Button onClick={() => setShowModal(false)}>Confirm</Button>
          </div>
        }
      >
        <p className="text-sm text-[var(--text-secondary)]">
          You can reuse this modal for confirmations, settings, forms, or agent tool interactions.
        </p>
      </Modal>
    </div>
  );
}
