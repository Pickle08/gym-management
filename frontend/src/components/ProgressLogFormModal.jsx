import { useState } from "react";
import FormField from "./FormField";
import Modal from "./Modal";
import api, { getErrorMessage, getFieldErrors } from "../lib/api";
import { toISODate } from "../lib/date";

export default function ProgressLogFormModal({
    program,
    log,
    onClose,
    onSaved,
}) {
    const isEdit = Boolean(log);

    // tanggal paling akhir yang boleh dicatat: hari ini, atau akhir program kalau sudah lewat
    const today = toISODate(new Date());
    const maxDate = program.end_date < today ? program.end_date : today;

    const [form, setForm] = useState({
        log_date: log?.log_date ?? maxDate,
        weight_kg: log?.weight_kg ?? "",
        body_fat_pct: log?.body_fat_pct ?? "",
        notes: log?.notes ?? "",
    });
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [fieldErrors, setFieldErrors] = useState({});

    const onChange = (e) =>
        setForm({ ...form, [e.target.name]: e.target.value });

    const onSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setError("");
        setFieldErrors({});

        const payload = {
            log_date: form.log_date,
            weight_kg: form.weight_kg,
            body_fat_pct: form.body_fat_pct === "" ? null : form.body_fat_pct,
            notes: form.notes.trim() || null,
        };

        try {
            const res = isEdit
                ? await api.put(`/progress-logs/${log.id}`, payload)
                : await api.post(`/programs/${program.id}/logs`, payload);
            onSaved(res.data.message);
        } catch (err) {
            setError(getErrorMessage(err));
            setFieldErrors(getFieldErrors(err));
            setSubmitting(false);
        }
    };

    const hasFieldErrors = Object.keys(fieldErrors).length > 0;

    return (
        <Modal
            title={isEdit ? "Edit Pencatatan" : "Catat Progres"}
            onClose={onClose}
            maxWidth="max-w-md">
            <form onSubmit={onSubmit} className="space-y-4">
                {error && !hasFieldErrors && (
                    <div className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
                        {error}
                    </div>
                )}

                <FormField
                    label="Tanggal *"
                    name="log_date"
                    type="date"
                    min={program.start_date}
                    max={maxDate}
                    value={form.log_date}
                    onChange={onChange}
                    error={fieldErrors.log_date}
                />

                <div className="grid gap-4 sm:grid-cols-2">
                    <FormField
                        label="Berat badan (kg) *"
                        name="weight_kg"
                        type="number"
                        step="0.1"
                        value={form.weight_kg}
                        onChange={onChange}
                        error={fieldErrors.weight_kg}
                    />
                    <FormField
                        label="Lemak tubuh (%)"
                        name="body_fat_pct"
                        type="number"
                        step="0.1"
                        value={form.body_fat_pct}
                        onChange={onChange}
                        error={fieldErrors.body_fat_pct}
                    />
                </div>

                <FormField
                    label="Catatan / feedback"
                    name="notes"
                    as="textarea"
                    rows={3}
                    value={form.notes}
                    onChange={onChange}
                    error={fieldErrors.notes}
                />

                <div className="flex justify-end gap-2 pt-2">
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-md border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">
                        Batal
                    </button>
                    <button
                        type="submit"
                        disabled={submitting}
                        className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60">
                        {submitting ? "Menyimpan..." : "Simpan"}
                    </button>
                </div>
            </form>
        </Modal>
    );
}
