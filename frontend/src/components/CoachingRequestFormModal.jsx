import { useEffect, useState } from "react";
import FormField from "./FormField";
import MemberPicker from "./MemberPicker";
import Modal from "./Modal";
import api, { getErrorMessage, getFieldErrors } from "../lib/api";
import { ACTIVITY_LEVELS, DAYS, GOALS } from "../lib/coaching";

// member diisi kalau dibuka dari halaman detail member; kosong = pilih lewat picker
export default function CoachingRequestFormModal({
    member: fixedMember,
    onClose,
    onSaved,
}) {
    const [member, setMember] = useState(fixedMember ?? null);
    const [trainers, setTrainers] = useState(null);
    const [form, setForm] = useState({
        trainer_id: "",
        goal_type: "cutting",
        height_cm: "",
        initial_weight_kg: "",
        target_weight_kg: "",
        activity_level: "moderate",
        medical_notes: "",
        preferred_days: [],
    });
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [fieldErrors, setFieldErrors] = useState({});

    useEffect(() => {
        api.get("/trainers")
            .then((res) => setTrainers(res.data.data))
            .catch((err) => setError(getErrorMessage(err)));
    }, []);

    const onChange = (e) =>
        setForm({ ...form, [e.target.name]: e.target.value });

    const toggleDay = (day) =>
        setForm({
            ...form,
            preferred_days: form.preferred_days.includes(day)
                ? form.preferred_days.filter((d) => d !== day)
                : [...form.preferred_days, day],
        });

    const onSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setError("");
        setFieldErrors({});

        try {
            const res = await api.post("/coaching-requests", {
                member_id: member?.id,
                trainer_id: form.trainer_id || undefined,
                goal_type: form.goal_type,
                height_cm: form.height_cm,
                initial_weight_kg: form.initial_weight_kg,
                target_weight_kg: form.target_weight_kg || undefined,
                activity_level: form.activity_level,
                medical_notes: form.medical_notes.trim() || undefined,
                preferred_days: form.preferred_days,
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
        <Modal title="Ajukan Coaching" onClose={onClose} maxWidth="max-w-xl">
            <form onSubmit={onSubmit} className="space-y-4">
                {error && !hasFieldErrors && (
                    <div className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
                        {error}
                    </div>
                )}

                <div>
                    <div className="mb-1 text-sm font-medium text-gray-700">
                        Member *
                    </div>
                    {fixedMember ? (
                        <div className="text-sm text-gray-900">
                            {fixedMember.name}{" "}
                            <span className="text-gray-400">
                                ({fixedMember.member_code})
                            </span>
                        </div>
                    ) : (
                        <MemberPicker value={member} onChange={setMember} />
                    )}
                    {fieldErrors.member_id && (
                        <p className="mt-1 text-xs text-red-600">
                            {fieldErrors.member_id[0]}
                        </p>
                    )}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                    <FormField
                        label="Trainer *"
                        name="trainer_id"
                        as="select"
                        value={form.trainer_id}
                        onChange={onChange}
                        error={fieldErrors.trainer_id}>
                        <option value="">
                            {trainers ? "Pilih trainer" : "Memuat..."}
                        </option>
                        {trainers?.map((t) => (
                            <option key={t.id} value={t.id}>
                                {t.name}
                            </option>
                        ))}
                    </FormField>

                    <FormField
                        label="Tujuan *"
                        name="goal_type"
                        as="select"
                        value={form.goal_type}
                        onChange={onChange}
                        error={fieldErrors.goal_type}>
                        {GOALS.map((g) => (
                            <option key={g.value} value={g.value}>
                                {g.label}
                            </option>
                        ))}
                    </FormField>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                    <FormField
                        label="Tinggi (cm) *"
                        name="height_cm"
                        type="number"
                        value={form.height_cm}
                        onChange={onChange}
                        error={fieldErrors.height_cm}
                    />
                    <FormField
                        label="Berat awal (kg) *"
                        name="initial_weight_kg"
                        type="number"
                        step="0.1"
                        value={form.initial_weight_kg}
                        onChange={onChange}
                        error={fieldErrors.initial_weight_kg}
                    />
                    <FormField
                        label="Target berat (kg)"
                        name="target_weight_kg"
                        type="number"
                        step="0.1"
                        value={form.target_weight_kg}
                        onChange={onChange}
                        error={fieldErrors.target_weight_kg}
                    />
                </div>

                <FormField
                    label="Tingkat aktivitas *"
                    name="activity_level"
                    as="select"
                    value={form.activity_level}
                    onChange={onChange}
                    error={fieldErrors.activity_level}>
                    {ACTIVITY_LEVELS.map((a) => (
                        <option key={a.value} value={a.value}>
                            {a.label}
                        </option>
                    ))}
                </FormField>

                <div>
                    <div className="mb-1 text-sm font-medium text-gray-700">
                        Hari latihan yang diinginkan
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {DAYS.map((d) => {
                            const on = form.preferred_days.includes(d.value);

                            return (
                                <button
                                    type="button"
                                    key={d.value}
                                    onClick={() => toggleDay(d.value)}
                                    aria-pressed={on}
                                    className={`rounded-md border px-3 py-1.5 text-sm ${
                                        on
                                            ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                                            : "border-gray-300 text-gray-600 hover:bg-gray-50"
                                    }`}>
                                    {d.label}
                                </button>
                            );
                        })}
                    </div>
                    {fieldErrors.preferred_days && (
                        <p className="mt-1 text-xs text-red-600">
                            {fieldErrors.preferred_days[0]}
                        </p>
                    )}
                </div>

                <FormField
                    label="Riwayat cedera / catatan medis"
                    name="medical_notes"
                    as="textarea"
                    rows={3}
                    value={form.medical_notes}
                    onChange={onChange}
                    error={fieldErrors.medical_notes}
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
                        {submitting ? "Menyimpan..." : "Ajukan"}
                    </button>
                </div>
            </form>
        </Modal>
    );
}
