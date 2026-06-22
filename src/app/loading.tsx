export default function Loading() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="h-6 w-1/3 bg-black/10 dark:bg-white/10 rounded" />
      <div className="h-4 w-1/2 bg-black/5 dark:bg-white/5 rounded" />
      <div className="space-y-2 mt-6">
        <div className="h-4 w-full bg-black/5 dark:bg-white/5 rounded" />
        <div className="h-4 w-5/6 bg-black/5 dark:bg-white/5 rounded" />
        <div className="h-4 w-4/6 bg-black/5 dark:bg-white/5 rounded" />
      </div>
    </div>
  );
}
