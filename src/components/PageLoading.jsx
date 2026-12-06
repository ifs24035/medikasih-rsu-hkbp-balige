function PageLoading() {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3">
      <img src="/favicon.png" alt="" className="h-12 w-12 animate-pulse" />
      <p className="text-sm font-medium text-slate-500">Memuat halaman...</p>
    </div>
  );
}

export default PageLoading;
