export default function PageHeader({ title, subtitle, children }) {
    return (
        <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
                <h1 className="text-xl font-semibold tracking-tight text-gray-900">
                    {title}
                </h1>
                {subtitle && (
                    <p className="mt-0.5 text-sm text-gray-500">{subtitle}</p>
                )}
            </div>
            {children && (
                <div className="flex items-center gap-2">{children}</div>
            )}
        </div>
    );
}
