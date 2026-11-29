import { useEffect, useRef, useState } from "react";
import useDebounce from "../hooks/useDebounce";
import api from "../lib/api";

// value: { id, name, member_code } atau null
export default function MemberPicker({ value, onChange }) {
    const [q, setQ] = useState("");
    const [open, setOpen] = useState(false);
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(false);
    const debounced = useDebounce(q, 400);
    const boxRef = useRef(null);

    useEffect(() => {
        if (debounced.trim().length < 2) {
            setItems([]);
            return;
        }

        const controller = new AbortController();
        setLoading(true);

        api.get("/members", {
            params: { q: debounced.trim(), per_page: 5 },
            signal: controller.signal,
        })
            .then((res) => {
                setItems(res.data.data.items);
                setLoading(false);
            })
            .catch((err) => {
                if (err.code !== "ERR_CANCELED") setLoading(false);
            });

        return () => controller.abort();
    }, [debounced]);

    // klik di luar menutup dropdown
    useEffect(() => {
        const onDown = (e) => {
            if (boxRef.current && !boxRef.current.contains(e.target))
                setOpen(false);
        };
        document.addEventListener("mousedown", onDown);
        return () => document.removeEventListener("mousedown", onDown);
    }, []);

    if (value) {
        return (
            <div className="inline-flex items-center gap-2 rounded-md border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-sm text-indigo-700">
                <span>
                    {value.name}{" "}
                    <span className="text-indigo-400">
                        ({value.member_code})
                    </span>
                </span>
                <button
                    onClick={() => onChange(null)}
                    aria-label="Hapus filter member"
                    className="text-indigo-400 hover:text-indigo-700">
                    ✕
                </button>
            </div>
        );
    }

    const searched = debounced.trim().length >= 2;

    return (
        <div ref={boxRef} className="relative w-full sm:w-64">
            <input
                type="search"
                value={q}
                onChange={(e) => {
                    setQ(e.target.value);
                    setOpen(true);
                }}
                onFocus={() => setOpen(true)}
                placeholder="Filter member (min. 2 huruf)"
                className="w-full rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />

            {open && searched && (
                <ul className="absolute z-20 mt-1 max-h-60 w-full overflow-y-auto rounded-md border border-gray-200 bg-white shadow-lg">
                    {loading && (
                        <li className="px-3 py-2 text-sm text-gray-500">
                            Mencari...
                        </li>
                    )}

                    {!loading && items.length === 0 && (
                        <li className="px-3 py-2 text-sm text-gray-500">
                            Member tidak ditemukan.
                        </li>
                    )}

                    {!loading &&
                        items.map((m) => (
                            <li key={m.id}>
                                <button
                                    onClick={() => {
                                        onChange({
                                            id: m.id,
                                            name: m.name,
                                            member_code: m.member_code,
                                        });
                                        setQ("");
                                        setOpen(false);
                                    }}
                                    className="block w-full px-3 py-2 text-left text-sm hover:bg-gray-50">
                                    <div className="font-medium text-gray-900">
                                        {m.name}
                                    </div>
                                    <div className="text-xs text-gray-500">
                                        {m.member_code}
                                    </div>
                                </button>
                            </li>
                        ))}
                </ul>
            )}
        </div>
    );
}
