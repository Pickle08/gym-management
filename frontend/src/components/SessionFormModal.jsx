import { useState } from "react";
import FormField from "./FormField";
import Modal from "./Modal";
import api, { getErrorMessage, getFieldErrors } from "../lib/api";
import { toISODate } from "../lib/date";

export default function SessionFormModal({
    session,
    programId,
    programs = [],
    showTrainer = false,
    onClose,
    onSaved,
}) {
    const isEdit = Boolean(session);

    const [form, setForm] = useState({
        program_id: programId ?? "",
        date: session?.date ?? toISODate(new Date()),
        start_time: session?.start_time ?? "",
        end_time: session?.end_time ?? "",
        workout_split: session?.workout_split ?? "",
        notes: session?.notes ?? "",
        repeat_weeks: 1,
    });
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [fieldErrors, setFieldErrors] = useState({});

    const onChange = (e) =>
        setForm({ ...form, [e.target.name]: e.target.value });

    const onSubmit = async (e) => {
        e.preventDefault();
        if (!isEdit && !form.program_id)
            return setError("Pilih program terlebih dahulu.");

        setSubmitting(true);
        setError("");
        setFieldErrors({});

        const payload = {
            date: form.date,
            start_time: form.start_time,
            end_time: form.end_time,
            workout_split: form.workout_split.trim() || null,
            notes: form.notes.trim() || null,
        };

        try {
            const res = isEdit
                ? await api.put(`/pt-sessions/${session.id}`, payload)
                : await api.post(`/programs/${form.program_id}/sessions`, {
                      ...payload,
                      repeat_weeks: Number(form.repeat_weeks) || 1,
                  });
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
            title={isEdit ? "Edit Jadwal" : "Jadwalkan Sesi PT"}
            onClose={onClose}>
            <form onSubmit={onSubmit} className="space-y-4">
                {error && !hasFieldErrors && (
                    <div className="whitespace-pre-line rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
                        {error.replace(/; /g, "\n")}
                    </div>
                )}

                {isEdit ? (
                    <div className="text-sm text-gray-900">
                        <span className="font-medium">
                            {session.member?.name}
                        </span>
                        <span className="text-gray-400">
                            {" "}
                            ({session.member?.member_code})
                        </span>
                    </div>
                ) : (
                    <FormField
                        label="Program *"
                        name="program_id"
                        as="select"
                        value={form.program_id}
                        onChange={onChange}>
                        <option value="">
                            {programs.length
                                ? "Pilih member / program"
                                : "Belum ada program berjalan"}
                        </option>
                        {programs.map((p) => (
                            <option key={p.id} value={p.id}>
                                {p.member?.name}
                                {showTrainer ? ` · ${p.trainer?.name}` : ""}
                            </option>
                        ))}
                    </FormField>
                )}

                <div className="grid gap-4 sm:grid-cols-3">
                    <FormField
                        label="Tanggal *"
                        name="date"
                        type="date"
                        min={toISODate(new Date())}
                        value={form.date}
                        onChange={onChange}
                        error={fieldErrors.date}
                    />
                    <FormField
                        label="Mulai *"
                        name="start_time"
                        type="time"
                        value={form.start_time}
                        onChange={onChange}
                        error={fieldErrors.start_time}
                    />
                    <FormField
                        label="Selesai *"
                        name="end_time"
                        type="time"
                        value={form.end_time}
                        onChange={onChange}
                        error={fieldErrors.end_time}
                    />
                </div>

                <FormField
                    label="Fokus latihan"
                    name="workout_split"
                    list="workout-splits"
                    placeholder="Push, Pull, Legs..."
                    value={form.workout_split}
                    onChange={onChange}
                    error={fieldErrors.workout_split}
                />
                <datalist id="workout-splits">
                    {[
                        "Push",
                        "Pull",
                        "Legs",
                        "Upper body",
                        "Lower body",
                        "Full body",
                        "Cardio",
                    ].map((s) => (
                        <option key={s} value={s} />
                    ))}
                </datalist>

                <FormField
                    label="Catatan"
                    name="notes"
                    as="textarea"
                    rows={2}
                    value={form.notes}
                    onChange={onChange}
                    error={fieldErrors.notes}
                />

                {!isEdit && (
                    <div>
                        <FormField
                            label="Ulangi tiap minggu selama (minggu)"
                            name="repeat_weeks"
                            type="number"
                            min={1}
                            max={12}
                            value={form.repeat_weeks}
                            onChange={onChange}
                            error={fieldErrors.repeat_weeks}
                        />
                        <p className="mt-1 text-xs text-gray-500">
                            1 = sekali saja. Kalau satu pertemuan saja bentrok
                            atau di luar periode program, tidak ada sesi yang
                            dibuat.
                        </p>
                    </div>
                )}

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
