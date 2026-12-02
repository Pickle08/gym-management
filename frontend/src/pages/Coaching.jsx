import { useState } from "react";
import { Link } from "react-router-dom";
import CoachingRequestFormModal from "../components/CoachingRequestFormModal";
import CoachingRequestModal from "../components/CoachingRequestModal";
import Notice from "../components/Notice";
import Pagination from "../components/Pagination";
import StatusBadge from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";
import useApiData from "../hooks/useApiData";
import { goalLabel } from "../lib/coaching";
import { formatDate, formatNumber } from "../lib/format";
import { Dumbbell, Target } from "lucide-react";
import ListState from "../components/ListState";
import PageHeader from "../components/PageHeader";

const PER_PAGE = 10;

const selectCls =
    "rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500";

function RequestsTab() {
    const { user } = useAuth();
    const isTrainer = user.role === "trainer";
    const canCreate = user.role === "admin" || user.role === "staff";

    // trainer dan admin langsung melihat yang perlu direspons; staff melihat semua
    const [status, setStatus] = useState(
        user.role === "staff" ? "" : "pending",
    );
    const [page, setPage] = useState(1);
    const list = useApiData("/coaching-requests", {
        status: status || undefined,
        page,
        per_page: PER_PAGE,
    });

    const [notice, setNotice] = useState(null);
    const [selected, setSelected] = useState(null);
    const [creating, setCreating] = useState(false);

    const items = list.data?.items ?? [];

    const done = (message) => {
        setSelected(null);
        setCreating(false);
        setNotice({ type: "success", text: message });
        list.reload();
    };

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <select
                    value={status}
                    onChange={(e) => {
                        setStatus(e.target.value);
                        setPage(1);
                    }}
                    className={selectCls}>
                    <option value="">Semua status</option>
                    <option value="pending">Menunggu respons</option>
                    <option value="accepted">Diterima</option>
                    <option value="rejected">Ditolak</option>
                    <option value="cancelled">Dibatalkan</option>
                </select>

                {canCreate && (
                    <button
                        onClick={() => setCreating(true)}
                        className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">
                        + Ajukan Coaching
                    </button>
                )}
            </div>

            <Notice notice={notice} onClose={() => setNotice(null)} />

            {list.error && (
                <div className="flex items-center justify-between rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
                    <span>{list.error}</span>
                    <button
                        onClick={list.reload}
                        className="font-medium underline">
                        Coba lagi
                    </button>
                </div>
            )}

            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
                <div className="overflow-x-auto">
                    <table className="min-w-full text-left text-sm">
                        <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                            <tr>
                                <th className="px-4 py-3">Diajukan</th>
                                <th className="px-4 py-3">Member</th>
                                <th className="px-4 py-3">Tujuan</th>
                                {!isTrainer && (
                                    <th className="px-4 py-3">Trainer</th>
                                )}
                                <th className="px-4 py-3">Status</th>
                            </tr>
                        </thead>
                        <tbody
                            className={`divide-y divide-gray-100 ${list.loading ? "opacity-50" : ""}`}>
                            {items.map((r) => (
                                <tr key={r.id} className="hover:bg-gray-50">
                                    <td className="whitespace-nowrap px-4 py-3 text-gray-600">
                                        {formatDate(r.created_at)}
                                    </td>
                                    <td className="px-4 py-3">
                                        <button
                                            onClick={() => setSelected(r)}
                                            className="text-left font-medium text-gray-900 hover:text-indigo-600 hover:underline">
                                            {r.member?.name}
                                        </button>
                                        <div className="text-xs text-gray-500">
                                            {r.member?.member_code}
                                        </div>
                                    </td>
                                    <td className="whitespace-nowrap px-4 py-3 text-gray-700">
                                        {goalLabel(r.goal_type)}
                                    </td>
                                    {!isTrainer && (
                                        <td className="whitespace-nowrap px-4 py-3 text-gray-700">
                                            {r.trainer?.name}
                                        </td>
                                    )}
                                    <td className="px-4 py-3">
                                        <StatusBadge state={r.status} />
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {list.loading && !list.data && (
                    <div className="px-4 py-10 text-center text-sm text-gray-500">
                        Memuat...
                    </div>
                )}
                {!list.loading && !list.error && items.length === 0 && (
                    <div className="px-4 py-10 text-center text-sm text-gray-500">
                        {status === "pending"
                            ? "Tidak ada pengajuan yang menunggu."
                            : "Belum ada pengajuan."}
                    </div>
                )}

                <Pagination meta={list.data?.meta ?? null} onPage={setPage} />
            </div>

            {selected && (
                <CoachingRequestModal
                    request={selected}
                    onClose={() => setSelected(null)}
                    onDone={done}
                />
            )}
            {creating && (
                <CoachingRequestFormModal
                    onClose={() => setCreating(false)}
                    onSaved={done}
                />
            )}
        </div>
    );
}

function ProgramsTab() {
    const { user } = useAuth();
    const isTrainer = user.role === "trainer";

    const [currentOnly, setCurrentOnly] = useState(true);
    const [page, setPage] = useState(1);
    // current dikirim 1/undefined: validasi boolean Laravel menolak string "true"
    const list = useApiData("/programs", {
        current: currentOnly ? 1 : undefined,
        page,
        per_page: PER_PAGE,
    });

    const items = list.data?.items ?? [];

    return (
        <div className="space-y-4">
            <label className="flex items-center gap-2 text-sm text-gray-700">
                <input
                    type="checkbox"
                    checked={currentOnly}
                    onChange={(e) => {
                        setCurrentOnly(e.target.checked);
                        setPage(1);
                    }}
                />
                Hanya program yang berjalan
            </label>

            {list.error && (
                <div className="flex items-center justify-between rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
                    <span>{list.error}</span>
                    <button
                        onClick={list.reload}
                        className="font-medium underline">
                        Coba lagi
                    </button>
                </div>
            )}

            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
                <div className="overflow-x-auto">
                    <table className="min-w-full text-left text-sm">
                        <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                            <tr>
                                <th className="px-4 py-3">Member</th>
                                <th className="px-4 py-3">Tujuan</th>
                                {!isTrainer && (
                                    <th className="px-4 py-3">Trainer</th>
                                )}
                                <th className="px-4 py-3">Periode</th>
                                <th className="px-4 py-3">Target kalori</th>
                                <th className="px-4 py-3">Status</th>
                            </tr>
                        </thead>
                        <tbody
                            className={`divide-y divide-gray-100 ${list.loading ? "opacity-50" : ""}`}>
                            {items.map((p) => (
                                <tr key={p.id} className="hover:bg-gray-50">
                                    <td className="px-4 py-3">
                                        <Link
                                            to={`/coaching/programs/${p.id}`}
                                            className="font-medium text-gray-900 hover:text-indigo-600 hover:underline">
                                            {p.member?.name}
                                        </Link>
                                        <div className="text-xs text-gray-500">
                                            {p.member?.member_code}
                                        </div>
                                    </td>
                                    <td className="whitespace-nowrap px-4 py-3 text-gray-700">
                                        {p.request
                                            ? goalLabel(p.request.goal_type)
                                            : "-"}
                                    </td>
                                    {!isTrainer && (
                                        <td className="whitespace-nowrap px-4 py-3 text-gray-700">
                                            {p.trainer?.name}
                                        </td>
                                    )}
                                    <td className="whitespace-nowrap px-4 py-3 text-gray-600">
                                        {formatDate(p.start_date)} –{" "}
                                        {formatDate(p.end_date)}
                                    </td>
                                    <td className="whitespace-nowrap px-4 py-3 text-gray-700">
                                        {p.nutrition.daily_calories ? (
                                            `${formatNumber(p.nutrition.daily_calories)} kkal`
                                        ) : (
                                            <span className="text-xs italic text-amber-600">
                                                Belum diatur
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-4 py-3">
                                        <StatusBadge state={p.state} />
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <ListState
                    loading={list.loading && !list.data}
                    empty={!list.loading && !list.error && items.length === 0}
                    icon={Target}
                    title={
                        status === "pending"
                            ? "Tidak ada pengajuan yang menunggu"
                            : "Belum ada pengajuan"
                    }
                    cols={4}
                />

                <ListState
                    loading={list.loading && !list.data}
                    empty={!list.loading && !list.error && items.length === 0}
                    icon={Dumbbell}
                    title={
                        currentOnly
                            ? "Belum ada program berjalan"
                            : "Belum ada program"
                    }
                    cols={5}
                />

                {list.loading && !list.data && (
                    <div className="px-4 py-10 text-center text-sm text-gray-500">
                        Memuat...
                    </div>
                )}
                {!list.loading && !list.error && items.length === 0 && (
                    <div className="px-4 py-10 text-center text-sm text-gray-500">
                        {currentOnly
                            ? "Belum ada program yang berjalan."
                            : "Belum ada program."}
                    </div>
                )}

                <Pagination meta={list.data?.meta ?? null} onPage={setPage} />
            </div>
        </div>
    );
}

export default function Coaching() {
    const [tab, setTab] = useState("requests");

    return (
        <div className="space-y-4">
            <PageHeader
                title="Coaching"
                subtitle="Pengajuan, program, dan rencana nutrisi member."
            />

            <div className="flex w-fit gap-1 rounded-lg bg-gray-100 p-1">
                {[
                    ["requests", "Pengajuan"],
                    ["programs", "Program"],
                ].map(([key, label]) => (
                    <button
                        key={key}
                        onClick={() => setTab(key)}
                        className={`rounded-md px-4 py-1.5 text-sm font-medium ${
                            tab === key
                                ? "bg-white text-indigo-700 shadow-sm"
                                : "text-gray-600 hover:text-gray-900"
                        }`}>
                        {label}
                    </button>
                ))}
            </div>

            {tab === "requests" ? <RequestsTab /> : <ProgramsTab />}
        </div>
    );
}
