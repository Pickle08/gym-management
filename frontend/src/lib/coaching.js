export const GOALS = [
    { value: "cutting", label: "Cutting" },
    { value: "bulking", label: "Bulking" },
    { value: "recomposition", label: "Body recomposition" },
    { value: "endurance", label: "Endurance" },
];

export const ACTIVITY_LEVELS = [
    { value: "sedentary", label: "Minim (jarang olahraga)" },
    { value: "light", label: "Ringan (1–3x per minggu)" },
    { value: "moderate", label: "Sedang (3–5x per minggu)" },
    { value: "active", label: "Aktif (6–7x per minggu)" },
    { value: "very_active", label: "Sangat aktif (2x sehari / kerja fisik)" },
];

export const DAYS = [
    { value: "mon", label: "Sen" },
    { value: "tue", label: "Sel" },
    { value: "wed", label: "Rab" },
    { value: "thu", label: "Kam" },
    { value: "fri", label: "Jum" },
    { value: "sat", label: "Sab" },
    { value: "sun", label: "Min" },
];

export const GENDERS = { male: "Laki-laki", female: "Perempuan" };

const labelOf = (list) => (value) =>
    list.find((i) => i.value === value)?.label ?? value;

export const goalLabel = labelOf(GOALS);
export const activityLabel = labelOf(ACTIVITY_LEVELS);
export const dayLabel = labelOf(DAYS);
