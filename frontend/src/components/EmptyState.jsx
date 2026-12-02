import { Inbox } from "lucide-react";

export default function EmptyState({ icon: Icon = Inbox, title, children }) {
    return (
        <div className="flex flex-col items-center px-4 py-12 text-center">
            <span className="mb-3 grid h-12 w-12 place-items-center rounded-full bg-gray-100 text-gray-400">
                <Icon size={22} />
            </span>
            <div className="text-sm font-medium text-gray-900">{title}</div>
            {children && (
                <div className="mt-1 text-sm text-gray-500">{children}</div>
            )}
        </div>
    );
}
