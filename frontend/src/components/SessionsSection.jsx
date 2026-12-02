import { useState } from "react";
import { Link } from "react-router-dom";
import Notice from "./Notice";
import SessionFormModal from "./SessionFormModal";
import StatusBadge from "./StatusBadge";
import useApiData from "../hooks/useApiData";
import { formatDate } from "../lib/format";

export default function SessionsSection({ program, canWrite }) {
    const sessions = useApiData("/pt-sessions", { program_id: program.id });
    const [open, setOpen] = useState(false);
    const [notice, setNotice] = useState(null);

    const items = sessions.data?.items ?? [];
    const count = (st) => items.filter((s) => s.status === st).length;

    return (
        <div className="rounded-xl border border-gray-200 bg-white p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-gray-900">
                    Sesi PT
                </h2>
                <div className="flex items-center gap-3">
                    <Link
                        to="/schedule"
                        className="text-sm font-medium text-indigo-600 hover:underline">
                        Buka jadwal mingguan
                    </Link>
                    {canWrite && (
                        <button
                            onClick={() => setOpen(true)}
                            className="rounded-md bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700">
                            + Jadwalkan
                        </button>
                    )}
                </div>
            </div>

            <Notice notice={notice} onClose={() => setNotice(null)} />

            {sessions.error && (
                <div className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
                    {sessions.error}
                </div>
            )}
            {!sessions.data && !sessions.error && (
                <div className="text-sm text-gray-500">Memuat...</div>
            )}

            {sessions.data && (
                <>
                    <p className="mb-3 text-sm text-gray-600">
                        {count("attended")} hadir · {count("no_show")} tidak
                        hadir · {count("scheduled")} terjadwal ·{" "}
                        {count("cancelled")} dibatalkan
                    </p>

                    {items.length === 0 ? (
                        <div className="rounded-lg border border-dashed border-gray-300 px-4 py-6 text-center text-sm text-gray-500">
                            Belum ada sesi dijadwalkan.
                        </div>
                    ) : (
                        <div className="overflow-x-auto rounded-lg border border-gray-200">
                            <table className="min-w-full text-left text-sm">
                                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                                    <tr>
                                        <th className="px-4 py-2">Tanggal</th>
                                        <th className="px-4 py-2">Jam</th>
                                        <th className="px-4 py-2">Fokus</th>
                                        <th className="px-4 py-2">Status</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {items.map((s) => (
                                        <tr key={s.id}>
                                            <td className="whitespace-nowrap px-4 py-2 text-gray-900">
                                                {formatDate(s.date)}
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-2 font-mono text-xs text-gray-600">
                                                {s.start_time}–{s.end_time}
                                            </td>
                                            <td className="px-4 py-2 text-gray-600">
                                                {s.workout_split || "-"}
                                            </td>
                                            <td className="px-4 py-2">
                                                <StatusBadge state={s.status} />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </>
            )}

            {open && (
                <SessionFormModal
                    programId={program.id}
                    onClose={() => setOpen(false)}
                    onSaved={(message) => {
                        setOpen(false);
                        setNotice({ type: "success", text: message });
                        sessions.reload();
                    }}
                />
            )}
        </div>
    );
}
