import EmptyState from "./EmptyState";
import { TableSkeleton } from "./Skeleton";

export default function ListState({
    loading,
    empty,
    icon,
    title,
    cols = 4,
    children,
}) {
    if (loading) return <TableSkeleton cols={cols} />;
    if (!empty) return null;

    return (
        <EmptyState icon={icon} title={title}>
            {children}
        </EmptyState>
    );
}
