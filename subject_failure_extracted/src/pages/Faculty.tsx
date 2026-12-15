<<<<<<< HEAD
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, FileDown, FileUp, Plus, RefreshCw, Search, Trash2, UserRound, X } from "lucide-react";
=======
﻿import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertCircle, RefreshCw, Search, UserRound, X } from "lucide-react";
>>>>>>> origin/main
import { C, mono, SectionHeading } from "../app/shared";
import {
  getFaculty,
  getFacultyById,
<<<<<<< HEAD
  createFaculty,
  updateFaculty,
  deleteFaculty,
  type FacultyData,
  type FacultyProfileData,
  type FacultyCreatePayload,
=======
  type FacultyData,
  type FacultyProfileData,
>>>>>>> origin/main
} from "../services/api";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

<<<<<<< HEAD
const CSV_HEADERS = [
  "employee_id", "full_name", "employment_type", "tenure_status",
  "max_units", "overload_allowed", "available",
];

const EMPTY_FORM: FacultyCreatePayload = {
  employee_id: "",
  full_name: "",
  employment_type: "full-time",
  tenure_status: "non-tenured",
  max_units: 18,
  overload_allowed: 0,
  available: true,
  qualifications: [],
  availability: [],
};

=======
>>>>>>> origin/main
function formatEmployment(value: string) {
  return value.toLowerCase().replace(/(^|-)\w/g, (part) => part.toUpperCase());
}

<<<<<<< HEAD
function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let value = "";
  let quoted = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"') {
      if (quoted && line[i + 1] === '"') {
        value += '"';
        i += 1;
      } else {
        quoted = !quoted;
      }
    } else if (char === "," && !quoted) {
      result.push(value.trim());
      value = "";
    } else {
      value += char;
    }
  }
  result.push(value.trim());
  return result;
}

function downloadCsvTemplate() {
  const template = CSV_HEADERS.join(",");
  const blob = new Blob([template], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "ofwas-faculty-template.csv";
  anchor.click();
  URL.revokeObjectURL(url);
}

=======
>>>>>>> origin/main
function FacultyPage() {
  const [faculty, setFaculty] = useState<FacultyData[]>([]);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [selected, setSelected] = useState<FacultyProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState("");
  const [detailError, setDetailError] = useState("");
<<<<<<< HEAD
  const [showForm, setShowForm] = useState(false);
  const [editingFacultyId, setEditingFacultyId] = useState<number | null>(null);
  const [form, setForm] = useState<FacultyCreatePayload>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");
  const [csvPreview, setCsvPreview] = useState<FacultyCreatePayload[]>([]);
  const [csvErrors, setCsvErrors] = useState<string[]>([]);
  const [csvSaving, setCsvSaving] = useState(false);
  const [csvResults, setCsvResults] = useState<string[]>([]);
  const fileInput = useRef<HTMLInputElement>(null);
=======
>>>>>>> origin/main

  const loadFaculty = useCallback(async () => {
    setLoading(true);
    setError("");
<<<<<<< HEAD
    try {
      const result = await getFaculty();
      setFaculty(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load faculty records.");
    } finally {
      setLoading(false);
    }
  }, []);

=======

    try {
      const result = await getFaculty();
      setFaculty(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load faculty records.");
    } finally {
      setLoading(false);
    }
  }, []);

>>>>>>> origin/main
  useEffect(() => {
    void loadFaculty();
  }, [loadFaculty]);

  const openProfile = async (member: FacultyData) => {
    setSelected(null);
    setDetailError("");
    setDetailLoading(true);
<<<<<<< HEAD
=======

>>>>>>> origin/main
    try {
      const detail = await getFacultyById(member.id);
      setSelected(detail);
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : "Unable to load faculty profile.");
    } finally {
      setDetailLoading(false);
    }
  };

<<<<<<< HEAD
  const openEditProfile = () => {
    if (!selected) return;

    setEditingFacultyId(selected.id);
    setForm({
      employee_id: selected.employee_id,
      full_name: selected.full_name,
      employment_type: selected.employment_type,
      tenure_status: selected.tenure_status,
      max_units: selected.max_units,
      overload_allowed: Number(selected.overload_allowed ?? 0),
      available: selected.available,
      qualifications: (selected.qualifications ?? []).map((item) => ({
        degree: item.degree,
        specialization: item.specialization,
        institution: item.institution,
        year_awarded: item.year_awarded,
        proficiency_level: item.proficiency_level,
      })),
      availability: (selected.availability ?? []).map((item) => ({
        day_of_week: item.day_of_week,
        start_time: item.start_time,
        end_time: item.end_time,
        recurring: item.recurring ?? true,
      })),
    });

    setFormError("");
    setNotice("");
    setSelected(null);
    setShowForm(true);
  };

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return faculty.filter((member) => {
      const matchesSearch = !query ||
        member.full_name.toLowerCase().includes(query) ||
        member.employee_id.toLowerCase().includes(query);
      const matchesType = typeFilter === "All" ||
        member.employment_type.toLowerCase() === typeFilter.toLowerCase();
      return matchesSearch && matchesType;
    });
  }, [faculty, search, typeFilter]);

  const fullTimeCount = faculty.filter((member) =>
    member.employment_type.toLowerCase() === "full-time").length;
  const partTimeCount = faculty.filter((member) =>
    member.employment_type.toLowerCase() === "part-time").length;

  const updateForm = <K extends keyof FacultyCreatePayload>(
    key: K,
    value: FacultyCreatePayload[K],
  ) => setForm((current) => ({ ...current, [key]: value }));

  const submitFaculty = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setFormError("");
    setNotice("");
    try {
      const editingId = editingFacultyId;

      if (editingId !== null) {
        await updateFaculty(editingId, form);
        await loadFaculty();

        const refreshedProfile = await getFacultyById(editingId);
        setSelected(refreshedProfile);
        setNotice("Faculty profile updated successfully.");
      } else {
        await createFaculty(form);
        await loadFaculty();
        setNotice("Faculty record saved successfully.");
      }

      setForm(EMPTY_FORM);
      setEditingFacultyId(null);
      setShowForm(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Unable to save faculty record.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteFaculty = async () => {
    if (!selected || deleting) return;

    const confirmed = window.confirm(
      `Delete faculty record ${selected.employee_id} - ${selected.full_name}? This action cannot be undone.`
    );
    if (!confirmed) return;

    setDeleting(true);
    setDetailError("");

    try {
      await deleteFaculty(selected.id);
      setSelected(null);
      await loadFaculty();
      setNotice(`Faculty record ${selected.employee_id} was deleted.`);
    } catch (err) {
      setDetailError(
        err instanceof Error ? err.message : "Unable to delete faculty record."
      );
    } finally {
      setDeleting(false);
    }
  };

  const handleCsvFile = async (file?: File) => {
    setCsvPreview([]);
    setCsvErrors([]);
    setCsvResults([]);
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".csv")) {
      setCsvErrors(["Please select a .csv file."]);
      return;
    }

    const text = (await file.text()).replace(/^\uFEFF/, "");
    const lines = text.split(/\r?\n/).filter((line) => line.trim() !== "");
    if (lines.length < 2) {
      setCsvErrors(["The CSV must contain a header and at least one data row."]);
      return;
    }

    const headers = parseCsvLine(lines[0]).map((header) => header.toLowerCase());
    const missing = CSV_HEADERS.filter((header) => !headers.includes(header));
    if (missing.length) {
      setCsvErrors([`Missing required columns: ${missing.join(", ")}`]);
      return;
    }

    const rows: FacultyCreatePayload[] = [];
    const errors: string[] = [];
    const seen = new Set<string>();
    const existing = new Set(faculty.map((member) => member.employee_id.toLowerCase()));

    lines.slice(1).forEach((line, index) => {
      const values = parseCsvLine(line);
      const record = Object.fromEntries(headers.map((header, i) => [header, values[i] ?? ""]));
      const rowNumber = index + 2;
      const employeeId = String(record.employee_id ?? "").trim();
      const fullName = String(record.full_name ?? "").trim();
      const employment = String(record.employment_type ?? "").trim().toLowerCase();
      const tenure = String(record.tenure_status ?? "").trim();
      const units = Number(record.max_units);
      const overload = Number(record.overload_allowed);
      const availableText = String(record.available ?? "").trim().toLowerCase();

      if (!employeeId || !fullName || !tenure) {
        errors.push(`Row ${rowNumber}: employee_id, full_name, and tenure_status are required.`);
        return;
      }
      if (employment !== "full-time" && employment !== "part-time") {
        errors.push(`Row ${rowNumber}: employment_type must be full-time or part-time.`);
        return;
      }
      if (!Number.isInteger(units) || units < 0 ||
          !Number.isInteger(overload) || overload < 0) {
        errors.push(`Row ${rowNumber}: max_units and overload_allowed must be non-negative whole numbers.`);
        return;
      }
      if (!["true", "false", "1", "0", "yes", "no"].includes(availableText)) {
        errors.push(`Row ${rowNumber}: available must be true/false.`);
        return;
      }
      const normalizedId = employeeId.toLowerCase();
      if (seen.has(normalizedId) || existing.has(normalizedId)) {
        errors.push(`Row ${rowNumber}: duplicate employee ID ${employeeId}.`);
        return;
      }
      seen.add(normalizedId);
      rows.push({
        ...EMPTY_FORM,
        employee_id: employeeId,
        full_name: fullName,
        employment_type: employment,
        tenure_status: tenure,
        max_units: units,
        overload_allowed: overload,
        available: ["true", "1", "yes"].includes(availableText),
      });
    });

    setCsvPreview(rows);
    setCsvErrors(errors);
    if (!rows.length && !errors.length) setCsvErrors(["No valid records found."]);
  };

  const importCsv = async () => {
    setCsvSaving(true);
    setCsvResults([]);
    const results: string[] = [];
    for (const row of csvPreview) {
      try {
        await createFaculty(row);
        results.push(`Saved: ${row.employee_id} — ${row.full_name}`);
      } catch (err) {
        results.push(`Failed: ${row.employee_id} — ${err instanceof Error ? err.message : "Unknown error"}`);
      }
    }
    setCsvResults(results);
    setCsvPreview([]);
    await loadFaculty();
    setCsvSaving(false);
  };
=======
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
>>>>>>> origin/main

  return (
    <div className="px-5 py-4 h-full flex flex-col gap-4 overflow-y-auto">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-xl font-bold" style={{ color: C.slate }}>Faculty Management</h1>
<<<<<<< HEAD
          <p className="text-xs text-muted-foreground mt-1">Faculty records retrieved from the institutional database</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button type="button" onClick={downloadCsvTemplate}
            className="flex items-center gap-2 px-3 py-2 rounded-xl border border-border bg-white text-xs font-semibold">
            <FileDown size={14} /> CSV Template
          </button>
          <button type="button" onClick={() => fileInput.current?.click()}
            className="flex items-center gap-2 px-3 py-2 rounded-xl border border-border bg-white text-xs font-semibold">
            <FileUp size={14} /> Upload CSV
          </button>
          <input ref={fileInput} type="file" accept=".csv,text/csv" className="hidden"
            onChange={(event) => void handleCsvFile(event.target.files?.[0])} />
          <button type="button" onClick={() => { setEditingFacultyId(null); setForm(EMPTY_FORM); setFormError(""); setShowForm(true); }}
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-white"
            style={{ background: C.teal }}>
            <Plus size={14} /> Add Faculty
          </button>
          <button type="button" onClick={() => void loadFaculty()} disabled={loading}
            className="flex items-center gap-2 px-3 py-2 rounded-xl border border-border bg-white text-xs font-semibold disabled:opacity-50">
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Refresh
          </button>
        </div>
      </div>

      {notice && <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">{notice}</p>}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          ["Total Faculty", faculty.length, C.slate],
          ["Full-Time", fullTimeCount, C.teal],
          ["Part-Time", partTimeCount, C.sky],
        ].map(([label, value, color]) => (
          <div key={String(label)} className="bg-white border border-border rounded-xl p-4">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
            <p className="text-2xl font-bold mt-1" style={{ ...mono, color: String(color) }}>{value}</p>
          </div>
        ))}
      </div>

      {(csvPreview.length > 0 || csvErrors.length > 0 || csvResults.length > 0) && (
        <div className="bg-white border border-border rounded-xl p-4 space-y-3">
          <div className="flex justify-between items-center gap-2">
            <SectionHeading>CSV Import</SectionHeading>
            <button type="button" onClick={() => { setCsvPreview([]); setCsvErrors([]); setCsvResults([]); }}
              className="text-xs text-muted-foreground"><X size={16} /></button>
          </div>
          {csvPreview.length > 0 && <p className="text-xs text-emerald-700">{csvPreview.length} valid records ready to import.</p>}
          {csvErrors.map((message, i) => <p key={i} className="text-xs text-red-700">{message}</p>)}
          {csvPreview.length > 0 && (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead><tr className="text-left border-b">
                    {["Employee ID", "Name", "Type", "Max Units"].map((heading) => <th key={heading} className="p-2">{heading}</th>)}
                  </tr></thead>
                  <tbody>{csvPreview.slice(0, 10).map((row) => (
                    <tr key={row.employee_id} className="border-b">
                      <td className="p-2">{row.employee_id}</td><td className="p-2">{row.full_name}</td>
                      <td className="p-2">{row.employment_type}</td><td className="p-2">{row.max_units}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
              {csvPreview.length > 10 && <p className="text-xs text-muted-foreground">Showing first 10 of {csvPreview.length} valid rows.</p>}
              <button type="button" disabled={csvSaving} onClick={() => void importCsv()}
                className="px-4 py-2 rounded-lg text-xs font-bold text-white disabled:opacity-50"
                style={{ background: C.teal }}>
                {csvSaving ? "Importing..." : `Import ${csvPreview.length} records`}
              </button>
            </>
          )}
          {csvResults.map((message, i) => <p key={i} className={`text-xs ${message.startsWith("Saved:") ? "text-emerald-700" : "text-red-700"}`}>{message}</p>)}
        </div>
      )}

      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input value={search} onChange={(event) => setSearch(event.target.value)}
            placeholder="Search employee ID or faculty name..."
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-border bg-white text-[12.5px] focus:outline-none focus:ring-2 focus:ring-teal-500/20" />
        </div>
        <div className="flex gap-1.5">
          {["All", "Full-Time", "Part-Time"].map((type) => (
            <button type="button" key={type} onClick={() => setTypeFilter(type)}
              className="px-3 py-1.5 rounded-lg text-[11px] font-semibold"
              style={typeFilter === type ? { background: C.slate, color: "#fff" } : { background: "#fff", color: "#64748b", border: "1px solid #e2e8f0" }}>
              {type}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
        <AlertCircle size={17} className="mt-0.5 shrink-0" /><div><p className="font-semibold">Faculty records could not be loaded</p>
          <p className="text-xs mt-1">{error}</p><button type="button" onClick={() => void loadFaculty()} className="underline text-xs mt-2">Try again</button></div>
      </div>}

      <div className="bg-white rounded-xl border border-border shadow-sm overflow-x-auto">
        <table className="w-full min-w-[760px]">
          <thead><tr className="border-b border-border bg-slate-50">
            {["Employee ID", "Faculty Name", "Employment Type", "Maximum Units", "Availability", "Profile"].map((heading) =>
              <th key={heading} className="text-left px-4 py-3 text-[9.5px] font-bold uppercase tracking-wider text-muted-foreground">{heading}</th>)}
          </tr></thead>
          <tbody>
            {!loading && !error && filtered.map((member, index) => (
              <tr key={member.id} className={`border-b border-border/50 hover:bg-[#f7fafa] ${index % 2 ? "bg-[#fafbfd]" : ""}`}>
                <td className="px-4 py-3 text-[10.5px] text-muted-foreground" style={mono}>{member.employee_id}</td>
                <td className="px-4 py-3 text-[12.5px] font-semibold" style={{ color: C.slate }}>{member.full_name}</td>
                <td className="px-4 py-3 text-xs">{formatEmployment(member.employment_type)}</td>
                <td className="px-4 py-3 text-xs" style={mono}>{member.max_units} units</td>
                <td className="px-4 py-3"><span className="text-[10px] font-semibold px-2 py-1 rounded-full"
                  style={{ background: member.available ? `${C.teal}15` : "#fee2e2", color: member.available ? C.teal : "#b91c1c" }}>
                  {member.available ? "Available" : "Unavailable"}</span></td>
                <td className="px-4 py-3"><button type="button" onClick={() => void openProfile(member)}
                  className="text-[11px] font-semibold px-2.5 py-1 rounded-lg hover:bg-[#e8faf8]" style={{ color: C.teal }}>View Profile</button></td>
              </tr>
            ))}
            {loading && <tr><td colSpan={6} className="text-center py-12 text-sm text-muted-foreground">Loading faculty records...</td></tr>}
            {!loading && !error && filtered.length === 0 && <tr><td colSpan={6} className="text-center py-12">
              <UserRound size={28} className="mx-auto mb-2 text-muted-foreground" />
              <p className="text-sm font-semibold text-slate-600">{faculty.length === 0 ? "No faculty records found" : "No matching faculty"}</p>
              <p className="text-xs text-muted-foreground mt-1">{faculty.length === 0 ? "Add a faculty member or import a CSV file to get started." : "Try changing your search or employment filter."}</p>
            </td></tr>}
=======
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
>>>>>>> origin/main
          </tbody>
        </table>
      </div>

<<<<<<< HEAD
      <p className="text-[10px] text-muted-foreground">Showing {filtered.length} of {faculty.length} faculty records.</p>

      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4 overflow-y-auto">
          <form onSubmit={submitFaculty} className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto">
            <div className="sticky top-0 z-10 p-5 border-b flex justify-between items-center bg-white">
              <div><h2 className="text-lg font-bold" style={{ color: C.slate }}>{editingFacultyId !== null ? "Edit Faculty Profile" : "Add Faculty"}</h2>
                <p className="text-xs text-muted-foreground">{editingFacultyId !== null ? "Update faculty details and teaching schedules." : "Record will be saved to the OFWAS database."}</p></div>
              <button type="button" onClick={() => setShowForm(false)}><X size={20} /></button>
            </div>
            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="text-xs font-semibold">Employee ID *
                <input required value={form.employee_id} onChange={(e) => updateForm("employee_id", e.target.value)}
                  className="mt-1 w-full border rounded-lg p-2 font-normal" /></label>
              <label className="text-xs font-semibold">Full Name *
                <input required value={form.full_name} onChange={(e) => updateForm("full_name", e.target.value)}
                  className="mt-1 w-full border rounded-lg p-2 font-normal" /></label>
              <label className="text-xs font-semibold">Employment Type *
                <select value={form.employment_type} onChange={(e) => updateForm("employment_type", e.target.value as "full-time" | "part-time")}
                  className="mt-1 w-full border rounded-lg p-2 font-normal">
                  <option value="full-time">Full-Time</option><option value="part-time">Part-Time</option>
                </select></label>
              <label className="text-xs font-semibold">Tenure Status *
                <select value={form.tenure_status} onChange={(e) => updateForm("tenure_status", e.target.value)}
                  className="mt-1 w-full border rounded-lg p-2 font-normal">
                  <option value="tenured">Tenured</option><option value="non-tenured">Non-Tenured</option><option value="contractual">Contractual</option>
                </select></label>
              <label className="text-xs font-semibold">Maximum Teaching Units *
                <input required type="number" min="0" value={form.max_units}
                  onChange={(e) => updateForm("max_units", Number(e.target.value))}
                  className="mt-1 w-full border rounded-lg p-2 font-normal" /></label>
              <label className="text-xs font-semibold">Overload Units Allowed
                <input type="number" min="0" value={form.overload_allowed}
                  onChange={(e) => updateForm("overload_allowed", Number(e.target.value))}
                  className="mt-1 w-full border rounded-lg p-2 font-normal" /></label>
              <label className="flex items-center gap-2 text-xs font-semibold sm:col-span-2">
                <input type="checkbox" checked={form.available} onChange={(e) => updateForm("available", e.target.checked)} /> Currently available for teaching
              </label>

              <div className="sm:col-span-2 border-t pt-4">
                <SectionHeading>Academic Qualification (optional)</SectionHeading>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
                  <input aria-label="Degree" placeholder="Degree (e.g. MS)" id="qualification-degree" className="border rounded-lg p-2 text-xs" />
                  <input aria-label="Specialization" placeholder="Specialization" id="qualification-specialization" className="border rounded-lg p-2 text-xs" />
                  <input aria-label="Institution" placeholder="Institution" id="qualification-institution" className="border rounded-lg p-2 text-xs" />
                  <input aria-label="Year awarded" placeholder="Year awarded" type="number" id="qualification-year" className="border rounded-lg p-2 text-xs" />
                </div>
                <button type="button" onClick={() => {
                  const degree = (document.getElementById("qualification-degree") as HTMLInputElement).value.trim();
                  const specialization = (document.getElementById("qualification-specialization") as HTMLInputElement).value.trim();
                  const institution = (document.getElementById("qualification-institution") as HTMLInputElement).value.trim();
                  const year = Number((document.getElementById("qualification-year") as HTMLInputElement).value);
                  if (!degree || !specialization || !institution || !Number.isInteger(year) || year < 1900) {
                    setFormError("Complete all qualification fields and enter a valid year.");
                    return;
                  }
                  updateForm("qualifications", [...form.qualifications, { degree, specialization, institution, year_awarded: year, proficiency_level: 1 }]);
                  ["qualification-degree", "qualification-specialization", "qualification-institution", "qualification-year"].forEach((id) => {
                    (document.getElementById(id) as HTMLInputElement).value = "";
                  });
                  setFormError("");
                }} className="mt-2 text-xs font-semibold" style={{ color: C.teal }}>+ Add qualification</button>
                {form.qualifications.map((q, i) => <p key={i} className="text-xs mt-1">{q.degree} — {q.specialization} ({q.year_awarded})</p>)}
              </div>

              <div className="sm:col-span-2 border-t pt-4">
                <SectionHeading>Teaching Availability (optional)</SectionHeading>
                <p className="text-[11px] text-muted-foreground mt-2">
                  Select one or more days, then enter the class time for those days.
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-3">
                  {DAYS.slice(0, 6).map((day, i) => (
                    <label key={day} className="flex items-center gap-2 rounded-lg border p-2 text-xs">
                      <input id={`availability-day-${i}`} type="checkbox" value={i} />
                      <span>{day}</span>
                    </label>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
                  <label className="text-xs font-medium">
                    Class start time
                    <input id="availability-start" type="time"
                      aria-label="Class start time"
                      className="mt-1 w-full border rounded-lg p-2 text-xs" />
                  </label>
                  <label className="text-xs font-medium">
                    Class end time
                    <input id="availability-end" type="time"
                      aria-label="Class end time"
                      className="mt-1 w-full border rounded-lg p-2 text-xs" />
                  </label>
                </div>

                <button type="button" onClick={() => {
                  const selectedDays = DAYS.slice(0, 6)
                    .map((_, i) => {
                      const checkbox = document.getElementById(
                        `availability-day-${i}`
                      ) as HTMLInputElement;
                      return checkbox.checked ? i : null;
                    })
                    .filter((day): day is number => day !== null);

                  const start = (
                    document.getElementById("availability-start") as HTMLInputElement
                  ).value;
                  const end = (
                    document.getElementById("availability-end") as HTMLInputElement
                  ).value;

                  if (selectedDays.length === 0) {
                    setFormError("Select at least one day from Monday to Saturday.");
                    return;
                  }

                  if (!start || !end || start >= end) {
                    setFormError("Enter a valid class start and end time.");
                    return;
                  }

                  const newSlots = selectedDays.map((day) => ({
                    day_of_week: day,
                    start_time: start,
                    end_time: end,
                    recurring: true,
                  }));

                  updateForm("availability", [...form.availability, ...newSlots]);

                  selectedDays.forEach((day) => {
                    const checkbox = document.getElementById(
                      `availability-day-${day}`
                    ) as HTMLInputElement;
                    checkbox.checked = false;
                  });

                  setFormError("");
                }} className="mt-3 text-xs font-semibold" style={{ color: C.teal }}>
                  + Add selected day schedules
                </button>

                <div className="mt-3 space-y-2">
                  {form.availability.map((slot, i) => (
                    <div key={`${slot.day_of_week}-${slot.start_time}-${i}`}
                      className="flex items-center justify-between gap-3 rounded-lg border p-2">
                      <div className="text-xs">
                        <span className="font-semibold">{DAYS[slot.day_of_week]}</span>
                        <span className="text-muted-foreground ml-2">
                          {slot.start_time} ? {slot.end_time}
                        </span>
                      </div>
                      <button type="button"
                        aria-label={`Remove ${DAYS[slot.day_of_week]} schedule`}
                        onClick={() => updateForm(
                          "availability",
                          form.availability.filter((_, index) => index !== i)
                        )}
                        className="text-xs text-red-600">
                        Remove
                      </button>
                    </div>
                  ))}
                  {form.availability.length === 0 && (
                    <p className="text-[11px] text-muted-foreground">
                      No class schedules added yet.
                    </p>
                  )}
                </div>
              </div>
            </div>
            {formError && <p className="mx-5 mb-3 text-xs text-red-700">{formError}</p>}
            <div className="sticky bottom-0 bg-white border-t p-4 flex justify-end gap-2">
              <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 rounded-lg border text-xs">Cancel</button>
              <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg text-xs font-bold text-white disabled:opacity-50" style={{ background: C.teal }}>
                {saving ? "Saving..." : editingFacultyId !== null ? "Save Changes" : "Save Faculty"}
              </button>
            </div>
          </form>
        </div>
      )}

      {detailLoading && <div className="fixed inset-0 z-40 bg-black/20 flex items-center justify-center"><div className="bg-white rounded-xl p-5 shadow-xl text-sm">Loading faculty profile...</div></div>}
      {detailError && <div className="fixed bottom-5 right-5 z-50 bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 shadow-lg max-w-sm">
        <div className="flex items-start justify-between gap-3"><p className="text-xs">{detailError}</p><button type="button" onClick={() => setDetailError("")}><X size={16} /></button></div>
      </div>}
=======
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
>>>>>>> origin/main

      {selected && (
        <>
          <div className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm" onClick={() => setSelected(null)} />
<<<<<<< HEAD
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="w-full max-w-2xl max-h-[90vh] rounded-2xl bg-white shadow-2xl flex flex-col overflow-hidden">
            <div className="p-5 border-b border-border flex items-start justify-between" style={{ background: C.slate }}>
              <div><p className="text-[10px] text-white/55 mb-1" style={mono}>{selected.employee_id}</p>
                <h2 className="text-lg font-bold text-white">{selected.full_name}</h2>
                <p className="text-xs text-white/65 mt-1">{formatEmployment(selected.employment_type)} · {selected.tenure_status}</p></div>
              <button type="button" onClick={() => setSelected(null)} className="p-1.5 rounded-lg text-white/70 hover:bg-white/10"><X size={18} /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl p-3 text-center" style={{ background: `${C.teal}10` }}><p className="text-2xl font-bold" style={{ ...mono, color: C.teal }}>{selected.max_units}</p><p className="text-[10px] text-muted-foreground">Maximum Units</p></div>
                <div className="rounded-xl p-3 text-center bg-slate-50"><p className="text-2xl font-bold" style={{ ...mono, color: C.slate }}>{selected.available ? "Yes" : "No"}</p><p className="text-[10px] text-muted-foreground">Available</p></div>
              </div>
              <div><SectionHeading>Academic Qualifications</SectionHeading>
                {selected.qualifications?.length ? selected.qualifications.map((q) => <div key={q.id} className="border-b border-border/60 pb-3 mt-3">
                  <p className="text-sm font-semibold" style={{ color: C.slate }}>{q.degree}</p><p className="text-xs mt-1">{q.specialization}</p><p className="text-[10px] text-muted-foreground mt-1">{q.institution} · {q.year_awarded}</p>
                </div>) : <p className="text-xs text-muted-foreground mt-2">No qualification records available.</p>}
              </div>
              <div><SectionHeading>Teaching Availability</SectionHeading>
                {selected.availability?.length ? selected.availability.map((slot) => <div key={slot.id} className="flex justify-between gap-3 text-xs border-b border-border/50 pb-2 mt-2">
                  <span className="font-medium">{DAYS[slot.day_of_week] ?? `Day ${slot.day_of_week}`}</span><span className="text-muted-foreground" style={mono}>{slot.start_time} – {slot.end_time}</span>
                </div>) : <p className="text-xs text-muted-foreground mt-2">No availability records available.</p>}
              </div>
            </div>
            <div className="p-4 border-t border-border flex gap-3">
              <button
                type="button"
                onClick={() => void handleDeleteFaculty()}
                disabled={deleting}
                className="flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold border border-red-200 text-red-700 disabled:opacity-50"
              >
                <Trash2 size={14} />
                {deleting ? "Deleting..." : "Delete"}
              </button>
              <button type="button" onClick={openEditProfile}
                className="flex-1 py-2 rounded-xl text-xs font-bold text-white"
                style={{ background: C.teal }}>
                Edit Profile
              </button>
              <button type="button" onClick={() => setSelected(null)}
                className="flex-1 py-2 rounded-xl text-xs font-semibold border border-border">
                Close Profile
              </button>
            </div>
          </div>
=======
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
>>>>>>> origin/main
          </div>
        </>
      )}
    </div>
  );
}

export default FacultyPage;
