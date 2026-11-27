export default function LoadingState() {
  return (
    <div
      className="flex flex-col gap-3"
      role="status"
      aria-label="Loading issues"
    >
      {Array.from({ length: 3 }, (_, index) => (
        <div key={index} className="h-28 animate-pulse rounded-xl bg-muted" />
      ))}
    </div>
  );
}
