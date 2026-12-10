import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import ConfirmModal from "../components/ConfirmModal";
import FormField from "../components/FormField";
import InfoRow from "../components/InfoRow";
import Notice from "../components/Notice";
import RequestSummary from "../components/RequestSummary";
import StatusBadge from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";
import useApiData from "../hooks/useApiData";
import api, { getErrorMessage, getFieldErrors } from "../lib/api";
import { formatDate, formatNumber } from "../lib/format";
import ProgressSection from "../components/ProgressSection";
import SessionsSection from "../components/SessionsSection";
import { Skeleton } from "../components/Skeleton";

const EMPTY = {
    daily_calories: "",
    protein_g: "",
    carbs_g: "",
    fats_g: "",
    diet_guidelines: "",
};

export default function ProgramDetail() {
    const { id } = useParams();
    const { user } = useAuth();
    const program = useApiData(`/programs/${id}`, {});
    const p = program.data;

    const [notice, setNotice] = useState(null);
    const [editing, setEditing] = useState(false);
    const [form, setForm] = useState(EMPTY);
    const [saving, setSaving] = useState(false);
    const [formError, setFormError] = useState("");
    const [fieldErrors, setFieldErrors] = useState({});
    const [closing, setClosing] = useState(null); // 'completed' | 'cancelled'
    const [busy, setBusy] = useState(false);

    // sinkronkan form dengan data terbaru dari server
    useEffect(() => {
        if (!p) return;
        const n = p.nutrition;

        setForm({
            daily_calories: n.daily_calories ?? "",
            protein_g: n.protein_g ?? "",
            carbs_g: n.carbs_g ?? "",
            fats_g: n.fats_g ?? "",
            diet_guidelines: n.diet_guidelines ?? "",
        });
    }, [p]);

    if (!p) {
        if (program.error) {
            return (
                <div className="space-y-3">
                    <div className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
                        {program.error}
                    </div>
                    <Link
                        to="/coaching"
                        className="text-sm text-indigo-600 hover:underline">
                        ← Kembali ke Coaching
                    </Link>
                </div>
            );
        }
        return (
            <div className="space-y-4">
                <Skeleton className="h-28 w-full rounded-xl" />
                <Skeleton className="h-48 w-full rounded-xl" />
            </div>
        );
    }

    const n = p.nutrition;
    const hasNutrition = n.daily_calories !== null;
    const isRole = user.role === "admin" || user.role === "trainer";
    const canManage = isRole && p.status === "active";
    const showForm = canManage && (editing || !hasNutrition);
    const canLinkMember =
        user.role !== "trainer" ||
        p.state === "active" ||
        p.state === "upcoming";

    // pratinjau di sisi client; validasi sebenarnya tetap di backend
    const macro =
        (Number(form.protein_g) || 0) * 4 +
        (Number(form.carbs_g) || 0) * 4 +
        (Number(form.fats_g) || 0) * 9;
    const target = Number(form.daily_calories) || 0;
    const diffPct = target ? (Math.abs(macro - target) / target) * 100 : null;

    const onChange = (e) =>
        setForm({ ...form, [e.target.name]: e.target.value });

    const saveNutrition = async (e) => {
        e.preventDefault();
        setSaving(true);
        setFormError("");
        setFieldErrors({});

        try {
            const res = await api.put(`/programs/${id}/nutrition`, {
                daily_calories: form.daily_calories,
                protein_g: form.protein_g,
                carbs_g: form.carbs_g,
                fats_g: form.fats_g,
                diet_guidelines: form.diet_guidelines.trim(),
            });
            setNotice({ type: "success", text: res.data.message });
            setEditing(false);
            program.reload();
        } catch (err) {
            setFormError(getErrorMessage(err));
            setFieldErrors(getFieldErrors(err));
        } finally {
            setSaving(false);
        }
    };

    const closeProgram = async () => {
        setBusy(true);
        try {
            const res = await api.patch(`/programs/${id}/status`, {
                status: closing,
            });
            setNotice({ type: "success", text: res.data.message });
            program.reload();
        } catch (err) {
            setNotice({ type: "error", text: getErrorMessage(err) });
        } finally {
            setBusy(false);
            setClosing(null);
        }
    };

    const hasFieldErrors = Object.keys(fieldErrors).length > 0;

    return (
        <div className="space-y-4">
            <Link
                to="/coaching"
                className="text-sm text-gray-500 hover:text-gray-700">
                ← Coaching
            </Link>

            <Notice notice={notice} onClose={() => setNotice(null)} />

            <div className="rounded-xl border border-gray-200 bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <div className="font-mono text-xs text-gray-500">
                            {p.member?.member_code}
                        </div>
                        <h1 className="text-xl font-semibold text-gray-900">
                            {canLinkMember ? (
                                <Link
                                    to={`/members/${p.member?.id}`}
                                    className="hover:text-indigo-600 hover:underline">
                                    {p.member?.name}
                                </Link>
                            ) : (
                                p.member?.name
                            )}
                        </h1>
                    </div>
                    <StatusBadge state={p.state} />
                </div>

                <dl className="mt-4 grid gap-3 sm:grid-cols-3">
                    <InfoRow label="Trainer">{p.trainer?.name}</InfoRow>
                    <InfoRow label="Mulai">{formatDate(p.start_date)}</InfoRow>
                    <InfoRow label="Selesai">{formatDate(p.end_date)}</InfoRow>
                </dl>

                {canManage && (
                    <div className="mt-4 flex flex-wrap gap-2 border-t border-gray-100 pt-4">
                        <button
                            onClick={() => setClosing("completed")}
                            className="rounded-md border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50">
                            Tandai selesai
                        </button>
                        <button
                            onClick={() => setClosing("cancelled")}
                            className="rounded-md border border-red-200 px-3 py-1.5 text-sm text-red-600 hover:bg-red-50">
                            Batalkan program
                        </button>
                    </div>
                )}
            </div>

            {p.request && (
                <div className="rounded-xl border border-gray-200 bg-white p-5">
                    <h2 className="mb-3 text-base font-semibold text-gray-900">
                        Assessment awal
                    </h2>
                    <RequestSummary request={p.request} />
                </div>
            )}

            <div className="rounded-xl border border-gray-200 bg-white p-5">
                <div className="mb-3 flex items-center justify-between">
                    <h2 className="text-base font-semibold text-gray-900">
                        Rencana nutrisi
                    </h2>
                    {canManage && hasNutrition && !editing && (
                        <button
                            onClick={() => setEditing(true)}
                            className="text-sm font-medium text-indigo-600 hover:underline">
                            Edit
                        </button>
                    )}
                </div>

                {showForm ? (
                    <form onSubmit={saveNutrition} className="space-y-4">
                        {formError && !hasFieldErrors && (
                            <div className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
                                {formError}
                            </div>
                        )}

                        {p.request?.estimate && (
                            <p className="text-xs text-gray-500">
                                Referensi: estimasi TDEE{" "}
                                {formatNumber(p.request.estimate.tdee)} kkal.
                                Target kalori ditentukan trainer sesuai tujuan
                                (defisit untuk cutting, surplus untuk bulking).
                            </p>
                        )}

                        <div className="grid gap-4 sm:grid-cols-4">
                            <FormField
                                label="Kalori harian (kkal) *"
                                name="daily_calories"
                                type="number"
                                value={form.daily_calories}
                                onChange={onChange}
                                error={fieldErrors.daily_calories}
                            />
                            <FormField
                                label="Protein (g) *"
                                name="protein_g"
                                type="number"
                                value={form.protein_g}
                                onChange={onChange}
                                error={fieldErrors.protein_g}
                            />
                            <FormField
                                label="Karbohidrat (g) *"
                                name="carbs_g"
                                type="number"
                                value={form.carbs_g}
                                onChange={onChange}
                                error={fieldErrors.carbs_g}
                            />
                            <FormField
                                label="Lemak (g) *"
                                name="fats_g"
                                type="number"
                                value={form.fats_g}
                                onChange={onChange}
                                error={fieldErrors.fats_g}
                            />
                        </div>

                        <div
                            className={`text-sm ${diffPct !== null && diffPct > 10 ? "text-amber-700" : "text-gray-500"}`}>
                            Kalori dari makro: <b>{formatNumber(macro)}</b> kkal
                            {diffPct !== null &&
                                ` (selisih ${diffPct.toFixed(0)}% dari target, maksimal 10%)`}
                        </div>

                        <FormField
                            label="Panduan makan"
                            name="diet_guidelines"
                            as="textarea"
                            rows={4}
                            value={form.diet_guidelines}
                            onChange={onChange}
                            error={fieldErrors.diet_guidelines}
                        />

                        <div className="flex justify-end gap-2">
                            {hasNutrition && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setEditing(false);
                                        setFieldErrors({});
                                        setFormError("");
                                    }}
                                    className="rounded-md border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">
                                    Batal
                                </button>
                            )}
                            <button
                                type="submit"
                                disabled={saving}
                                className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60">
                                {saving ? "Menyimpan..." : "Simpan nutrisi"}
                            </button>
                        </div>
                    </form>
                ) : hasNutrition ? (
                    <div className="space-y-3">
                        <dl className="grid gap-3 sm:grid-cols-4">
                            <InfoRow label="Kalori">
                                {formatNumber(n.daily_calories)} kkal
                            </InfoRow>
                            <InfoRow label="Protein">{n.protein_g} g</InfoRow>
                            <InfoRow label="Karbohidrat">{n.carbs_g} g</InfoRow>
                            <InfoRow label="Lemak">{n.fats_g} g</InfoRow>
                        </dl>
                        {n.diet_guidelines && (
                            <div>
                                <div className="text-xs text-gray-500">
                                    Panduan makan
                                </div>
                                <div className="whitespace-pre-line text-sm text-gray-900">
                                    {n.diet_guidelines}
                                </div>
                            </div>
                        )}
                    </div>
                ) : (
                    <p className="text-sm text-gray-500">
                        Belum ada rencana nutrisi.{" "}
                        {isRole
                            ? ""
                            : "Trainer yang menangani akan mengisinya."}
                    </p>
                )}
            </div>

            {isRole && <ProgressSection program={p} canWrite={canManage} />}
            <SessionsSection program={p} canWrite={canManage} />

            {closing && (
                <ConfirmModal
                    title={
                        closing === "completed"
                            ? "Tandai program selesai?"
                            : "Batalkan program?"
                    }
                    confirmLabel={
                        closing === "completed"
                            ? "Tandai selesai"
                            : "Batalkan program"
                    }
                    danger={closing === "cancelled"}
                    busy={busy}
                    onConfirm={closeProgram}
                    onClose={() => setClosing(null)}>
                    Program tidak bisa diubah lagi setelah ini, dan member bisa
                    mengajukan coaching baru.
                </ConfirmModal>
            )}
        </div>
    );
}
