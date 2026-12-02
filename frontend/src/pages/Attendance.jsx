import { useState } from "react";
import { Link } from "react-router-dom";
import DateRangeFilter from "../components/DateRangeFilter";
import MemberPicker from "../components/MemberPicker";
import Pagination from "../components/Pagination";
import useApiData from "../hooks/useApiData";
import { toISODate } from "../lib/date";
import { formatDate, formatTime } from "../lib/format";
import { ClipboardCheck } from "lucide-react";
import ListState from "../components/ListState";
import PageHeader from "../components/PageHeader";

const PER_PAGE = 20;

export default function Attendance() {
    const todayStr = toISODate(new Date());

    const [range, setRange] = useState({ from: todayStr, to: todayStr });
    const [member, setMember] = useState(null);
    const [page, setPage] = useState(1);

    const att = useApiData("/attendances", {
        from: range.from,
        to: range.to,
        member_id: member?.id,
        page,
        per_page: PER_PAGE,
    });

    const items = att.data?.items ?? [];
    const meta = att.data?.meta ?? null;
    const isToday = range.from === todayStr && range.to === todayStr;
    const hasFilter = Boolean(member) || !isToday;

    // filter berubah = kembali ke halaman 1
    const changeRange = (r) => {
        setRange(r);
        setPage(1);
    };
    const changeMember = (m) => {
        setMember(m);
        setPage(1);
    };

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-xl font-semibold text-gray-900">
                    Kehadiran
                </h1>
                <PageHeader
                    title="Kehadiran"
                    subtitle="Riwayat check-in member.">
                    {meta && (
                        <span className="rounded-full bg-gray-100 px-3 py-1 text-sm font-medium text-gray-600">
                            {meta.total} check-in
                        </span>
                    )}
                </PageHeader>
            </div>

            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <DateRangeFilter value={range} onChange={changeRange} />
                <MemberPicker value={member} onChange={changeMember} />
            </div>

            {att.error && (
                <div className="flex items-center justify-between rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
                    <span>{att.error}</span>
                    <button
                        onClick={att.reload}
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
                                <th className="px-4 py-3">Tanggal</th>
                                <th className="px-4 py-3">Jam</th>
                                <th className="px-4 py-3">Member</th>
                                <th className="px-4 py-3">Membership s/d</th>
                                <th className="px-4 py-3">Petugas</th>
                            </tr>
                        </thead>
                        <tbody
                            className={`divide-y divide-gray-100 ${att.loading ? "opacity-50" : ""}`}>
                            {items.map((a) => (
                                <tr key={a.id}>
                                    <td className="whitespace-nowrap px-4 py-3 text-gray-900">
                                        {formatDate(a.attendance_date)}
                                    </td>
                                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-gray-600">
                                        {formatTime(a.checked_in_at)}
                                    </td>
                                    <td className="px-4 py-3">
                                        <Link
                                            to={`/members/${a.member?.id}`}
                                            className="font-medium text-gray-900 hover:text-indigo-600 hover:underline">
                                            {a.member?.name}
                                        </Link>
                                        <div className="text-xs text-gray-500">
                                            {a.member?.member_code}
                                        </div>
                                    </td>
                                    <td className="whitespace-nowrap px-4 py-3 text-gray-600">
                                        {formatDate(a.membership_end_date)}
                                    </td>
                                    <td className="whitespace-nowrap px-4 py-3 text-xs text-gray-600">
                                        {a.checked_in_by ?? "-"}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <ListState
                    loading={att.loading && !att.data}
                    empty={!att.loading && !att.error && items.length === 0}
                    icon={ClipboardCheck}
                    title={
                        hasFilter
                            ? "Tidak ada check-in pada filter ini"
                            : "Belum ada check-in hari ini"
                    }
                    cols={5}
                />

                {att.loading && !att.data && (
                    <div className="px-4 py-10 text-center text-sm text-gray-500">
                        Memuat...
                    </div>
                )}

                {!att.loading && !att.error && items.length === 0 && (
                    <div className="px-4 py-10 text-center text-sm text-gray-500">
                        {hasFilter
                            ? "Tidak ada check-in pada filter ini."
                            : "Belum ada check-in hari ini."}
                    </div>
                )}

                <Pagination meta={meta} onPage={setPage} />
            </div>
        </div>
    );
}
