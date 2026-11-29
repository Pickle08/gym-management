import { useState } from "react";
import { useNavigate } from "react-router-dom";
import FormField from "./FormField";
import Modal from "./Modal";
import RequestSummary from "./RequestSummary";
import StatusBadge from "./StatusBadge";
import InfoRow from "./InfoRow";
import { useAuth } from "../context/AuthContext";
import api, { getErrorMessage, getFieldErrors } from "../lib/api";
import { GENDERS } from "../lib/coaching";
import { toISODate } from "../lib/date";
import { formatDate } from "../lib/format";

export default function CoachingRequestModal({ request: r, onClose, onDone }) {
    const { user } = useAuth();
    const navigate = useNavigate();

    const [mode, setMode] = useState("view"); // view | accept | reject
    const [weeks, setWeeks] = useState(12);
    const [startDate, setStartDate] = useState("");
    const [reason, setReason] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [fieldErrors, setFieldErrors] = useState({});

    const isPending = r.status === "pending";
    const canRespond =
        isPending && (user.role === "admin" || user.role === "trainer");
    const canCancel =
        isPending && (user.role === "admin" || user.role === "staff");

    const run = async (call) => {
        setBusy(true);
        setError("");
        setFieldErrors({});

        try {
            const res = await call();
            onDone(res.data.message);
            // setelah diterima, langsung ke program untuk mengisi nutrisi
            if (res.data.data?.program_id)
                navigate(`/coaching/programs/${res.data.data.program_id}`);
        } catch (err) {
            setError(getErrorMessage(err));
            setFieldErrors(getFieldErrors(err));
            setBusy(false);
        }
    };

    const accept = (e) => {
        e.preventDefault();
        run(() =>
            api.patch(`/coaching-requests/${r.id}/respond`, {
                action: "accept",
                duration_weeks: weeks,
                start_date: startDate || undefined,
            }),
        );
    };

    const reject = (e) => {
        e.preventDefault();
        run(() =>
            api.patch(`/coaching-requests/${r.id}/respond`, {
                action: "reject",
                reject_reason: reason,
            }),
        );
    };

    const cancel = () =>
        run(() => api.post(`/coaching-requests/${r.id}/cancel`));

    const hasFieldErrors = Object.keys(fieldErrors).length > 0;
    const m = r.member;
    const sub = [GENDERS[m?.gender], m?.age ? `${m.age} th` : null]
        .filter(Boolean)
        .join(" · ");
    const btn = "rounded-md px-4 py-2 text-sm font-medium disabled:opacity-60";

    return (
        <Modal title="Pengajuan Coaching" onClose={onClose} maxWidth="max-w-xl">
            <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                        <div className="font-mono text-xs text-gray-500">
                            {m?.member_code}
                        </div>
                        <div className="text-lg font-semibold text-gray-900">
                            {m?.name}
                        </div>
                        {sub && (
                            <div className="text-xs text-gray-500">{sub}</div>
                        )}
                    </div>
                    <StatusBadge state={r.status} />
                </div>

                <RequestSummary request={r} />

                <dl className="grid gap-3 sm:grid-cols-2">
                    <InfoRow label="Trainer">{r.trainer?.name}</InfoRow>
                    <InfoRow label="Diajukan">
                        {formatDate(r.created_at)} oleh {r.requested_by ?? "-"}
                    </InfoRow>
                    {r.reject_reason && (
                        <InfoRow label="Alasan penolakan">
                            {r.reject_reason}
                        </InfoRow>
                    )}
                </dl>

                {error && !hasFieldErrors && (
                    <div className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
                        {error}
                    </div>
                )}

                {mode === "view" && (
                    <div className="flex flex-wrap justify-end gap-2 border-t border-gray-100 pt-4">
                        {r.program_id && (
                            <button
                                onClick={() => {
                                    onClose();
                                    navigate(
                                        `/coaching/programs/${r.program_id}`,
                                    );
                                }}
                                className={`${btn} border border-gray-300 text-gray-700 hover:bg-gray-50`}>
                                Buka program
                            </button>
                        )}
                        {canCancel && (
                            <button
                                onClick={cancel}
                                disabled={busy}
                                className={`${btn} border border-gray-300 text-gray-700 hover:bg-gray-50`}>
                                {busy ? "Memproses..." : "Batalkan pengajuan"}
                            </button>
                        )}
                        {canRespond && (
                            <>
                                <button
                                    onClick={() => setMode("reject")}
                                    className={`${btn} border border-red-200 text-red-600 hover:bg-red-50`}>
                                    Tolak
                                </button>
                                <button
                                    onClick={() => setMode("accept")}
                                    className={`${btn} bg-indigo-600 text-white hover:bg-indigo-700`}>
                                    Terima
                                </button>
                            </>
                        )}
                    </div>
                )}

                {mode === "accept" && (
                    <form
                        onSubmit={accept}
                        className="space-y-3 border-t border-gray-100 pt-4">
                        <div className="grid gap-3 sm:grid-cols-2">
                            <FormField
                                label="Durasi program (minggu) *"
                                name="duration_weeks"
                                type="number"
                                min={1}
                                max={52}
                                value={weeks}
                                onChange={(e) => setWeeks(e.target.value)}
                                error={fieldErrors.duration_weeks}
                            />
                            <FormField
                                label="Mulai (default hari ini)"
                                name="start_date"
                                type="date"
                                min={toISODate(new Date())}
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                                error={fieldErrors.start_date}
                            />
                        </div>
                        <div className="flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setMode("view")}
                                className={`${btn} border border-gray-300 text-gray-700 hover:bg-gray-50`}>
                                Kembali
                            </button>
                            <button
                                type="submit"
                                disabled={busy}
                                className={`${btn} bg-indigo-600 text-white hover:bg-indigo-700`}>
                                {busy
                                    ? "Memproses..."
                                    : "Terima dan mulai program"}
                            </button>
                        </div>
                    </form>
                )}

                {mode === "reject" && (
                    <form
                        onSubmit={reject}
                        className="space-y-3 border-t border-gray-100 pt-4">
                        <FormField
                            label="Alasan penolakan *"
                            name="reject_reason"
                            as="textarea"
                            rows={3}
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            error={fieldErrors.reject_reason}
                        />
                        <div className="flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setMode("view")}
                                className={`${btn} border border-gray-300 text-gray-700 hover:bg-gray-50`}>
                                Kembali
                            </button>
                            <button
                                type="submit"
                                disabled={busy}
                                className={`${btn} bg-red-600 text-white hover:bg-red-700`}>
                                {busy ? "Memproses..." : "Tolak pengajuan"}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </Modal>
    );
}
