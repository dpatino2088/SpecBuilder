export function SpecSheetPage() {
  return (
    <div className="rounded-2xl border border-dashed border-[var(--color-line)] bg-white p-10 text-center">
      <h1 className="text-lg font-semibold tracking-tight">Spec Sheets</h1>
      <p className="mx-auto mt-2 max-w-md text-sm text-neutral-500">
        Phase 2 — the spec sheet builder will live here. It will pull SKU + auto-generated
        descriptions from the SKU Generator and persist technical sheets to Supabase.
      </p>
    </div>
  );
}
