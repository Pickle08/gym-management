import {
    CalendarCheck,
    CreditCard,
    Hourglass,
    TrendingUp,
    UserPlus,
    Users,
} from "lucide-react";
import { Link, Navigate } from "react-router-dom";
import EmptyState from "../components/EmptyState";
import PageHeader from "../components/PageHeader";
import { Skeleton } from "../components/Skeleton";
import { useAuth } from "../context/AuthContext";
import useApiData from "../hooks/useApiData";
import { formatDate, formatRupiah } from "../lib/format";

const CARDS = [
    {
        key: "today_checkins",
        label: "Check-in hari ini",
        icon: CalendarCheck,
        tone: "bg-indigo-50 text-indigo-600",
    },
    {
        key: "active_members",
        label: "Member aktif",
        icon: Users,
        tone: "bg-green-50 text-green-600",
    },
    {
        key: "new_members_this_month",
        label: "Member baru bulan ini",
        icon: UserPlus,
        tone: "bg-blue-50 text-blue-600",
    },
    {
        key: "pending_payments",
        label: "Menunggu pembayaran",
        icon: CreditCard,
        tone: "bg-amber-50 text-amber-600",
    },
    {
        key: "expiring_soon",
        label: "Hampir expired",
        icon: Hourglass,
        tone: "bg-red-50 text-red-600",
    },
    {
        key: "revenue_this_month",
        label: "Revenue bulan ini",
        icon: TrendingUp,
        tone: "bg-emerald-50 text-emerald-600",
        money: true,
    },
];

const daysLeftLabel = (n) =>
    n === 0 ? "Hari ini" : n === 1 ? "Besok" : `${n} hari lagi`;

export default function Dashboard() {
    const { user } = useAuth();
    const canSee = user.role === "admin" || user.role === "staff";

    const summary = useApiData("/dashboard/summary", {}, canSee);
    const expiring = useApiData("/dashboard/expiring", {}, canSee);

    if (!canSee) return <Navigate to="/coaching" replace />;

    const s = summary.data;
    const cards = CARDS.filter(
        (c) =>
            !(
                c.key === "revenue_this_month" &&
                s &&
                s.revenue_this_month == null
            ),
    );
    const list = expiring.data ?? [];

    return (
        <div className="space-y-6">
            <PageHeader
                title={`Halo, ${user.name.split(" ")[0]}`}
                subtitle="Ringkasan operasional gym."
            />

            {summary.error && (
                <div className="flex items-center justify-between rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
                    <span>{summary.error}</span>
                    <button
                        onClick={summary.reload}
                        className="font-medium underline">
                        Coba lagi
                    </button>
                </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {!s
                    ? Array.from({ length: user.role === "admin" ? 6 : 5 }).map(
                          (_, i) => (
                              <Skeleton
                                  key={i}
                                  className="h-[82px] rounded-xl"
                              />
                          ),
                      )
                    : cards.map(({ key, label, icon: Icon, tone, money }) => (
                          <div
                              key={key}
                              className="flex items-center gap-4 rounded-xl border border-gray-200 bg-white p-4">
                              <span
                                  className={`grid h-11 w-11 shrink-0 place-items-center rounded-lg ${tone}`}>
                                  <Icon size={20} />
                              </span>
                              <div className="min-w-0">
                                  <div className="text-sm text-gray-500">
                                      {key === "expiring_soon"
                                          ? `Hampir expired (${s.expiring_days} hari)`
                                          : label}
                                  </div>
                                  <div className="truncate text-2xl font-semibold text-gray-900">
                                      {money ? formatRupiah(s[key]) : s[key]}
                                  </div>
                              </div>
                          </div>
                      ))}
            </div>

            <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
                <div className="border-b border-gray-200 px-5 py-3">
                    <h2 className="text-base font-semibold text-gray-900">
                        Membership hampir expired
                    </h2>
                    <p className="text-xs text-gray-500">
                        Yang belum memperpanjang, urut dari yang paling dekat.
                    </p>
                </div>

                {!expiring.data && !expiring.error && (
                    <div className="space-y-3 p-5">
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-2/3" />
                    </div>
                )}

                {expiring.error && (
                    <div className="px-5 py-4 text-sm text-red-700">
                        {expiring.error}
                    </div>
                )}

                {expiring.data && list.length === 0 && (
                    <EmptyState
                        icon={Users}
                        title="Tidak ada yang hampir expired">
                        Semua membership aktif masih aman untuk beberapa hari ke
                        depan.
                    </EmptyState>
                )}

                {list.length > 0 && (
                    <ul className="divide-y divide-gray-100">
                        {list.slice(0, 8).map((m) => (
                            <li
                                key={m.membership_id}
                                className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
                                <div>
                                    <Link
                                        to={`/members/${m.member.id}`}
                                        className="font-medium text-gray-900 hover:text-indigo-600 hover:underline">
                                        {m.member.name}
                                    </Link>
                                    <div className="text-xs text-gray-500">
                                        {m.plan} ·{" "}
                                        {m.member.phone || m.member.member_code}
                                    </div>
                                </div>
                                <div className="text-right">
                                    <span
                                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                                            m.days_left <= 2
                                                ? "bg-red-50 text-red-700"
                                                : "bg-amber-50 text-amber-700"
                                        }`}>
                                        {daysLeftLabel(m.days_left)}
                                    </span>
                                    <div className="mt-0.5 text-xs text-gray-400">
                                        s/d {formatDate(m.end_date)}
                                    </div>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </section>
        </div>
    );
}
