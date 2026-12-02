import { useState } from "react";
import { Link } from "react-router-dom";
import ConfirmModal from "../components/ConfirmModal";
import Notice from "../components/Notice";
import SessionFormModal from "../components/SessionFormModal";
import StatusBadge from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";
import useApiData from "../hooks/useApiData";
import api, { getErrorMessage } from "../lib/api";
import { addDays, startOfWeek, toISODate } from "../lib/date";
import { formatDate, formatDayHeading } from "../lib/format";
import PageHeader from "../components/PageHeader";

const selectCls =
    "rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500";

export default function Schedule() {
    const { user } = useAuth();
    const canWrite = user.role === "admin" || user.role === "trainer";
    const isTrainer = user.role === "trainer";

    const [weekStart, setWeekStart] = useState(() => startOfWeek());
    const [trainerId, setTrainerId] = useState("");
    const from = toISODate(weekStart);
    const to = toISODate(addDays(weekStart, 6));
    const todayStr = toISODate(new Date());

    const sessions = useApiData("/pt-sessions", {
        from,
        to,
        trainer_id: trainerId || undefined,
    });
    const trainers = useApiData("/trainers", {}, !isTrainer);
    const programs = useApiData(
        "/programs",
        { current: 1, per_page: 100 },
        canWrite,
    );

    const [notice, setNotice] = useState(null);
    const [form, setForm] = useState({ open: false, session: null });
    const [cancelTarget, setCancelTarget] = useState(null);
    const [busyId, setBusyId] = useState(null);

    const items = sessions.data?.items ?? [];
    const now = new Date();
    const isStarted = (s) => new Date(s.starts_at) <= now;
    const needsAttendance = (s) => s.status === "scheduled" && isStarted(s);
    const pendingCount = items.filter(needsAttendance).length;

    const days = Array.from({ length: 7 }, (_, i) =>
        toISODate(addDays(weekStart, i)),
    );
    const byDay = Object.fromEntries(days.map((d) => [d, []]));
    items.forEach((s) => byDay[s.date]?.push(s));

    const run = async (id, call) => {
        setBusyId(id);
        try {
            const res = await call();
            setNotice({ type: "success", text: res.data.message });
            sessions.reload();
        } catch (err) {
            setNotice({ type: "error", text: getErrorMessage(err) });
        } finally {
            setBusyId(null);
            setCancelTarget(null);
        }
    };

    const mark = (s, status) =>
        run(s.id, () =>
            api.patch(`/pt-sessions/${s.id}/attendance`, { status }),
        );

    const onSaved = (message) => {
        setForm({ open: false, session: null });
        setNotice({ type: "success", text: message });
        sessions.reload();
    };

    const linkBtn =
        "px-1 py-1 text-sm font-medium text-indigo-600 hover:underline disabled:opacity-50";

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h1 className="text-xl font-semibold text-gray-900">
                    Jadwal Sesi PT
                </h1>
                <PageHeader
                    title="Jadwal Sesi PT"
                    subtitle="Jadwal mingguan sesi personal training.">
                    {canWrite && (
                        <button
                            onClick={() =>
                                setForm({ open: true, session: null })
                            }
                            className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">
                            + Jadwalkan Sesi
                        </button>
                    )}
                </PageHeader>
            </div>

            <div className="flex flex-wrap items-center gap-2">
                <button
                    onClick={() => setWeekStart(addDays(weekStart, -7))}
                    className={selectCls}>
                    ← Minggu lalu
                </button>
                <button
                    onClick={() => setWeekStart(startOfWeek())}
                    className={selectCls}>
                    Minggu ini
                </button>
                <button
                    onClick={() => setWeekStart(addDays(weekStart, 7))}
                    className={selectCls}>
                    Minggu depan →
                </button>
                <span className="text-sm font-medium text-gray-700">
                    {formatDate(from)} – {formatDate(to)}
                </span>

                {!isTrainer && (
                    <select
                        value={trainerId}
                        onChange={(e) => setTrainerId(e.target.value)}
                        className={`${selectCls} ml-auto`}>
                        <option value="">Semua trainer</option>
                        {trainers.data?.map((t) => (
                            <option key={t.id} value={t.id}>
                                {t.name}
                            </option>
                        ))}
                    </select>
                )}
            </div>

            <Notice notice={notice} onClose={() => setNotice(null)} />

            {pendingCount > 0 && canWrite && (
                <div className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-700">
                    {pendingCount} sesi sudah berlangsung dan belum dicatat
                    kehadirannya.
                </div>
            )}

            {sessions.error && (
                <div className="flex items-center justify-between rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
                    <span>{sessions.error}</span>
                    <button
                        onClick={sessions.reload}
                        className="font-medium underline">
                        Coba lagi
                    </button>
                </div>
            )}

            <div
                className={`space-y-3 ${sessions.loading ? "opacity-50" : ""}`}>
                {days.map((d) => (
                    <section
                        key={d}
                        className={`rounded-xl border bg-white ${d === todayStr ? "border-indigo-300 ring-1 ring-indigo-200" : "border-gray-200"}`}>
                        <h2 className="border-b border-gray-100 px-4 py-2 text-sm font-semibold capitalize text-gray-900">
                            {formatDayHeading(d)}
                            {d === todayStr && (
                                <span className="ml-2 text-xs font-normal text-indigo-600">
                                    Hari ini
                                </span>
                            )}
                        </h2>

                        {byDay[d].length === 0 ? (
                            <div className="px-4 py-3 text-sm text-gray-400">
                                Tidak ada sesi.
                            </div>
                        ) : (
                            <ul className="divide-y divide-gray-100">
                                {byDay[d].map((s) => (
                                    <li
                                        key={s.id}
                                        className={`flex flex-wrap items-start justify-between gap-3 px-4 py-3 ${needsAttendance(s) ? "bg-amber-50/50" : ""}`}>
                                        <div className="min-w-0">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="font-mono text-sm text-gray-900">
                                                    {s.start_time}–{s.end_time}
                                                </span>
                                                <StatusBadge state={s.status} />
                                                {s.workout_split && (
                                                    <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
                                                        {s.workout_split}
                                                    </span>
                                                )}
                                            </div>
                                            <div className="mt-1 text-sm">
                                                <Link
                                                    to={`/coaching/programs/${s.training_program_id}`}
                                                    className="font-medium text-gray-900 hover:text-indigo-600 hover:underline">
                                                    {s.member?.name}
                                                </Link>
                                                {!isTrainer && (
                                                    <span className="text-gray-500">
                                                        {" "}
                                                        · {s.trainer?.name}
                                                    </span>
                                                )}
                                            </div>
                                            {s.notes && (
                                                <div className="mt-0.5 text-xs text-gray-500">
                                                    {s.notes}
                                                </div>
                                            )}
                                        </div>

                                        {canWrite && (
                                            <div className="flex flex-wrap items-center gap-2">
                                                {s.status !== "cancelled" &&
                                                    isStarted(s) && (
                                                        <>
                                                            <button
                                                                disabled={
                                                                    busyId ===
                                                                        s.id ||
                                                                    s.status ===
                                                                        "attended"
                                                                }
                                                                onClick={() =>
                                                                    mark(
                                                                        s,
                                                                        "attended",
                                                                    )
                                                                }
                                                                className="rounded-md border border-green-200 px-2.5 py-1 text-sm text-green-700 hover:bg-green-50 disabled:opacity-50">
                                                                Hadir
                                                            </button>
                                                            <button
                                                                disabled={
                                                                    busyId ===
                                                                        s.id ||
                                                                    s.status ===
                                                                        "no_show"
                                                                }
                                                                onClick={() =>
                                                                    mark(
                                                                        s,
                                                                        "no_show",
                                                                    )
                                                                }
                                                                className="rounded-md border border-red-200 px-2.5 py-1 text-sm text-red-600 hover:bg-red-50 disabled:opacity-50">
                                                                Tidak hadir
                                                            </button>
                                                        </>
                                                    )}
                                                {s.status === "scheduled" && (
                                                    <>
                                                        <button
                                                            className={linkBtn}
                                                            onClick={() =>
                                                                setForm({
                                                                    open: true,
                                                                    session: s,
                                                                })
                                                            }>
                                                            Edit
                                                        </button>
                                                        <button
                                                            className="px-1 py-1 text-sm font-medium text-red-600 hover:underline"
                                                            onClick={() =>
                                                                setCancelTarget(
                                                                    s,
                                                                )
                                                            }>
                                                            Batalkan
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>
                ))}
            </div>

            {form.open && (
                <SessionFormModal
                    session={form.session}
                    programs={programs.data?.items ?? []}
                    showTrainer={!isTrainer}
                    onClose={() => setForm({ open: false, session: null })}
                    onSaved={onSaved}
                />
            )}

            {cancelTarget && (
                <ConfirmModal
                    title="Batalkan sesi?"
                    confirmLabel="Batalkan sesi"
                    danger
                    busy={busyId === cancelTarget.id}
                    onConfirm={() =>
                        run(cancelTarget.id, () =>
                            api.post(`/pt-sessions/${cancelTarget.id}/cancel`),
                        )
                    }
                    onClose={() => setCancelTarget(null)}>
                    Sesi{" "}
                    <span className="font-medium text-gray-900">
                        {cancelTarget.member?.name}
                    </span>
                    , {formatDate(cancelTarget.date)} pukul{" "}
                    {cancelTarget.start_time}, akan dibatalkan dan slotnya
                    dilepas.
                </ConfirmModal>
            )}
        </div>
    );
}
