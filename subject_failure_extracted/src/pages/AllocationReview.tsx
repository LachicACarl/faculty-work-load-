import { useEffect, useMemo, useState } from "react";
import { Search, Info, X, Download } from "lucide-react";
import {
  C,
  mono,
  MatchBadge,
  StatusBadge,
  MatchLevel,
  ApprovalStatus,
  SectionHeading,
  Card,
} from "../app/shared";
import { getAllocations, downloadWorkloadSummary, updateAllocationStatus, AllocationDetail } from "../services/api";

type ReviewAllocation = AllocationDetail & {
  displayStatus: ApprovalStatus;
  matchPercent: number;
};

const STATUS_OPTIONS: Array<"All" | ApprovalStatus> = [
  "All",
  "Pending",
  "Approved",
  "Flagged",
];

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

function displayStatus(status: string): ApprovalStatus {
  const normalized = status.toLowerCase();
  if (normalized === "approved") return "Approved";
  if (normalized === "flagged") return "Flagged";
  return "Pending";
}

function formatTime(value: string | null): string {
  if (!value) return "Not provided";
  const parts = value.split(":");
  if (parts.length < 2) return value;
  const hour = Number(parts[0]);
  const minute = parts[1];
  if (!Number.isFinite(hour)) return value;
  const suffix = hour >= 12 ? "PM" : "AM";
  const hour12 = hour % 12 || 12;
  return `${hour12}:${minute} ${suffix}`;
}

function formatSchedule(item: AllocationDetail): string {
  const start = formatTime(item.schedule_start_time);
  const end = formatTime(item.schedule_end_time);
  if (start === "Not provided" && end === "Not provided") return "Schedule not provided";
  return `${start} – ${end}`;
}

function formatDay(day: number | null): string {
  if (day === null || day === undefined || !DAYS[day]) return "Day not provided";
  return DAYS[day];
}

function toReviewAllocation(item: AllocationDetail): ReviewAllocation {
  const quality = Number(item.match_quality);
  const percent = Number.isFinite(quality)
    ? Math.round(Math.max(0, Math.min(100, quality <= 1 ? quality * 100 : quality)))
    : 0;

  return {
    ...item,
    displayStatus: displayStatus(item.approval_status),
    matchPercent: percent,
  };
}

export default function AllocationReview() {
  const [allocations, setAllocations] = useState<ReviewAllocation[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | ApprovalStatus>("All");
  const [detail, setDetail] = useState<ReviewAllocation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadAllocations() {
      setLoading(true);
      setError(null);
      try {
        const response = await getAllocations();
        if (!active) return;
        setAllocations(response.map(toReviewAllocation));
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Unable to load allocations.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadAllocations();
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return allocations.filter((item) => {
      const matchesSearch =
        !query ||
        item.faculty_name.toLowerCase().includes(query) ||
        item.subject_name.toLowerCase().includes(query) ||
        item.subject_code.toLowerCase().includes(query) ||
        item.section_code.toLowerCase().includes(query) ||
        String(item.id).includes(query);

      const matchesStatus =
        statusFilter === "All" || item.displayStatus === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [allocations, search, statusFilter]);

  const pending = allocations.filter((item) => item.displayStatus === "Pending").length;
  const approved = allocations.filter((item) => item.displayStatus === "Approved").length;
  const flagged = allocations.filter((item) => item.displayStatus === "Flagged").length;

  async function handleExport() {
    setExporting(true);
    try {
      const blob = await downloadWorkloadSummary();
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "workload-summary.csv";
      anchor.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Export failed.");
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="px-5 py-4 flex flex-col gap-4 h-full">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: "Total Allocations", value: allocations.length, color: C.slate },
          { label: "Approved", value: approved, color: C.green },
          { label: "Pending Review", value: pending, color: C.amber },
          { label: "Flagged", value: flagged, color: C.red },
        ].map(({ label, value, color }) => (
          <Card key={label} className="p-3 flex items-center gap-3">
            <span className="text-[24px] font-bold" style={{ ...mono, color }}>{value}</span>
            <span className="text-[11px] text-muted-foreground font-medium">{label}</span>
          </Card>
        ))}
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search faculty, subject, course code, or ID..."
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-border bg-white text-[12.5px] focus:outline-none focus:ring-2 focus:ring-teal-500/20"
          />
        </div>

        <div className="flex gap-1.5 flex-wrap">
          {STATUS_OPTIONS.map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className="px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-all"
              style={
                statusFilter === status
                  ? { background: C.teal, color: "#fff" }
                  : { background: "#fff", color: "#64748b", border: "1px solid #e2e8f0" }
              }
            >
              {status}
            </button>
          ))}
        </div>

        <button
          onClick={handleExport}
          disabled={exporting}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-white text-[12px] font-medium hover:bg-muted transition-colors ml-auto disabled:opacity-50"
        >
          <Download size={13} /> {exporting ? "Exporting..." : "Export"}
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[12px] text-red-700">
          {error}
        </div>
      )}

      <div className="bg-white rounded-xl border border-black/7 shadow-sm overflow-hidden flex-1 overflow-y-auto">
        <table className="w-full">
          <thead className="sticky top-0 bg-white z-10">
            <tr className="border-b border-border">
              {["ID", "Faculty", "Subject / Code", "Section", "Schedule", "Units", "Match", "Status", "Review"].map((heading) => (
                <th key={heading} className="text-left px-3 py-3 text-[9.5px] font-bold uppercase tracking-wider text-muted-foreground whitespace-nowrap">
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={9} className="px-4 py-8 text-center text-[12px] text-muted-foreground">
                  Loading allocations from the API...
                </td>
              </tr>
            )}

            {!loading && !error && filtered.map((item, index) => (
              <tr
                key={item.id}
                className={`border-b border-border/50 hover:bg-[#f7fafa] transition-colors ${index % 2 === 0 ? "" : "bg-[#fafbfd]"}`}
              >
                <td className="px-3 py-2.5 text-[10px] text-muted-foreground" style={mono}>
                  {item.id}
                </td>
                <td className="px-3 py-2.5 text-[12px] font-semibold whitespace-nowrap" style={{ color: C.slate }}>
                  {item.faculty_name}
                </td>
                <td className="px-3 py-2.5">
                  <p className="text-[12px] font-medium" style={{ color: C.slate }}>{item.subject_name}</p>
                  <p className="text-[10px] text-muted-foreground" style={mono}>{item.subject_code}</p>
                </td>
                <td className="px-3 py-2.5 text-[11px] text-muted-foreground">
                  {item.section_code}
                </td>
                <td className="px-3 py-2.5">
                  <p className="text-[11px] font-medium" style={{ color: C.slate }}>
                    {formatSchedule(item)}
                  </p>
                  <p className="text-[9.5px] text-muted-foreground">
                    {formatDay(item.schedule_day)}
                  </p>
                  {item.room && (
                    <p className="text-[9.5px] text-muted-foreground">Room: {item.room}</p>
                  )}
                </td>
                <td className="px-3 py-2.5 text-[12px] font-bold text-center" style={{ ...mono, color: C.slate }}>
                  {item.units}
                </td>
                <td className="px-3 py-2.5">
                  <div className="flex flex-col gap-1">
                    <MatchBadge level={item.match_level as MatchLevel} />
                    <span
                      className="text-[10px] font-bold"
                      style={{
                        ...mono,
                        color: item.matchPercent >= 90 ? C.green : item.matchPercent >= 70 ? C.amber : C.red,
                      }}
                    >
                      {item.matchPercent}%
                    </span>
                  </div>
                </td>
                <td className="px-3 py-2.5">
                  <StatusBadge status={item.displayStatus} />
                </td>
                <td className="px-3 py-2.5">
                  <button
                    onClick={() => setDetail(item)}
                    title="View allocation details"
                    className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-[#e8faf8] transition-colors"
                  >
                    <Info size={14} style={{ color: C.teal }} />
                  </button>
                </td>
              </tr>
            ))}

            {!loading && !error && filtered.length === 0 && (
              <tr>
                <td colSpan={9} className="px-4 py-8 text-center text-[12px] text-muted-foreground">
                  {allocations.length === 0
                    ? "No persisted allocations were returned by the API."
                    : "No allocations match the current search or status filter."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {detail && (
        <>
          <div className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm" onClick={() => setDetail(null)} />
          <div className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-[440px] bg-white shadow-2xl flex flex-col">
            <div className="p-5 border-b border-border" style={{ background: C.slate }}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[10px] text-white/50 mb-0.5" style={mono}>
                    Allocation #{detail.id}
                  </p>
                  <h2 className="text-[16px] font-bold text-white">{detail.subject_name}</h2>
                  <p className="text-[11px] text-white/65 mt-0.5">
                    {detail.subject_code} · Section {detail.section_code}
                  </p>
                </div>
                <button
                  onClick={() => setDetail(null)}
                  className="p-1.5 rounded-lg hover:bg-white/10 text-white/70 hover:text-white"
                  aria-label="Close allocation details"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl p-3" style={{ background: `${C.teal}10` }}>
                  <p className="text-[10px] text-muted-foreground mb-0.5">Assigned Faculty</p>
                  <p className="text-[12.5px] font-bold leading-tight" style={{ color: C.slate }}>
                    {detail.faculty_name}
                  </p>
                  <p className="text-[10px] text-muted-foreground">Faculty ID: {detail.faculty_id}</p>
                </div>
                <div className="rounded-xl p-3 bg-[#f0f4f8]">
                  <p className="text-[10px] text-muted-foreground mb-0.5">Schedule</p>
                  <p className="text-[12px] font-bold" style={{ color: C.slate }}>
                    {formatSchedule(detail)}
                  </p>
                  <p className="text-[10px] text-muted-foreground">{formatDay(detail.schedule_day)}</p>
                  <p className="text-[10px] text-muted-foreground">
                    {detail.room ? `Room: ${detail.room}` : "Room not provided"}
                  </p>
                </div>
              </div>

              <div>
                <SectionHeading>Allocation Match</SectionHeading>
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-2.5 rounded-full bg-[#e2e8f0] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${detail.matchPercent}%`,
                        background: detail.matchPercent >= 90 ? C.green : detail.matchPercent >= 70 ? C.amber : C.red,
                      }}
                    />
                  </div>
                  <span className="text-[15px] font-bold flex-shrink-0" style={mono}>
                    {detail.matchPercent}%
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <MatchBadge level={detail.match_level as MatchLevel} />
                  <StatusBadge status={detail.displayStatus} />
                </div>
              </div>

              <div>
                <SectionHeading>Algorithm Explanation</SectionHeading>
                <div className="rounded-xl p-4" style={{ background: `${C.teal}08`, border: `1px solid ${C.teal}25` }}>
                  <p className="text-[12px] leading-relaxed" style={{ color: C.slate }}>
                    {detail.explanation || "No explanation was provided by the backend."}
                  </p>
                </div>
              </div>

              <div>
                <SectionHeading>Persisted Allocation Metrics</SectionHeading>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-border p-3">
                    <p className="text-[10px] text-muted-foreground">Workload Balance</p>
                    <p className="text-[14px] font-bold" style={{ ...mono, color: C.slate }}>
                      {detail.workload_balance}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border p-3">
                    <p className="text-[10px] text-muted-foreground">Conflict Score</p>
                    <p className="text-[14px] font-bold" style={{ ...mono, color: C.slate }}>
                      {detail.conflict_score}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border p-3">
                    <p className="text-[10px] text-muted-foreground">Semester</p>
                    <p className="text-[12px] font-semibold" style={{ color: C.slate }}>
                      {detail.semester}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border p-3">
                    <p className="text-[10px] text-muted-foreground">Section ID</p>
                    <p className="text-[14px] font-bold" style={{ ...mono, color: C.slate }}>
                      {detail.section_id}
                    </p>
                  </div>
                </div>
                <p className="mt-2 text-[10px] text-muted-foreground break-all">
                  Optimization run: {detail.optimization_run_id}
                </p>
              </div>

              <ReviewActions allocationId={detail.id} status={detail.approval_status} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}


function ReviewActions({ allocationId, status }: { allocationId: number; status: string }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const current = status.toLowerCase();

  async function change(next: "pending" | "approved" | "flagged") {
    setBusy(next);
    setError(null);
    try {
      await updateAllocationStatus(allocationId, next);
      window.location.reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Status update failed.");
      setBusy(null);
    }
  }

  const base = "px-3 py-2 rounded-xl border text-[12px] font-medium disabled:opacity-50";
  return (
    <div className="rounded-xl border border-border p-3">
      <p className="text-[11px] font-semibold mb-2">Review actions</p>
      <div className="flex flex-wrap gap-2">
        <button
          className={base + " border-emerald-300 bg-emerald-50 text-emerald-800"}
          disabled={busy !== null || current === "approved"}
          onClick={() => change("approved")}
        >
          Approve
        </button>
        <button
          className={base + " border-amber-300 bg-amber-50 text-amber-800"}
          disabled={busy !== null || current === "flagged"}
          onClick={() => change("flagged")}
        >
          Flag
        </button>
        <button
          className={base + " border-border bg-white"}
          disabled={busy !== null || current === "pending"}
          onClick={() => change("pending")}
        >
          Reset to pending
        </button>
      </div>
      {error && <p className="text-[11px] text-red-700 mt-2">{error}</p>}
    </div>
  );
}
