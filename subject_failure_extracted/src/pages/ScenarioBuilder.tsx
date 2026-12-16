import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  FlaskConical,
  Loader2,
  Play,
  RefreshCw,
  Save,
  Trash2,
} from "lucide-react";
import { C, mono, SectionHeading, Card } from "../app/shared";
import {
  createScenario,
  deleteScenario,
  getPolicyProfiles,
  getScenarios,
  simulateOptimization,
  updateScenario,
  type OptimizationResponse,
  type PolicyProfile,
  type ScenarioRecord,
} from "../services/api";

interface ScenarioConfiguration {
  policy_id: number;
  ft_max_units: number;
  pt_max_units: number;
  overload_limit: number;
  specialization_required: boolean;
  consecutive_limit: number;
  balance_priority: number;
}

function fromPolicy(policy: PolicyProfile): ScenarioConfiguration {
  return {
    policy_id: policy.id,
    ft_max_units: policy.ft_max_units,
    pt_max_units: policy.pt_max_units,
    overload_limit: policy.overload_limit,
    specialization_required: policy.specialization_required,
    consecutive_limit: policy.consecutive_limit,
    balance_priority: policy.balance_priority,
  };
}

function parseConfiguration(
  value: Record<string, unknown>,
): ScenarioConfiguration | null {
  const keys = [
    "policy_id",
    "ft_max_units",
    "pt_max_units",
    "overload_limit",
    "consecutive_limit",
    "balance_priority",
  ] as const;

  for (const key of keys) {
    if (!Number.isFinite(Number(value[key]))) return null;
  }

  if (typeof value.specialization_required !== "boolean") return null;

  return {
    policy_id: Number(value.policy_id),
    ft_max_units: Number(value.ft_max_units),
    pt_max_units: Number(value.pt_max_units),
    overload_limit: Number(value.overload_limit),
    consecutive_limit: Number(value.consecutive_limit),
    balance_priority: Number(value.balance_priority),
    specialization_required: value.specialization_required,
  };
}

function Setting({
  label,
  value,
  min,
  max,
  suffix = "",
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  suffix?: string;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block space-y-2">
      <span className="flex justify-between text-xs font-medium" style={{ color: C.slate }}>
        <span>{label}</span>
        <span style={mono}>{value}{suffix}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="w-full"
        style={{ accentColor: C.teal }}
      />
      <span className="flex justify-between text-[10px] text-muted-foreground" style={mono}>
        <span>{min}{suffix}</span>
        <span>{max}{suffix}</span>
      </span>
    </label>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <Card className="p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-2 text-2xl font-bold" style={{ ...mono, color: C.slate }}>
        {value}
      </p>
    </Card>
  );
}

export default function ScenarioBuilder() {
  const [policies, setPolicies] = useState<PolicyProfile[]>([]);
  const [scenarios, setScenarios] = useState<ScenarioRecord[]>([]);
  const [config, setConfig] = useState<ScenarioConfiguration | null>(null);
  const [scenarioName, setScenarioName] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [result, setResult] = useState<OptimizationResponse | null>(null);

  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const selectedPolicy = useMemo(
    () => policies.find((policy) => policy.id === config?.policy_id) ?? null,
    [policies, config?.policy_id],
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [policyData, scenarioData] = await Promise.all([
        getPolicyProfiles(),
        getScenarios(),
      ]);

      const activePolicies = policyData.filter((policy) => policy.active);
      setPolicies(activePolicies);
      setScenarios(scenarioData);

      setConfig((current) => {
        if (current) return current;
        return activePolicies.length > 0
          ? fromPolicy(activePolicies[0])
          : null;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  function changeConfig<K extends keyof ScenarioConfiguration>(
    key: K,
    value: ScenarioConfiguration[K],
  ) {
    setConfig((current) => current ? { ...current, [key]: value } : null);
    setResult(null);
    setNotice("");
  }

  function selectPolicy(id: number) {
    const policy = policies.find((item) => item.id === id);
    if (!policy) return;

    setConfig(fromPolicy(policy));
    setSelectedId(null);
    setScenarioName("");
    setResult(null);
    setError("");
    setNotice("");
  }

  function loadScenario(record: ScenarioRecord) {
    const parsed = parseConfiguration(record.configuration);

    setSelectedId(record.id);
    setScenarioName(record.name);
    setResult(null);
    setNotice("");

    if (!parsed) {
      setConfig(null);
      setError("This saved scenario has an invalid configuration.");
      return;
    }

    setConfig(parsed);
    setError("");
  }

  async function saveScenario() {
    if (!config) {
      setError("Select an active policy or load a valid saved scenario first.");
      return;
    }

    if (!scenarioName.trim()) {
      setError("Please enter a scenario name.");
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const payload = {
        name: scenarioName.trim(),
        configuration: { ...config },
      };

      const saved = selectedId === null
        ? await createScenario(payload)
        : await updateScenario(selectedId, payload);

      setSelectedId(saved.id);
      setScenarioName(saved.name);

      setScenarios((current) => [
        ...current.filter((item) => item.id !== saved.id),
        saved,
      ].sort((a, b) => a.name.localeCompare(b.name)));

      setNotice("Scenario saved successfully.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save scenario.");
    } finally {
      setSaving(false);
    }
  }

  async function removeScenario(record: ScenarioRecord) {
    if (!window.confirm(`Delete scenario "${record.name}"?`)) return;

    setDeletingId(record.id);
    setError("");
    setNotice("");

    try {
      await deleteScenario(record.id);
      setScenarios((current) => current.filter((item) => item.id !== record.id));

      if (selectedId === record.id) {
        setSelectedId(null);
        setScenarioName("");
        setResult(null);
        setConfig(policies.length > 0 ? fromPolicy(policies[0]) : null);
      }

      setNotice("Scenario deleted.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete scenario.");
    } finally {
      setDeletingId(null);
    }
  }

  async function runSimulation() {
    if (!config || !selectedPolicy) return;

    setRunning(true);
    setError("");
    setNotice("");
    setResult(null);

    try {
      const response = await simulateOptimization({
        policy_id: config.policy_id,
        ft_max_units: config.ft_max_units,
        pt_max_units: config.pt_max_units,
        overload_limit: config.overload_limit,
        specialization_required: config.specialization_required,
        consecutive_limit: config.consecutive_limit,
        balance_priority: config.balance_priority,
      });

      if (response.status !== "success") {
        throw new Error(`Simulation returned status: ${response.status}.`);
      }

      setResult(response);
      setNotice("Simulation completed. This is a preview; allocations were not persisted.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Simulation failed.");
    } finally {
      setRunning(false);
    }
  }

  const utilization = useMemo(() => {
    if (!result) return [];

    const faculty = new Map<number, { name: string; balance: number }>();

    for (const allocation of result.allocations ?? []) {
      const id = Number(allocation.faculty_id);
      const balance = Number(allocation.workload_balance);

      if (!Number.isFinite(id) || !Number.isFinite(balance)) continue;

      faculty.set(id, {
        name: allocation.faculty_name,
        balance,
      });
    }

    return [...faculty.entries()]
      .map(([id, item]) => ({ id, ...item }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [result]);

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 p-12 text-sm text-muted-foreground">
        <Loader2 size={18} className="animate-spin" />
        Loading policies and scenarios...
      </div>
    );
  }

  return (
    <div className="space-y-5 px-5 py-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold" style={{ color: C.slate }}>
            Scenario Builder
          </h1>
          <p className="mt-1 text-xs text-muted-foreground">
            Configure workload scenarios using actual institutional policy data.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadData()}
          className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-semibold"
        >
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {error && (
        <div role="alert" className="flex gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          <AlertCircle size={15} className="shrink-0" /> {error}
        </div>
      )}

      {notice && (
        <div role="status" className="flex gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700">
          <CheckCircle2 size={15} className="shrink-0" /> {notice}
        </div>
      )}

      <div className="grid items-start gap-4 xl:grid-cols-[360px_minmax(0,1fr)]">
        <Card className="space-y-5 p-5">
          <div>
            <SectionHeading>Scenario details</SectionHeading>
            <label className="mt-3 block space-y-1">
              <span className="text-xs font-medium" style={{ color: C.slate }}>
                Scenario name
              </span>
              <input
                value={scenarioName}
                onChange={(event) => setScenarioName(event.target.value)}
                placeholder="Enter scenario name"
                className="w-full rounded-lg border border-border px-3 py-2 text-sm"
              />
            </label>
          </div>

          <div>
            <SectionHeading>Active workload policy</SectionHeading>

            {policies.length > 0 ? (
              <select
                value={config?.policy_id ?? ""}
                onChange={(event) => selectPolicy(Number(event.target.value))}
                className="mt-3 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              >
                {policies.map((policy) => (
                  <option key={policy.id} value={policy.id}>
                    {policy.name} — v{policy.version}
                  </option>
                ))}
              </select>
            ) : (
              <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                No active workload policy exists in the database. An authorized policy is required before running a new simulation.
              </div>
            )}

            {selectedPolicy && (
              <p className="mt-2 text-[10px] text-muted-foreground">
                Policy version {selectedPolicy.version}
              </p>
            )}
          </div>

          {config && (
            <>
              <div className="space-y-4">
                <SectionHeading>Workload limits</SectionHeading>

                <Setting
                  label="Full-time maximum units"
                  value={config.ft_max_units}
                  min={1}
                  max={40}
                  onChange={(v) => changeConfig("ft_max_units", v)}
                />

                <Setting
                  label="Part-time maximum units"
                  value={config.pt_max_units}
                  min={1}
                  max={40}
                  onChange={(v) => changeConfig("pt_max_units", v)}
                />

                <Setting
                  label="Allowable overload"
                  value={config.overload_limit}
                  min={0}
                  max={20}
                  onChange={(v) => changeConfig("overload_limit", v)}
                />
              </div>

              <div className="space-y-4 border-t border-border pt-4">
                <SectionHeading>Constraints</SectionHeading>

                <label className="flex items-center justify-between gap-3 text-xs">
                  <span>Require specialization match</span>
                  <input
                    type="checkbox"
                    checked={config.specialization_required}
                    onChange={(event) =>
                      changeConfig("specialization_required", event.target.checked)
                    }
                    className="h-4 w-4 accent-teal-600"
                  />
                </label>

                <Setting
                  label="Maximum consecutive teaching limit"
                  value={config.consecutive_limit}
                  min={1}
                  max={12}
                  onChange={(v) => changeConfig("consecutive_limit", v)}
                />
              </div>

              <div className="space-y-4 border-t border-border pt-4">
                <SectionHeading>Optimization objectives</SectionHeading>

                <Setting
                  label="Balance priority weight"
                  value={Math.round(config.balance_priority * 100)}
                  min={0}
                  max={100}
                  suffix="%"
                  onChange={(v) => changeConfig("balance_priority", v / 100)}
                />
              </div>
            </>
          )}

          <div className="flex gap-2 border-t border-border pt-4">
            <button
              type="button"
              onClick={() => void runSimulation()}
              disabled={!config || !selectedPolicy || running}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-xs font-bold text-white disabled:opacity-40"
              style={{ background: C.teal }}
            >
              {running
                ? <Loader2 size={14} className="animate-spin" />
                : <Play size={14} />}
              {running ? "Simulating..." : "Run simulation"}
            </button>

            <button
              type="button"
              onClick={() => void saveScenario()}
              disabled={!config || saving}
              className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2.5 text-xs font-semibold disabled:opacity-40"
            >
              {saving
                ? <Loader2 size={14} className="animate-spin" />
                : <Save size={14} />}
              {selectedId === null ? "Save" : "Update"}
            </button>
          </div>
        </Card>

        <div className="space-y-4">
          <div>
            <SectionHeading>Simulation results</SectionHeading>

            {!result ? (
              <Card className="mt-3 flex min-h-40 flex-col items-center justify-center gap-2 p-6 text-center">
                <FlaskConical size={24} className="text-muted-foreground" />
                <p className="text-sm font-semibold" style={{ color: C.slate }}>
                  No simulation results
                </p>
                <p className="max-w-md text-xs text-muted-foreground">
                  Results will appear here only after a successful simulation.
                </p>
              </Card>
            ) : (
              <>
                <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  <Metric
                    label="Fitness score"
                    value={Number(result.total_fitness).toFixed(4)}
                  />
                  <Metric
                    label="Hard conflicts"
                    value={String(result.total_conflicts)}
                  />
                  <Metric
                    label="Average match quality"
                    value={`${(Number(result.avg_match_quality) * 100).toFixed(1)}%`}
                  />
                  <Metric
                    label="Assigned sections"
                    value={String(result.metrics?.assigned_sections ?? result.allocations.length)}
                  />
                </div>

                <Card className="mt-4 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <SectionHeading>Faculty utilization</SectionHeading>
                    <span className="text-[10px] text-muted-foreground">
                      Actual workload_balance values
                    </span>
                  </div>

                  {utilization.length === 0 ? (
                    <p className="py-6 text-center text-xs text-muted-foreground">
                      No faculty utilization values were returned.
                    </p>
                  ) : (
                    <div className="mt-3 overflow-x-auto">
                      <table className="w-full min-w-[400px] text-left text-xs">
                        <thead>
                          <tr className="border-b border-border text-muted-foreground">
                            <th className="py-2">Faculty</th>
                            <th className="py-2 text-right">Utilization</th>
                            <th className="w-2/5 py-2">Level</th>
                          </tr>
                        </thead>
                        <tbody>
                          {utilization.map((faculty) => {
                            const percent = faculty.balance * 100;

                            return (
                              <tr key={faculty.id} className="border-b border-border last:border-0">
                                <td className="py-2.5 font-medium" style={{ color: C.slate }}>
                                  {faculty.name}
                                </td>
                                <td className="py-2.5 text-right" style={mono}>
                                  {percent.toFixed(1)}%
                                </td>
                                <td className="py-2.5">
                                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                                    <div
                                      className="h-full rounded-full"
                                      style={{
                                        width: `${Math.max(0, Math.min(100, percent))}%`,
                                        background: C.teal,
                                      }}
                                    />
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </Card>

                <Card className="mt-4 overflow-hidden p-4">
                  <SectionHeading>Allocation preview</SectionHeading>

                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full min-w-[600px] text-left text-xs">
                      <thead>
                        <tr className="border-b border-border text-muted-foreground">
                          <th className="py-2">Faculty</th>
                          <th className="py-2">Section</th>
                          <th className="py-2">Subject</th>
                          <th className="py-2 text-right">Units</th>
                          <th className="py-2 text-right">Match</th>
                        </tr>
                      </thead>
                      <tbody>
                        {result.allocations.map((allocation, index) => (
                          <tr
                            key={`${allocation.faculty_id}-${allocation.section_code}-${index}`}
                            className="border-b border-border last:border-0"
                          >
                            <td className="py-2.5">{allocation.faculty_name}</td>
                            <td className="py-2.5">{allocation.section_code}</td>
                            <td className="py-2.5">{allocation.subject_name}</td>
                            <td className="py-2.5 text-right" style={mono}>
                              {allocation.units}
                            </td>
                            <td className="py-2.5 text-right" style={mono}>
                              {(Number(allocation.match_quality) * 100).toFixed(1)}%
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card>
              </>
            )}
          </div>

          <Card className="p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <SectionHeading>Saved scenarios</SectionHeading>
                <p className="mt-1 text-[10px] text-muted-foreground">
                  Database records for the signed-in administrator.
                </p>
              </div>
              <span className="rounded-full bg-muted px-2 py-1 text-[10px]" style={mono}>
                {scenarios.length}
              </span>
            </div>

            {scenarios.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground">
                No saved scenarios found.
              </div>
            ) : (
              <div className="mt-3 divide-y divide-border">
                {scenarios.map((record) => (
                  <div key={record.id} className="flex items-center gap-3 py-3">
                    <button
                      type="button"
                      onClick={() => loadScenario(record)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <span className="block truncate text-xs font-semibold" style={{ color: C.slate }}>
                        {record.name}
                      </span>
                      <span className="mt-1 block text-[10px] text-muted-foreground">
                        Updated {new Date(record.updated_at).toLocaleString()}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => loadScenario(record)}
                      className="rounded-md border border-border px-2.5 py-1.5 text-[10px] font-semibold"
                    >
                      Load
                    </button>

                    <button
                      type="button"
                      onClick={() => void removeScenario(record)}
                      disabled={deletingId === record.id}
                      aria-label={`Delete ${record.name}`}
                      className="rounded-md p-2 text-red-600 hover:bg-red-50 disabled:opacity-40"
                    >
                      {deletingId === record.id
                        ? <Loader2 size={14} className="animate-spin" />
                        : <Trash2 size={14} />}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
