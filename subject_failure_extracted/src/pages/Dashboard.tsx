import { useCallback, useEffect, useState } from "react";
import {
  Users,
  BookOpen,
  AlertTriangle,
  TrendingUp,
  CheckCircle2,
  Clock,
  Cpu,
  RefreshCw,
} from "lucide-react";
import {
  C,
  mono,
  StatCard,
  SectionHeading,
  Card,
} from "../app/shared";
import {
  runOptimization,
  getInstitutionalSnapshot,
  getFaculty,
  getSections,
  getAllocations,
  getKPIHistory,
  getConflictAnalysis,
  type OptimizationResponse,
  type InstitutionalSnapshot,
  type FacultyData,
  type SectionData,
  type AllocationDetail,
  type KPIHistory,
  type ConflictAnalysis,
} from "../services/api";

export default function Dashboard() {
  const [snapshot, setSnapshot] = useState<InstitutionalSnapshot | null>(null);
  const [faculty, setFaculty] = useState<FacultyData[]>([]);
  const [sections, setSections] = useState<SectionData[]>([]);
  const [allocations, setAllocations] = useState<AllocationDetail[]>([]);
  const [kpis, setKpis] = useState<KPIHistory | null>(null);
  const [conflicts, setConflicts] = useState<ConflictAnalysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<OptimizationResponse | null>(null);
  const [runError, setRunError] = useState<string | null>(null);

  const loadDashboard = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    setLoadError(null);

    try {
      const results = await Promise.allSettled([
        getInstitutionalSnapshot(),
        getFaculty(),
        getSections(),
        getAllocations(),
        getKPIHistory(),
        getConflictAnalysis(),
      ]);

      const failures = results
        .map((item, index) => ({ item, index }))
        .filter(({ item }) => item.status === "rejected");

      if (results[0].status === "fulfilled") setSnapshot(results[0].value);
      if (results[1].status === "fulfilled") setFaculty(results[1].value);
      if (results[2].status === "fulfilled") setSections(results[2].value);
      if (results[3].status === "fulfilled") setAllocations(results[3].value);
      if (results[4].status === "fulfilled") setKpis(results[4].value);
      if (results[5].status === "fulfilled") setConflicts(results[5].value);

      if (failures.length > 0) {
        const labels = [
          "institutional snapshot",
          "faculty",
          "sections",
          "allocations",
          "KPI metrics",
          "conflict analysis",
        ];
        setLoadError(
          `Some dashboard data could not be loaded: ${failures
            .map(({ index }) => labels[index])
            .join(", ")}. Check the backend and refresh.`
        );
      }
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Dashboard loading failed.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  async function triggerRun() {
    if (faculty.length === 0 || sections.length === 0) return;

    setRunning(true);
    setRunError(null);
    setResult(null);

    try {
      const response = await runOptimization({
        specialization_required: true,
        balance_priority: 0.7,
      });

      setResult(response);

      if (response.status === "success") {
        await loadDashboard(true);
      } else {
        setRunError(
          typeof response.metrics?.error === "string"
            ? response.metrics.error
            : "The optimization did not complete successfully."
        );
      }
    } catch (error) {
      setRunError(error instanceof Error ? error.message : "Optimization failed.");
    } finally {
      setRunning(false);
    }
  }

  const totalFaculty = snapshot?.total_faculty ?? faculty.length;
  const totalSections = snapshot?.total_sections ?? sections.length;
  const totalConflicts = conflicts?.total_conflicts ?? 0;
  const utilization = snapshot?.avg_utilization ?? kpis?.metric_summary.avg_utilization ?? 0;
  const assignedSections = sections.filter((section) => section.assigned).length;
  const pendingSections = Math.max(0, totalSections - assignedSections);

  const topMatches = [...allocations]
    .sort((a, b) => b.match_quality - a.match_quality)
    .slice(0, 5);

  const hasRecords = allocations.length > 0;
  const canOptimize = faculty.length > 0 && sections.some((section) => !section.assigned);

  return (
    <div className="px-5 py-4 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold" style={{ color: C.slate }}>
            Institutional Overview
          </p>
          <p className="text-[10px] text-muted-foreground">
            Live information from the workload database
          </p>
        </div>
        <button
          onClick={() => void loadDashboard(true)}
          disabled={loading || refreshing}
          className="flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-semibold disabled:opacity-50"
        >
          <RefreshCw size={13} className={refreshing ? "animate-spin" : ""} />
          Refresh data
        </button>
      </div>

      {loadError && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
          <p className="text-xs text-amber-900">{loadError}</p>
        </div>
      )}

      {runError && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3">
          <p className="text-xs text-red-800">{runError}</p>
        </div>
      )}

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        <StatCard
          label="Total Faculty"
          value={loading ? "..." : totalFaculty}
          sub="Full-time and part-time"
          color={C.teal}
          icon={<Users size={18} />}
        />
        <StatCard
          label="Total Sections"
          value={loading ? "..." : totalSections}
          sub={`${assignedSections} assigned`}
          color={C.sky}
          icon={<BookOpen size={18} />}
        />
        <StatCard
          label="Conflicts Detected"
          value={loading ? "..." : totalConflicts}
          sub="Current allocation records"
          color={C.amber}
          icon={<AlertTriangle size={18} />}
        />
        <StatCard
          label="Faculty Utilization"
          value={loading ? "..." : `${utilization.toFixed(1)}%`}
          sub="Based on assigned subject units"
          color={C.green}
          icon={<TrendingUp size={18} />}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card className="p-4">
          <SectionHeading>Institutional Data Summary</SectionHeading>
          <div className="space-y-3">
            {[
              ["Full-time faculty", snapshot?.faculty_full_time ?? 0],
              ["Part-time faculty", snapshot?.faculty_part_time ?? 0],
              ["Subjects", snapshot?.total_subjects ?? 0],
              ["Total workload units", snapshot?.total_workload_units ?? 0],
              ["Assigned sections", assignedSections],
              ["Pending sections", pendingSections],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between gap-3">
                <span className="text-xs text-muted-foreground">{label}</span>
                <span className="text-sm font-semibold" style={{ ...mono, color: C.slate }}>
                  {loading ? "..." : value}
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-4">
          <SectionHeading>Current KPI Measurements</SectionHeading>
          {kpis?.kpi_points.length ? (
            <div className="space-y-3">
              {kpis.kpi_points.map((point) => (
                <div key={point.metric_name} className="flex justify-between gap-3">
                  <span className="text-xs text-muted-foreground">
                    {point.metric_name === "faculty_utilization"
                      ? "Faculty utilization"
                      : point.metric_name === "avg_match_quality"
                        ? "Average match quality"
                        : "Conflict frequency"}
                  </span>
                  <span className="text-sm font-semibold" style={{ ...mono, color: C.slate }}>
                    {point.metric_name === "conflict_frequency"
                      ? point.value
                      : `${point.value.toFixed(1)}%`}
                  </span>
                </div>
              ))}
              <p className="text-[10px] text-muted-foreground border-t pt-2">
                Current snapshot dated {kpis.kpi_points[0].timestamp}. Historical trend data is not yet available.
              </p>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              {loading ? "Loading KPI measurements..." : "KPI measurements are unavailable."}
            </p>
          )}
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card className="p-4">
          <SectionHeading>Latest Allocation Records</SectionHeading>
          {topMatches.length > 0 ? (
            <div className="space-y-3">
              {topMatches.map((allocation, index) => (
                <div
                  key={`${allocation.section_code}-${allocation.faculty_name}-${index}`}
                  className="flex items-center gap-3"
                >
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold"
                    style={{ background: C.teal }}
                  >
                    {allocation.faculty_name.trim().charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold truncate" style={{ color: C.slate }}>
                      {allocation.faculty_name}
                    </p>
                    <p className="text-[10px] text-muted-foreground truncate">
                      {allocation.section_code} ? {allocation.subject_name}
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-xs font-bold" style={{ ...mono, color: C.teal }}>
                      {(allocation.match_quality * 100).toFixed(0)}%
                    </p>
                    <p className="text-[9px] text-muted-foreground capitalize">
                      {allocation.approval_status}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-8 text-center">
              <BookOpen size={22} className="mx-auto mb-2 text-muted-foreground" />
              <p className="text-xs font-medium" style={{ color: C.slate }}>
                No allocation records yet
              </p>
              <p className="text-[10px] text-muted-foreground mt-1">
                Allocation results will appear here when records exist.
              </p>
            </div>
          )}
          <div className="mt-4 pt-3 border-t border-border flex justify-between text-[10px] text-muted-foreground">
            <span>{assignedSections} assigned sections</span>
            <span>{pendingSections} pending sections</span>
          </div>
        </Card>

        <Card className="p-4">
          <SectionHeading>Conflict Analysis</SectionHeading>
          {conflicts && Object.keys(conflicts.conflicts_by_faculty).length > 0 ? (
            <div className="space-y-3">
              {Object.entries(conflicts.conflicts_by_faculty).map(([name, items]) => (
                <div key={name}>
                  <p className="text-xs font-semibold" style={{ color: C.slate }}>{name}</p>
                  {items.map((item, index) => (
                    <p key={`${item.section}-${index}`} className="text-[10px] text-muted-foreground mt-1">
                      {item.section}: {item.details}
                    </p>
                  ))}
                </div>
              ))}
            </div>
          ) : (
            <div className="py-8 text-center">
              <CheckCircle2 size={22} className="mx-auto mb-2" style={{ color: C.green }} />
              <p className="text-xs font-medium" style={{ color: C.slate }}>
                {loading ? "Loading conflict analysis..." : "No recorded conflicts"}
              </p>
              <p className="text-[10px] text-muted-foreground mt-1">
                {hasRecords
                  ? "No conflicts were reported in the current allocations."
                  : "There are no allocation records to analyze yet."}
              </p>
            </div>
          )}
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card className="p-4">
          <SectionHeading>Optimization Engine</SectionHeading>
          <div className="flex flex-col items-center text-center py-4 gap-3">
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center"
              style={{ background: running ? `${C.teal}18` : `${C.slate}10` }}
            >
              <Cpu
                size={28}
                className={running ? "animate-pulse" : ""}
                style={{ color: running ? C.teal : C.slate }}
              />
            </div>
            <div>
              <p className="text-sm font-semibold" style={{ color: C.slate }}>
                {running ? "Running optimization..." : "Ready for optimization"}
              </p>
              <p className="text-[10px] text-muted-foreground mt-1">
                Hybrid Genetic Algorithm + Tabu Search
              </p>
            </div>
            <button
              onClick={triggerRun}
              disabled={running || loading || !canOptimize}
              className="flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-bold text-white transition-all disabled:opacity-40"
              style={{ background: C.teal }}
            >
              <RefreshCw size={14} className={running ? "animate-spin" : ""} />
              {running ? "Running..." : "Run Optimization"}
            </button>
            {!canOptimize && (
              <p className="text-[10px] text-muted-foreground">
                Add available faculty and unassigned sections before running optimization.
              </p>
            )}
          </div>
          {result && (
            <div className="border-t border-border pt-3 grid grid-cols-3 gap-2 text-center">
              <div>
                <p className="text-sm font-bold" style={{ ...mono, color: C.slate }}>
                  {result.allocations.length}
                </p>
                <p className="text-[9px] text-muted-foreground">Allocations</p>
              </div>
              <div>
                <p className="text-sm font-bold" style={{ ...mono, color: C.slate }}>
                  {result.total_conflicts}
                </p>
                <p className="text-[9px] text-muted-foreground">Conflicts</p>
              </div>
              <div>
                <p className="text-sm font-bold" style={{ ...mono, color: C.slate }}>
                  {result.total_fitness.toFixed(2)}
                </p>
                <p className="text-[9px] text-muted-foreground">Fitness</p>
              </div>
            </div>
          )}
        </Card>

        <Card className="p-4">
          <SectionHeading>System Data Status</SectionHeading>
          <div className="space-y-3">
            {[
              ["Faculty records", faculty.length, Users],
              ["Section records", sections.length, BookOpen],
              ["Allocation records", allocations.length, CheckCircle2],
            ].map(([label, count, Icon]) => (
              <div key={label as string} className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Clock size={14} className="text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">{label as string}</span>
                </div>
                <span className="text-xs font-semibold" style={{ ...mono, color: C.slate }}>
                  {loading ? "..." : count as number}
                </span>
              </div>
            ))}
            <div className="border-t border-border pt-3">
              <p className="text-[10px] text-muted-foreground">
                {loading
                  ? "Retrieving live database information..."
                  : loadError
                    ? "Some sources could not be retrieved."
                    : "Dashboard data loaded from the configured backend database."}
              </p>
            </div>
          </div>
        </Card>
      </div>

      <footer className="text-center text-[10px] text-muted-foreground py-1">
        Faculty Workload Allocation System
      </footer>
    </div>
  );
}
