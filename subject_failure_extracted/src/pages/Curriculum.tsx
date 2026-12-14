import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Plus, RefreshCw } from "lucide-react";
import { C, Card, SectionHeading } from "../app/shared";
import { createSection, createSubject, getSections, getSubjects, type SectionRecord, type SubjectRecord } from "../services/api";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
function errText(error: unknown) { return error instanceof Error ? error.message : "The API request failed."; }

export default function Curriculum() {
  const [subjects, setSubjects] = useState<SubjectRecord[]>([]);
  const [sections, setSections] = useState<SectionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState<"subject" | "section" | null>(null);
  const [subjectForm, setSubjectForm] = useState({ code: "", name: "", units: "", required_specialization: "", min_class_size: "1", max_class_size: "50" });
  const [sectionForm, setSectionForm] = useState({ subject_id: "", section_code: "", semester: "", schedule_day: "0", schedule_start_time: "", schedule_end_time: "", room: "", enrollment: "0" });

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const [subjectRows, sectionRows] = await Promise.all([getSubjects(), getSections()]);
      setSubjects(subjectRows); setSections(sectionRows);
    } catch (err) { setError(errText(err)); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  const selectedSubject = subjects.find((subject) => subject.id === Number(sectionForm.subject_id));

  async function submitSubject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving("subject"); setError(null); setMessage(null);
    const units = Number(subjectForm.units), minSize = Number(subjectForm.min_class_size), maxSize = Number(subjectForm.max_class_size);
    if (!subjectForm.code.trim() || !subjectForm.name.trim() || !Number.isInteger(units) || units < 1 || !Number.isInteger(minSize) || minSize < 1 || !Number.isInteger(maxSize) || maxSize < minSize) {
      setError("Enter positive whole numbers for units and class size; maximum size must be at least the minimum."); setSaving(null); return;
    }
    try {
      await createSubject({ code: subjectForm.code.trim(), name: subjectForm.name.trim(), units, required_specialization: subjectForm.required_specialization.trim() || null, min_class_size: minSize, max_class_size: maxSize, active: true });
      setSubjectForm({ code: "", name: "", units: "", required_specialization: "", min_class_size: "1", max_class_size: "50" });
      try {
        const [subjectRows, sectionRows] = await Promise.all([getSubjects(), getSections()]);
        setSubjects(subjectRows); setSections(sectionRows); setMessage("Subject created and curriculum lists refreshed.");
      } catch (refreshError) { setError(`Subject was created, but refreshing the curriculum failed: ${errText(refreshError)}`); }
    } catch (err) { setError(errText(err)); }
    finally { setSaving(null); }
  }

  async function submitSection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving("section"); setError(null); setMessage(null);
    const subjectId = Number(sectionForm.subject_id), enrollment = Number(sectionForm.enrollment), day = Number(sectionForm.schedule_day);
    if (!Number.isInteger(subjectId) || subjectId < 1 || !selectedSubject || enrollment < selectedSubject.min_class_size || enrollment > selectedSubject.max_class_size || !sectionForm.section_code.trim() || !sectionForm.semester.trim() || !sectionForm.schedule_start_time || !sectionForm.schedule_end_time || sectionForm.schedule_end_time <= sectionForm.schedule_start_time || !Number.isInteger(enrollment) || enrollment < 0 || !Number.isInteger(day) || day < 0 || day > 6) {
      setError("Choose a subject and enter valid enrollment and schedule-day values."); setSaving(null); return;
    }
    try {
      await createSection({ subject_id: subjectId, section_code: sectionForm.section_code.trim(), semester: sectionForm.semester.trim(), schedule_day: day, schedule_start_time: sectionForm.schedule_start_time, schedule_end_time: sectionForm.schedule_end_time, room: sectionForm.room.trim() || null, enrollment, assigned: false });
      setSectionForm({ subject_id: "", section_code: "", semester: "", schedule_day: "0", schedule_start_time: "", schedule_end_time: "", room: "", enrollment: "0" });
      try {
        const [subjectRows, sectionRows] = await Promise.all([getSubjects(), getSections()]);
        setSubjects(subjectRows); setSections(sectionRows); setMessage("Section created and curriculum lists refreshed.");
      } catch (refreshError) { setError(`Section was created, but refreshing the curriculum failed: ${errText(refreshError)}`); }
    } catch (err) { setError(errText(err)); }
    finally { setSaving(null); }
  }

  return (
    <div className="space-y-5 p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><SectionHeading>Subjects and Sections</SectionHeading><p className="mt-1 text-xs text-muted-foreground">Loaded from the curriculum API. No import endpoint is available.</p></div><button type="button" onClick={() => void load()} disabled={loading || saving !== null} className="flex items-center gap-2 rounded-lg border border-border bg-white px-3 py-2 text-xs font-semibold disabled:opacity-50"><RefreshCw size={13} className={loading ? "animate-spin" : ""} />Refresh</button></div>
      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {message && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}
      {loading && <p role="status" className="text-sm text-muted-foreground">Loading curriculum...</p>}

      <div className="grid gap-4 xl:grid-cols-2">
        <Card className="p-4 sm:p-5"><SectionHeading>Subjects ({subjects.length})</SectionHeading>
          {!loading && !error && subjects.length === 0 && <p className="my-3 text-xs text-muted-foreground">No subjects yet. Add a subject to make sections available.</p>}
          {subjects.length > 0 && <div className="my-3 max-h-48 overflow-auto rounded-lg border border-border"><table className="w-full text-left text-xs"><thead className="sticky top-0 bg-slate-50"><tr><th className="p-2">Code</th><th className="p-2">Subject</th><th className="p-2">Units</th></tr></thead><tbody>{subjects.map((subject) => <tr key={subject.id} className="border-t border-border"><td className="p-2">{subject.code}</td><td className="p-2">{subject.name}</td><td className="p-2">{subject.units}</td></tr>)}</tbody></table></div>}
          <form onSubmit={submitSubject} className="space-y-3 border-t border-border pt-4"><h3 className="text-xs font-bold text-slate-700">Add subject</h3><div className="grid gap-3 sm:grid-cols-2">{([["code", "Subject code"], ["name", "Subject name"], ["units", "Units"], ["required_specialization", "Required specialization (optional)"], ["min_class_size", "Minimum class size"], ["max_class_size", "Maximum class size"]] as const).map(([key, label]) => <label key={key} htmlFor={`subject-${key}`} className="space-y-1 text-[11px] font-medium text-slate-600">{label}<input id={`subject-${key}`} name={key} required={key !== "required_specialization"} type={key === "units" || key.includes("class_size") ? "number" : "text"} min={key === "units" || key.includes("class_size") ? 1 : undefined} step={key === "units" || key.includes("class_size") ? 1 : undefined} value={subjectForm[key]} onChange={(event) => setSubjectForm((form) => ({ ...form, [key]: event.target.value }))} className="w-full rounded-lg border border-border px-3 py-2 text-xs" /></label>)}</div><button type="submit" disabled={saving !== null} className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-white disabled:opacity-50" style={{ background: C.teal }}><Plus size={13} />{saving === "subject" ? "Saving..." : "Add subject"}</button></form>
        </Card>

        <Card className="p-4 sm:p-5"><SectionHeading>Sections ({sections.length})</SectionHeading>
          {!loading && !error && sections.length === 0 && <p className="my-3 text-xs text-muted-foreground">No sections yet. Create one after adding a subject.</p>}
          {sections.length > 0 && <div className="my-3 max-h-48 overflow-auto rounded-lg border border-border"><table className="w-full text-left text-xs"><thead className="sticky top-0 bg-slate-50"><tr><th className="p-2">Section</th><th className="p-2">Subject ID</th><th className="p-2">Semester</th><th className="p-2">Assigned</th></tr></thead><tbody>{sections.map((section) => <tr key={section.id} className="border-t border-border"><td className="p-2">{section.section_code}</td><td className="p-2">{section.subject_id}</td><td className="p-2">{section.semester}</td><td className="p-2">{section.assigned ? "Yes" : "No"}</td></tr>)}</tbody></table></div>}
          <form onSubmit={submitSection} className="space-y-3 border-t border-border pt-4"><h3 className="text-xs font-bold text-slate-700">Add section</h3><div className="grid gap-3 sm:grid-cols-2">
            <label htmlFor="section-subject-id" className="space-y-1 text-[11px] font-medium text-slate-600">Subject<select id="section-subject-id" name="subject_id" required value={sectionForm.subject_id} onChange={(event) => setSectionForm((form) => ({ ...form, subject_id: event.target.value, enrollment: String(subjects.find((subject) => subject.id === Number(event.target.value))?.min_class_size ?? 0) }))} disabled={subjects.length === 0} className="w-full rounded-lg border border-border bg-white px-3 py-2 text-xs"><option value="">Select subject</option>{subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.code} ┬╖ {subject.name}</option>)}</select></label>
            <label htmlFor="section-code" className="space-y-1 text-[11px] font-medium text-slate-600">Section code<input id="section-code" name="section_code" required value={sectionForm.section_code} onChange={(event) => setSectionForm((form) => ({ ...form, section_code: event.target.value }))} className="w-full rounded-lg border border-border px-3 py-2 text-xs" /></label>
            <label htmlFor="section-semester" className="space-y-1 text-[11px] font-medium text-slate-600">Semester<input id="section-semester" name="semester" required value={sectionForm.semester} onChange={(event) => setSectionForm((form) => ({ ...form, semester: event.target.value }))} className="w-full rounded-lg border border-border px-3 py-2 text-xs" /></label>
            <label htmlFor="section-schedule-day" className="space-y-1 text-[11px] font-medium text-slate-600">Schedule day<select id="section-schedule-day" name="schedule_day" value={sectionForm.schedule_day} onChange={(event) => setSectionForm((form) => ({ ...form, schedule_day: event.target.value }))} className="w-full rounded-lg border border-border bg-white px-3 py-2 text-xs">{DAYS.map((day, index) => <option key={day} value={index}>{day}</option>)}</select></label>
            <label htmlFor="section-start-time" className="space-y-1 text-[11px] font-medium text-slate-600">Start time<input id="section-start-time" name="schedule_start_time" required type="time" value={sectionForm.schedule_start_time} onChange={(event) => setSectionForm((form) => ({ ...form, schedule_start_time: event.target.value }))} className="w-full rounded-lg border border-border px-3 py-2 text-xs" /></label>
            <label htmlFor="section-end-time" className="space-y-1 text-[11px] font-medium text-slate-600">End time<input id="section-end-time" name="schedule_end_time" required type="time" value={sectionForm.schedule_end_time} onChange={(event) => setSectionForm((form) => ({ ...form, schedule_end_time: event.target.value }))} className="w-full rounded-lg border border-border px-3 py-2 text-xs" /></label>
            <label htmlFor="section-room" className="space-y-1 text-[11px] font-medium text-slate-600">Room (optional)<input id="section-room" name="room" value={sectionForm.room} onChange={(event) => setSectionForm((form) => ({ ...form, room: event.target.value }))} className="w-full rounded-lg border border-border px-3 py-2 text-xs" /></label>
            <label htmlFor="section-enrollment" className="space-y-1 text-[11px] font-medium text-slate-600">Enrollment<input id="section-enrollment" name="enrollment" type="number" min="0" step="1" value={sectionForm.enrollment} onChange={(event) => setSectionForm((form) => ({ ...form, enrollment: event.target.value }))} className="w-full rounded-lg border border-border px-3 py-2 text-xs" /></label>
          </div><button type="submit" disabled={saving !== null || subjects.length === 0} title={subjects.length === 0 ? "Add a subject before creating a section." : undefined} className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50" style={{ background: C.teal }}><Plus size={13} />{saving === "section" ? "Saving..." : "Add section"}</button></form>
        </Card>
      </div>
    </div>
  );
}
