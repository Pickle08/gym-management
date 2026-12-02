import { CheckCircle2, X, XCircle } from "lucide-react";
import { useEffect, useRef } from "react";

export default function Notice({ notice, onClose }) {
    const closeRef = useRef(onClose);

    useEffect(() => {
        closeRef.current = onClose;
    });

    useEffect(() => {
        if (!notice || notice.type !== "success") return;
        const t = setTimeout(() => closeRef.current(), 4000);
        return () => clearTimeout(t);
    }, [notice]);

    if (!notice) return null;

    const ok = notice.type === "success";
    const Icon = ok ? CheckCircle2 : XCircle;

    return (
        <div
            role={ok ? "status" : "alert"}
            className={`fixed right-4 top-16 z-[60] flex w-[calc(100%-2rem)] max-w-sm items-start gap-3 rounded-lg border bg-white p-3 text-sm shadow-lg ${
                ok ? "border-green-200" : "border-red-200"
            }`}>
            <Icon
                size={18}
                className={`mt-0.5 shrink-0 ${ok ? "text-green-600" : "text-red-600"}`}
            />
            <span className="flex-1 text-gray-800">{notice.text}</span>
            <button
                onClick={onClose}
                aria-label="Tutup"
                className="text-gray-400 hover:text-gray-600">
                <X size={16} />
            </button>
        </div>
    );
}
