import InfoRow from "./InfoRow";
import { activityLabel, dayLabel, goalLabel } from "../lib/coaching";
import { formatNumber } from "../lib/format";

export default function RequestSummary({ request: r }) {
    return (
        <div className="space-y-3">
            <dl className="grid gap-3 sm:grid-cols-2">
                <InfoRow label="Tujuan">{goalLabel(r.goal_type)}</InfoRow>
                <InfoRow label="Aktivitas">
                    {activityLabel(r.activity_level)}
                </InfoRow>
                <InfoRow label="Tinggi">{r.height_cm} cm</InfoRow>
                <InfoRow label="Berat awal → target">
                    {r.initial_weight_kg} kg →{" "}
                    {r.target_weight_kg ? `${r.target_weight_kg} kg` : "-"}
                </InfoRow>
                <InfoRow label="Hari latihan">
                    {r.preferred_days?.length
                        ? r.preferred_days.map(dayLabel).join(", ")
                        : "-"}
                </InfoRow>
            </dl>

            {r.medical_notes && (
                <div className="rounded-lg bg-amber-50 px-3 py-2">
                    <div className="text-xs font-medium text-amber-700">
                        Catatan cedera / medis
                    </div>
                    <div className="whitespace-pre-line text-sm text-gray-900">
                        {r.medical_notes}
                    </div>
                </div>
            )}

            {r.estimate ? (
                <div className="rounded-lg bg-indigo-50 px-3 py-2 text-sm text-indigo-900">
                    Estimasi kebutuhan kalori: BMR{" "}
                    <b>{formatNumber(r.estimate.bmr)}</b> kkal, TDEE{" "}
                    <b>{formatNumber(r.estimate.tdee)}</b> kkal.
                    <div className="text-xs text-indigo-600">
                        Hanya referensi (rumus Mifflin-St Jeor), bukan saran
                        medis.
                    </div>
                </div>
            ) : (
                <div className="rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-500">
                    Estimasi TDEE belum tersedia karena jenis kelamin atau
                    tanggal lahir member belum diisi di profilnya.
                </div>
            )}
        </div>
    );
}
