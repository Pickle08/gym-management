import {
    CalendarDays,
    ClipboardCheck,
    Dumbbell,
    KeyRound,
    LayoutDashboard,
    LogOut,
    Menu,
    ScanLine,
    ShieldCheck,
    Tags,
    Target,
    TrendingUp,
    Users,
} from "lucide-react";
import { Suspense, useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import ChangePasswordModal from "./ChangePasswordModal";
import { useAuth } from "../context/AuthContext";

const ALL = ["admin", "staff", "trainer"];

// Halaman baru: tambah item di sini. roles = siapa yang melihat menu itu.
const NAV = [
    {
        title: "Utama",
        items: [
            {
                to: "/",
                label: "Dashboard",
                icon: LayoutDashboard,
                roles: ["admin", "staff"],
                end: true,
            },
            { to: "/members", label: "Members", icon: Users, roles: ALL },
            {
                to: "/check-in",
                label: "Check-in",
                icon: ScanLine,
                roles: ["admin", "staff"],
            },
            {
                to: "/attendance",
                label: "Kehadiran",
                icon: ClipboardCheck,
                roles: ALL,
            },
        ],
    },
    {
        title: "Personal training",
        items: [
            { to: "/coaching", label: "Coaching", icon: Target, roles: ALL },
            {
                to: "/schedule",
                label: "Jadwal",
                icon: CalendarDays,
                roles: ALL,
            },
        ],
    },
    {
        title: "Admin",
        items: [
            {
                to: "/reports",
                label: "Laporan",
                icon: TrendingUp,
                roles: ["admin", "staff"],
            },
            { to: "/plans", label: "Plans", icon: Tags, roles: ["admin"] },
            {
                to: "/users",
                label: "Users",
                icon: ShieldCheck,
                roles: ["admin"],
            },
        ],
    },
];

const ITEMS = NAV.flatMap((s) => s.items);

function Brand() {
    return (
        <div className="flex items-center gap-2.5 px-5 py-4">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-indigo-600 text-white">
                <Dumbbell size={18} />
            </span>
            <span className="font-semibold tracking-tight text-gray-900">
                Gym Management
            </span>
        </div>
    );
}

function SidebarNav({ role, onNavigate }) {
    const sections = NAV.map((s) => ({
        ...s,
        items: s.items.filter((i) => i.roles.includes(role)),
    })).filter((s) => s.items.length);

    return (
        <nav className="space-y-5 px-3 pb-6">
            {sections.map((s) => (
                <div key={s.title}>
                    <div className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                        {s.title}
                    </div>
                    <div className="space-y-0.5">
                        {s.items.map(({ to, label, icon: Icon, end }) => (
                            <NavLink
                                key={to}
                                to={to}
                                end={end}
                                onClick={onNavigate}
                                className={({ isActive }) =>
                                    `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                                        isActive
                                            ? "bg-indigo-50 text-indigo-700"
                                            : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                                    }`
                                }>
                                <Icon size={18} />
                                {label}
                            </NavLink>
                        ))}
                    </div>
                </div>
            ))}
        </nav>
    );
}

export default function AppLayout() {
    const { user, logout } = useAuth();
    const { pathname } = useLocation();
    const [drawer, setDrawer] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const current = ITEMS.find((i) =>
        i.end ? pathname === i.to : pathname.startsWith(i.to),
    );
    const initials = user.name
        .split(" ")
        .map((w) => w[0])
        .slice(0, 2)
        .join("")
        .toUpperCase();

    useEffect(() => {
        document.title = current
            ? `${current.label} · Gym Management`
            : "Gym Management";
    }, [current]);

    const iconBtn =
        "flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm text-gray-600 hover:bg-gray-100";

    return (
        <div className="min-h-screen md:flex">
            <aside className="hidden w-60 shrink-0 border-r border-gray-200 bg-white md:sticky md:top-0 md:block md:h-screen md:overflow-y-auto">
                <Brand />
                <SidebarNav role={user.role} />
            </aside>

            {drawer && (
                <div className="fixed inset-0 z-40 md:hidden">
                    <div
                        className="absolute inset-0 bg-black/40"
                        onClick={() => setDrawer(false)}
                    />
                    <aside className="absolute inset-y-0 left-0 w-64 overflow-y-auto bg-white shadow-xl">
                        <Brand />
                        <SidebarNav
                            role={user.role}
                            onNavigate={() => setDrawer(false)}
                        />
                    </aside>
                </div>
            )}

            <div className="flex min-w-0 flex-1 flex-col">
                <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-gray-200 bg-white/90 px-4 py-2.5 backdrop-blur">
                    <button
                        onClick={() => setDrawer(true)}
                        aria-label="Buka menu"
                        className="rounded-md p-2 text-gray-600 hover:bg-gray-100 md:hidden">
                        <Menu size={20} />
                    </button>

                    <div className="ml-auto flex items-center gap-2">
                        <div className="mr-2 flex items-center gap-2.5">
                            <span className="grid h-8 w-8 place-items-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-700">
                                {initials}
                            </span>
                            <div className="hidden leading-tight sm:block">
                                <div className="text-sm font-medium text-gray-900">
                                    {user.name}
                                </div>
                                <div className="text-xs uppercase text-gray-500">
                                    {user.role}
                                </div>
                            </div>
                        </div>

                        <button
                            onClick={() => setShowPassword(true)}
                            className={iconBtn}
                            title="Ganti password">
                            <KeyRound size={16} />
                            <span className="hidden lg:inline">
                                Ganti password
                            </span>
                        </button>
                        <button
                            onClick={logout}
                            className={iconBtn}
                            title="Logout">
                            <LogOut size={16} />
                            <span className="hidden lg:inline">Logout</span>
                        </button>
                    </div>
                </header>

                <main className="flex-1 p-4 md:p-6">
                    <div className="mx-auto w-full max-w-7xl">
                        <Suspense
                            fallback={
                                <div className="py-10 text-center text-sm text-gray-500">
                                    Memuat halaman...
                                </div>
                            }>
                            <Outlet />
                        </Suspense>
                    </div>
                </main>
            </div>

            {showPassword && (
                <ChangePasswordModal onClose={() => setShowPassword(false)} />
            )}
        </div>
    );
}
