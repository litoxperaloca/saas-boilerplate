'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Activity, BarChart3, FileText, Users } from 'lucide-react';
import { getDictionary } from '@/lib/i18n';
import { useSitePreferences } from '@/hooks/use-site-preferences';
import {
  Badge,
  BarChart,
  Button,
  ChartCard,
  DataTable,
  DateRangePicker,
  DonutChart,
  EmptyState,
  FiltersBar,
  KpiCard,
  KpiGrid,
  LineChart,
  Pagination,
  PageHeader,
  SparklineChart,
  type DataTableColumn,
} from '@/components/ui';

interface Post {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  author: {
    name: string;
    email: string;
  };
}

const monthStart = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1);

export default function Dashboard() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAuthor, setSelectedAuthor] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const { locale } = useSitePreferences();
  const t = getDictionary(locale);

  useEffect(() => {
    const fetchPosts = async () => {
      try {
        const res = await fetch('/api/posts');
        if (res.ok) {
          const data = await res.json();
          setPosts(data.posts);
        }
      } catch (error) {
        console.error('Failed to fetch posts', error);
      } finally {
        setLoading(false);
      }
    };

    fetchPosts();
  }, []);

  if (loading) {
    return <div className="text-[var(--text-secondary)]">{t.dashboard.loadingPosts}</div>;
  }

  const now = new Date();
  const currentMonthStart = monthStart(now);
  const previousMonthStart = monthStart(new Date(now.getFullYear(), now.getMonth() - 1, 1));
  const previousMonthEnd = currentMonthStart;

  const postsThisMonth = posts.filter((post) => new Date(post.createdAt) >= currentMonthStart).length;
  const postsLastMonth = posts.filter((post) => {
    const created = new Date(post.createdAt);
    return created >= previousMonthStart && created < previousMonthEnd;
  }).length;

  const monthlyDeltaRaw =
    postsLastMonth === 0 ? (postsThisMonth > 0 ? 100 : 0) : ((postsThisMonth - postsLastMonth) / postsLastMonth) * 100;
  const monthlyDelta = Number.isFinite(monthlyDeltaRaw) ? monthlyDeltaRaw : 0;
  const monthlyTrendDirection = monthlyDelta > 0 ? 'up' : monthlyDelta < 0 ? 'down' : 'neutral';
  const monthlyTrendLabel = `${monthlyDelta > 0 ? '+' : ''}${monthlyDelta.toFixed(1)}% ${t.dashboard.chartVsLastMonth}`;

  const uniqueAuthors = new Set(posts.map((post) => post.author.email)).size;

  const dailySeries = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - (6 - index));
    const nextDate = new Date(date);
    nextDate.setDate(nextDate.getDate() + 1);
    const count = posts.filter((post) => {
      const created = new Date(post.createdAt);
      return created >= date && created < nextDate;
    }).length;
    return {
      label: date.toLocaleDateString(locale, { weekday: 'short' }),
      value: count,
    };
  });

  const monthlySeries = Array.from({ length: 6 }, (_, index) => {
    const base = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
    const start = monthStart(base);
    const end = monthStart(new Date(base.getFullYear(), base.getMonth() + 1, 1));
    const count = posts.filter((post) => {
      const created = new Date(post.createdAt);
      return created >= start && created < end;
    }).length;
    return {
      label: start.toLocaleDateString(locale, { month: 'short' }),
      value: count,
    };
  });

  const postsByAuthorMap = posts.reduce((map, post) => {
    const key = post.author.name || post.author.email;
    map.set(key, (map.get(key) || 0) + 1);
    return map;
  }, new Map<string, number>());

  const authorDistribution = Array.from(postsByAuthorMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([label, value]) => ({ label, value }));

  const authorOptions = Array.from(
    new Set(posts.map((post) => (post.author.name || post.author.email).trim()).filter(Boolean)),
  ).sort((a, b) => a.localeCompare(b));

  const filteredPosts = posts.filter((post) => {
    const authorName = post.author.name || post.author.email;
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      const haystack = `${post.title} ${post.content} ${authorName}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    if (selectedAuthor !== 'all' && authorName !== selectedAuthor) return false;

    const createdMs = new Date(post.createdAt).getTime();
    if (fromDate) {
      const fromMs = new Date(`${fromDate}T00:00:00`).getTime();
      if (createdMs < fromMs) return false;
    }
    if (toDate) {
      const toMs = new Date(`${toDate}T23:59:59.999`).getTime();
      if (createdMs > toMs) return false;
    }
    return true;
  });

  const totalFiltered = filteredPosts.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / pageSize));
  const currentPage = Math.min(Math.max(page, 1), totalPages);
  const paginatedPosts = filteredPosts.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  useEffect(() => {
    setPage(1);
  }, [searchQuery, selectedAuthor, fromDate, toDate, pageSize]);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const tableColumns: DataTableColumn<Post>[] = [
    {
      id: 'title',
      header: t.dashboard.tableColumnTitle,
      cell: (post) => (
        <div className="max-w-[360px]">
          <p className="font-medium text-[var(--text-primary)]">{post.title}</p>
          <p className="mt-0.5 truncate text-xs text-[var(--text-secondary)]">{post.content}</p>
        </div>
      ),
    },
    {
      id: 'author',
      header: t.dashboard.tableColumnAuthor,
      cell: (post) => post.author.name || post.author.email,
    },
    {
      id: 'publishedAt',
      header: t.dashboard.tableColumnPublishedAt,
      cell: (post) => new Date(post.createdAt).toLocaleDateString(locale),
    },
    {
      id: 'status',
      header: t.dashboard.tableColumnStatus,
      cell: () => <Badge variant="success">{t.dashboard.tableStatusPublished}</Badge>,
    },
    {
      id: 'actions',
      header: t.dashboard.tableColumnActions,
      cell: (post) => (
        <Button asChild size="sm" variant="ghost">
          <Link href={`/dashboard/posts/${post.id}`}>{t.dashboard.tableActionOpen}</Link>
        </Button>
      ),
      cellClassName: 'text-right',
      headerClassName: 'text-right',
    },
  ];

  const totalLast7Days = dailySeries.reduce((acc, item) => acc + item.value, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.dashboard.recentPosts}
        description="Reusable content index pattern with CTA and summary metrics."
        actions={
          <Button asChild>
            <Link href="/dashboard/posts/create">{t.dashboard.createNewPost}</Link>
          </Button>
        }
      />

      <KpiGrid>
        <KpiCard
          title={t.dashboard.recentPosts}
          value={posts.length}
          subtitle={t.dashboard.kpiTenantScopedPosts}
          icon={<FileText size={16} />}
          trend={{ label: monthlyTrendLabel, direction: monthlyTrendDirection }}
        />
        <KpiCard
          title={t.dashboard.kpiCreatedThisMonth}
          value={postsThisMonth}
          subtitle={t.dashboard.kpiCurrentCalendarMonth}
          icon={<BarChart3 size={16} />}
        />
        <KpiCard
          title={t.dashboard.kpiActiveAuthors}
          value={uniqueAuthors}
          subtitle={t.dashboard.kpiUniquePostCreators}
          icon={<Users size={16} />}
        />
        <KpiCard
          title={t.dashboard.kpiLast7DaysActivity}
          value={totalLast7Days}
          subtitle={t.dashboard.kpiPostsLast7Days}
          icon={<Activity size={16} />}
        />
      </KpiGrid>

      <div className="grid gap-4 xl:grid-cols-3">
        <ChartCard
          title={t.dashboard.chart7DayTrendTitle}
          description={t.dashboard.chart7DayTrendDescription}
        >
          <div className="space-y-4">
            <SparklineChart
              data={dailySeries.map((item) => item.value)}
              emptyLabel={t.dashboard.chartNoData}
            />
            <LineChart data={dailySeries} height={190} emptyLabel={t.dashboard.chartNoData} />
          </div>
        </ChartCard>

        <ChartCard
          title={t.dashboard.chartMonthlyVolumeTitle}
          description={t.dashboard.chartMonthlyVolumeDescription}
        >
          <BarChart data={monthlySeries} height={230} emptyLabel={t.dashboard.chartNoData} />
        </ChartCard>

        <ChartCard
          title={t.dashboard.chartAuthorDistributionTitle}
          description={t.dashboard.chartAuthorDistributionDescription}
        >
          <DonutChart
            data={authorDistribution}
            centerLabel={t.dashboard.chartTotalPostsLabel}
            centerValue={posts.length}
            emptyLabel={t.dashboard.chartNoData}
          />
        </ChartCard>
      </div>

      <ChartCard title={t.dashboard.tableTitle} description={t.dashboard.tableDescription}>
        <div className="space-y-3">
          <FiltersBar
            searchValue={searchQuery}
            onSearchChange={setSearchQuery}
            searchPlaceholder={t.dashboard.filterSearchPlaceholder}
            onReset={() => {
              setSearchQuery('');
              setSelectedAuthor('all');
              setFromDate('');
              setToDate('');
            }}
            resetLabel={t.dashboard.filterReset}
            rightContent={
              <>
                <label className="flex flex-col gap-1">
                  <span className="text-xs text-[var(--text-secondary)]">{t.dashboard.tableColumnAuthor}</span>
                  <select
                    value={selectedAuthor}
                    onChange={(event) => setSelectedAuthor(event.target.value)}
                    className="h-8 min-w-[160px] rounded-md border border-[var(--border-color)] bg-[var(--surface-muted)] px-2 text-xs text-[var(--text-primary)] outline-none"
                  >
                    <option value="all">{t.dashboard.filterAuthorAll}</option>
                    {authorOptions.map((author) => (
                      <option key={author} value={author}>
                        {author}
                      </option>
                    ))}
                  </select>
                </label>
                <DateRangePicker
                  from={fromDate}
                  to={toDate}
                  onFromChange={setFromDate}
                  onToChange={setToDate}
                  fromLabel={t.dashboard.filterDateFrom}
                  toLabel={t.dashboard.filterDateTo}
                />
              </>
            }
          />

          {filteredPosts.length === 0 ? (
            <EmptyState
              title={t.dashboard.tableNoResults}
              description={t.dashboard.noPosts}
              action={
                <Button asChild size="sm">
                  <Link href="/dashboard/posts/create">{t.dashboard.createNewPost}</Link>
                </Button>
              }
            />
          ) : (
            <DataTable
              data={paginatedPosts}
              columns={tableColumns}
              rowKey={(row) => row.id}
              emptyLabel={t.dashboard.tableNoResults}
            />
          )}

          <Pagination
            totalItems={totalFiltered}
            page={currentPage}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            labels={{
              rowsPerPage: t.dashboard.paginationRowsPerPage,
              page: t.dashboard.paginationPage,
              prev: t.dashboard.paginationPrev,
              next: t.dashboard.paginationNext,
            }}
          />
        </div>
      </ChartCard>
    </div>
  );
}
