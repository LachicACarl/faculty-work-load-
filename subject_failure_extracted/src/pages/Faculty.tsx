import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertCircle, RefreshCw, Search, UserRound, X } from "lucide-react";
import { C, mono, SectionHeading } from "../app/shared";
import {
  getFaculty,
  getFacultyById,
  type FacultyData,
  type FacultyProfileData,
} from "../services/api";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

function formatEmployment(value: string) {
  return value.toLowerCase().replace(/(^|-)\w/g, (part) => part.toUpperCase());
}

function FacultyPage() {
  const [faculty, setFaculty] = useState<FacultyData[]>([]);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [selected, setSelected] = useState<FacultyProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState("");
  const [detailError, setDetailError] = useState("");

  const loadFaculty = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await getFaculty();
      setFaculty(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load faculty records.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFaculty();
  }, [loadFaculty]);

  const openProfile = async (member: FacultyData) => {
    setSelected(null);
    setDetailError("");
    setDetailLoading(true);

    try {
      const detail = await getFacultyById(member.id);
      setSelected(detail);
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : "Unable to load faculty profile.");
    } finally {
      setDetailLoading(false);
    }
  };

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    return faculty.filter((member) => {
      const matchesSearch =
        !query ||
        member.full_name.toLowerCase().includes(query) ||
        member.employee_id.toLowerCase().includes(query);

      const matchesType =
        typeFilter === "All" ||
        member.employment_type.toLowerCase() === typeFilter.toLowerCase();

      return matchesSearch && matchesType;
    });
  }, [faculty, search, typeFilter]);

  const fullTimeCount = faculty.filter(
    (member) => member.employment_type.toLowerCase() === "full-time"
  ).length;

  const partTimeCount = faculty.filter(
    (member) => member.employment_type.toLowerCase() === "part-time"
  ).length;

  return (
    <div className="px-5 py-4 h-full flex flex-col gap-4 overflow-y-auto">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-xl font-bold" style={{ color: C.slate }}>Faculty Management</h1>
          <p className="text-xs text-muted-foreground mt-1">
            Faculty records retrieved from the institutional database
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadFaculty()}
          disabled={loading}
          className="flex items-center gap-2 px-3 py-2 rounded-xl border border-border bg-white text-xs font-semibold disabled:opacity-50"
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white border border-border rounded-xl p-4">
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Total Faculty</p>
          <p className="text-2xl font-bold mt-1" style={{ ...mono, color: C.slate }}>
            {faculty.length}
          </p>
        </div>
        <div className="bg-white border border-border rounded-xl p-4">
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Full-Time</p>
          <p className="text-2xl font-bold mt-1" style={{ ...mono, color: C.teal }}>
            {fullTimeCount}
          </p>
        </div>
        <div className="bg-white border border-border rounded-xl p-4">
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Part-Time</p>
          <p className="text-2xl font-bold mt-1" style={{ ...mono, color: C.sky }}>
            {partTimeCount}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search employee ID or faculty name..."
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-border bg-white text-[12.5px] focus:outline-none focus:ring-2 focus:ring-teal-500/20"
          />
        </div>

        <div className="flex gap-1.5">
          {["All", "Full-Time", "Part-Time"].map((type) => (
            <button
              type="button"
              key={type}
              onClick={() => setTypeFilter(type)}
              className="px-3 py-1.5 rounded-lg text-[11px] font-semibold"
              style={typeFilter === type
                ? { background: C.slate, color: "#fff" }
                : { background: "#fff", color: "#64748b", border: "1px solid #e2e8f0" }}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle size={17} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold">Faculty records could not be loaded</p>
            <p className="text-xs mt-1">{error}</p>
            <button type="button" onClick={() => void loadFaculty()} className="underline text-xs mt-2">
              Try again
            </button>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl border border-border shadow-sm overflow-x-auto">
        <table className="w-full min-w-[760px]">
          <thead>
            <tr className="border-b border-border bg-slate-50">
              {["Employee ID", "Faculty Name", "Employment Type", "Maximum Units", "Availability", "Profile"].map((heading) => (
                <th key={heading} className="text-left px-4 py-3 text-[9.5px] font-bold uppercase tracking-wider text-muted-foreground">
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {!loading && !error && filtered.map((member, index) => (
              <tr
                key={member.id}
                className={`border-b border-border/50 hover:bg-[#f7fafa] ${index % 2 ? "bg-[#fafbfd]" : ""}`}
              >
                <td className="px-4 py-3 text-[10.5px] text-muted-foreground" style={mono}>
                  {member.employee_id}
                </td>
                <td className="px-4 py-3 text-[12.5px] font-semibold" style={{ color: C.slate }}>
                  {member.full_name}
                </td>
                <td className="px-4 py-3 text-xs">
                  {formatEmployment(member.employment_type)}
                </td>
                <td className="px-4 py-3 text-xs" style={mono}>
                  {member.max_units} units
                </td>
                <td className="px-4 py-3">
                  <span
                    className="text-[10px] font-semibold px-2 py-1 rounded-full"
                    style={{
                      background: member.available ? `${C.teal}15` : "#fee2e2",
                      color: member.available ? C.teal : "#b91c1c",
                    }}
                  >
                    {member.available ? "Available" : "Unavailable"}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => void openProfile(member)}
                    className="text-[11px] font-semibold px-2.5 py-1 rounded-lg hover:bg-[#e8faf8]"
                    style={{ color: C.teal }}
                  >
                    View Profile
                  </button>
                </td>
              </tr>
            ))}

            {loading && (
              <tr>
                <td colSpan={6} className="text-center py-12 text-sm text-muted-foreground">
                  Loading faculty records...
                </td>
              </tr>
            )}

            {!loading && !error && filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="text-center py-12">
                  <UserRound size={28} className="mx-auto mb-2 text-muted-foreground" />
                  <p className="text-sm font-semibold text-slate-600">
                    {faculty.length === 0 ? "No faculty records found" : "No matching faculty"}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {faculty.length === 0
                      ? "The backend currently returned an empty faculty list."
                      : "Try changing your search or employment filter."}
                  </p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <p className="text-[10px] text-muted-foreground">
        Showing {filtered.length} of {faculty.length} faculty records. Workload totals are not supplied by the faculty list endpoint.
      </p>

      {detailLoading && (
        <div className="fixed inset-0 z-40 bg-black/20 flex items-center justify-center">
          <div className="bg-white rounded-xl p-5 shadow-xl text-sm">Loading faculty profile...</div>
        </div>
      )}

      {detailError && (
        <div className="fixed bottom-5 right-5 z-50 bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 shadow-lg max-w-sm">
          <div className="flex items-start justify-between gap-3">
            <p className="text-xs">{detailError}</p>
            <button type="button" onClick={() => setDetailError("")}><X size={16} /></button>
          </div>
        </div>
      )}

      {selected && (
        <>
          <div className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm" onClick={() => setSelected(null)} />
          <div className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-[440px] bg-white shadow-2xl flex flex-col overflow-hidden">
            <div className="p-5 border-b border-border flex items-start justify-between" style={{ background: C.slate }}>
              <div>
                <p className="text-[10px] text-white/55 mb-1" style={mono}>{selected.employee_id}</p>
                <h2 className="text-lg font-bold text-white">{selected.full_name}</h2>
                <p className="text-xs text-white/65 mt-1">
                  {formatEmployment(selected.employment_type)} · {selected.tenure_status}
                </p>
              </div>
              <button type="button" onClick={() => setSelected(null)} className="p-1.5 rounded-lg text-white/70 hover:bg-white/10">
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl p-3 text-center" style={{ background: `${C.teal}10` }}>
                  <p className="text-2xl font-bold" style={{ ...mono, color: C.teal }}>{selected.max_units}</p>
                  <p className="text-[10px] text-muted-foreground">Maximum Units</p>
                </div>
                <div className="rounded-xl p-3 text-center bg-slate-50">
                  <p className="text-2xl font-bold" style={{ ...mono, color: C.slate }}>
                    {selected.available ? "Yes" : "No"}
                  </p>
                  <p className="text-[10px] text-muted-foreground">Available</p>
                </div>
              </div>

              <div>
                <SectionHeading>Academic Qualifications</SectionHeading>
                {selected.qualifications.length ? (
                  <div className="space-y-3">
                    {selected.qualifications.map((qualification) => (
                      <div key={qualification.id} className="border-b border-border/60 pb-3">
                        <p className="text-sm font-semibold" style={{ color: C.slate }}>
                          {qualification.degree}
                        </p>
                        <p className="text-xs mt-1">{qualification.specialization}</p>
                        <p className="text-[10px] text-muted-foreground mt-1">
                          {qualification.institution} · {qualification.year_awarded}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">No qualification records available.</p>
                )}
              </div>

              <div>
                <SectionHeading>Teaching Availability</SectionHeading>
                {selected.availability.length ? (
                  <div className="space-y-2">
                    {selected.availability.map((slot) => (
                      <div key={slot.id} className="flex justify-between gap-3 text-xs border-b border-border/50 pb-2">
                        <span className="font-medium">{DAYS[slot.day_of_week] ?? `Day ${slot.day_of_week}`}</span>
                        <span className="text-muted-foreground" style={mono}>
                          {slot.start_time} – {slot.end_time}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">No availability records available.</p>
                )}
              </div>

              <div className="rounded-xl bg-slate-50 p-3 text-xs text-muted-foreground">
                This profile is currently read-only. Changes are not saved from this screen.
              </div>
            </div>

            <div className="p-4 border-t border-border">
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="w-full py-2 rounded-xl text-xs font-bold text-white"
                style={{ background: C.teal }}
              >
                Close Profile
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default FacultyPage;
