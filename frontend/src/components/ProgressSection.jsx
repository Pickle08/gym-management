import { useState } from "react";
import {
    CartesianGrid,
    Line,
    LineChart,
    ReferenceLine,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";
import ConfirmModal from "./ConfirmModal";
import Notice from "./Notice";
import ProgressLogFormModal from "./ProgressLogFormModal";
import useApiData from "../hooks/useApiData";
import api, { getErrorMessage } from "../lib/api";
import { formatDate, formatPeriod } from "../lib/format";

const INDIGO = "#4f46e5";

const signed = (n, unit) =>
    n === null || n === undefined ? "-" : `${n > 0 ? "+" : ""}${n} ${unit}`;

function Stat({ label, value, hint }) {
    return (
        <div className="rounded-lg bg-gray-50 px-4 py-3">
            <div className="text-xs text-gray-500">{label}</div>
            <div className="mt-0.5 text-lg font-semibold text-gray-900">
                {value}
            </div>
            {hint && <div className="text-xs text-gray-400">{hint}</div>}
        </div>
    );
}

function ProgressBar({ pct }) {
    if (pct === null) return null;

    const wrongWay = pct < 0;
    const done = pct >= 100;
    const width = Math.max(0, Math.min(100, pct));

    return (
        <div>
            <div className="flex justify-between text-xs text-gray-500">
                <span>Progres menuju target</span>
                <span
                    className={`font-medium ${wrongWay ? "text-amber-600" : "text-gray-900"}`}>
                    {pct}%
                </span>
            </div>
            <div className="mt-1 h-2 rounded-full bg-gray-100">
                <div
                    className={`h-2 rounded-full ${wrongWay ? "bg-amber-400" : done ? "bg-green-500" : "bg-indigo-500"}`}
                    style={{ width: `${width}%` }}
                />
            </div>
            {wrongWay && (
                <p className="mt-1 text-xs text-amber-600">
                    Berat terakhir bergerak menjauhi target dibanding berat
                    awal.
                </p>
            )}
            {done && (
                <p className="mt-1 text-xs text-green-600">Target tercapai.</p>
            )}
        </div>
    );
}

function TrendChart({ items, summary, metric }) {
    const isWeight = metric === "weight";
    const key = isWeight ? "weight_kg" : "body_fat_pct";
    const unit = isWeight ? "kg" : "%";
    const data = items.filter((i) => i[key] !== null);

    if (data.length === 0) return null;

    // garis referensi awal dan target hanya untuk berat badan
    const refs = isWeight
        ? [
              { y: summary.initial_weight_kg, label: "Awal", color: "#6b7280" },
              {
                  y: summary.target_weight_kg,
                  label: "Target",
                  color: "#059669",
              },
          ].filter((r) => r.y !== null && r.y !== undefined)
        : [];

    // domain harus memuat garis referensi, kalau tidak target bisa keluar dari grafik
    const all = [...data.map((i) => i[key]), ...refs.map((r) => r.y)];
    const domain = [
        Math.max(0, Math.floor(Math.min(...all)) - 1),
        Math.ceil(Math.max(...all)) + 1,
    ];

    return (
        <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
                <LineChart
                    data={data}
                    margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis
                        dataKey="log_date"
                        tickFormatter={(d) => formatPeriod(d, "day")}
                        minTickGap={24}
                        tick={{ fontSize: 12 }}
                    />
                    <YAxis domain={domain} width={44} tick={{ fontSize: 12 }} />
                    <Tooltip
                        labelFormatter={(d) => formatDate(d)}
                        formatter={(v) => [
                            `${v} ${unit}`,
                            isWeight ? "Berat" : "Lemak tubuh",
                        ]}
                    />
                    {refs.map((r) => (
                        <ReferenceLine
                            key={r.label}
                            y={r.y}
                            stroke={r.color}
                            strokeDasharray="5 4"
                            label={{
                                value: `${r.label} ${r.y}`,
                                position: "insideTopRight",
                                fontSize: 11,
                                fill: r.color,
                            }}
                        />
                    ))}
                    <Line
                        type="monotone"
                        dataKey={key}
                        stroke={INDIGO}
                        strokeWidth={2}
                        dot={{ r: 3 }}
                        activeDot={{ r: 5 }}
                    />
                </LineChart>
            </ResponsiveContainer>
        </div>
    );
}

export default function ProgressSection({ program, canWrite }) {
    const logs = useApiData(`/programs/${program.id}/logs`, {});
    const [metric, setMetric] = useState("weight");
    const [notice, setNotice] = useState(null);
    const [form, setForm] = useState({ open: false, log: null });
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [busy, setBusy] = useState(false);

    const items = logs.data?.items ?? [];
    const s = logs.data?.summary;
    const hasFat = items.some((i) => i.body_fat_pct !== null);
    const shownMetric = metric === "fat" && hasFat ? "fat" : "weight";
    const notStarted = program.state === "upcoming";

    const onSaved = (message) => {
        setForm({ open: false, log: null });
        setNotice({ type: "success", text: message });
        logs.reload();
    };

    const confirmDelete = async () => {
        setBusy(true);
        try {
            const res = await api.delete(`/progress-logs/${deleteTarget.id}`);
            setNotice({ type: "success", text: res.data.message });
            logs.reload();
        } catch (err) {
            setNotice({ type: "error", text: getErrorMessage(err) });
        } finally {
            setBusy(false);
            setDeleteTarget(null);
        }
    };

    const linkBtn =
        "px-1 py-1.5 text-sm font-medium text-indigo-600 hover:underline";

    return (
        <div className="rounded-xl border border-gray-200 bg-white p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-gray-900">
                    Progres
                </h2>
                {canWrite && (
                    <button
                        onClick={() => setForm({ open: true, log: null })}
                        disabled={notStarted}
                        title={notStarted ? "Program belum dimulai" : undefined}
                        className="rounded-md bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50">
                        + Catat Progres
                    </button>
                )}
            </div>

            <Notice notice={notice} onClose={() => setNotice(null)} />

            {logs.error && (
                <div className="flex items-center justify-between rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
                    <span>{logs.error}</span>
                    <button
                        onClick={logs.reload}
                        className="font-medium underline">
                        Coba lagi
                    </button>
                </div>
            )}

            {!logs.data && !logs.error && (
                <div className="text-sm text-gray-500">Memuat...</div>
            )}

            {logs.data && (
                <div className="mt-4 space-y-5">
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        <Stat
                            label="Berat awal"
                            value={`${s.initial_weight_kg} kg`}
                        />
                        <Stat
                            label="Berat terbaru"
                            value={
                                s.latest_weight_kg !== null
                                    ? `${s.latest_weight_kg} kg`
                                    : "-"
                            }
                            hint={
                                s.latest_date
                                    ? formatDate(s.latest_date)
                                    : "Belum ada pencatatan"
                            }
                        />
                        <Stat
                            label="Target"
                            value={
                                s.target_weight_kg !== null
                                    ? `${s.target_weight_kg} kg`
                                    : "-"
                            }
                        />
                        <Stat
                            label="Perubahan"
                            value={signed(s.change_kg, "kg")}
                            hint={
                                s.remaining_kg !== null
                                    ? `Sisa ke target: ${signed(s.remaining_kg, "kg")}`
                                    : undefined
                            }
                        />
                    </div>

                    <ProgressBar pct={s.progress_pct} />

                    {items.length === 0 ? (
                        <div className="rounded-lg border border-dashed border-gray-300 px-4 py-8 text-center text-sm text-gray-500">
                            Belum ada pencatatan.{" "}
                            {canWrite && !notStarted
                                ? "Catat penimbangan pertama untuk mulai melihat grafik."
                                : ""}
                        </div>
                    ) : (
                        <>
                            <div>
                                {hasFat && (
                                    <div className="mb-2 flex w-fit gap-1 rounded-lg bg-gray-100 p-1">
                                        {[
                                            ["weight", "Berat badan"],
                                            ["fat", "Lemak tubuh"],
                                        ].map(([key, label]) => (
                                            <button
                                                key={key}
                                                onClick={() => setMetric(key)}
                                                className={`rounded-md px-3 py-1 text-sm font-medium ${
                                                    shownMetric === key
                                                        ? "bg-white text-indigo-700 shadow-sm"
                                                        : "text-gray-600 hover:text-gray-900"
                                                }`}>
                                                {label}
                                            </button>
                                        ))}
                                    </div>
                                )}
                                <TrendChart
                                    items={items}
                                    summary={s}
                                    metric={shownMetric}
                                />
                            </div>

                            <div className="overflow-x-auto rounded-lg border border-gray-200">
                                <table className="min-w-full text-left text-sm">
                                    <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                                        <tr>
                                            <th className="px-4 py-2">
                                                Tanggal
                                            </th>
                                            <th className="px-4 py-2">Berat</th>
                                            <th className="px-4 py-2">Lemak</th>
                                            <th className="px-4 py-2">
                                                Catatan
                                            </th>
                                            <th className="px-4 py-2">
                                                Dicatat oleh
                                            </th>
                                            {canWrite && (
                                                <th className="px-4 py-2 text-right">
                                                    Aksi
                                                </th>
                                            )}
                                        </tr>
                                    </thead>
                                    <tbody
                                        className={`divide-y divide-gray-100 ${logs.loading ? "opacity-50" : ""}`}>
                                        {[...items].reverse().map((l) => (
                                            <tr key={l.id}>
                                                <td className="whitespace-nowrap px-4 py-2 text-gray-900">
                                                    {formatDate(l.log_date)}
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-2 font-medium text-gray-900">
                                                    {l.weight_kg} kg
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-2 text-gray-600">
                                                    {l.body_fat_pct !== null
                                                        ? `${l.body_fat_pct}%`
                                                        : "-"}
                                                </td>
                                                <td className="px-4 py-2 text-gray-600">
                                                    {l.notes || "-"}
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-2 text-xs text-gray-500">
                                                    {l.recorded_by}
                                                </td>
                                                {canWrite && (
                                                    <td className="whitespace-nowrap px-4 py-2 text-right">
                                                        <div className="flex justify-end gap-3">
                                                            <button
                                                                className={
                                                                    linkBtn
                                                                }
                                                                onClick={() =>
                                                                    setForm({
                                                                        open: true,
                                                                        log: l,
                                                                    })
                                                                }>
                                                                Edit
                                                            </button>
                                                            <button
                                                                className="px-1 py-1.5 text-sm font-medium text-red-600 hover:underline"
                                                                onClick={() =>
                                                                    setDeleteTarget(
                                                                        l,
                                                                    )
                                                                }>
                                                                Hapus
                                                            </button>
                                                        </div>
                                                    </td>
                                                )}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    )}

                    {!canWrite && program.status !== "active" && (
                        <p className="text-xs text-gray-500">
                            Program sudah ditutup, riwayat ini hanya bisa
                            dibaca.
                        </p>
                    )}
                </div>
            )}

            {form.open && (
                <ProgressLogFormModal
                    program={program}
                    log={form.log}
                    onClose={() => setForm({ open: false, log: null })}
                    onSaved={onSaved}
                />
            )}

            {deleteTarget && (
                <ConfirmModal
                    title="Hapus pencatatan?"
                    confirmLabel="Hapus"
                    danger
                    busy={busy}
                    onConfirm={confirmDelete}
                    onClose={() => setDeleteTarget(null)}>
                    Pencatatan tanggal{" "}
                    <span className="font-medium text-gray-900">
                        {formatDate(deleteTarget.log_date)}
                    </span>{" "}
                    ({deleteTarget.weight_kg} kg) akan dihapus.
                </ConfirmModal>
            )}
        </div>
    );
}
