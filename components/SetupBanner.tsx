export function SetupBanner({ error, seeded }: { error: string | null; seeded: boolean }) {
  if (error) {
    return (
      <div className="banner" role="alert">
        <div>
          <strong>Can&apos;t load your data.</strong> {error}. Check the Supabase URL and anon key in your environment, and that{" "}
          <code>supabase/migrations/0002_metrics.sql</code> has been run.
        </div>
      </div>
    );
  }
  if (!seeded) {
    return (
      <div className="banner" role="status">
        <div>
          <strong>Using default targets.</strong> Run <code>supabase/migrations/0002_metrics.sql</code>, then <code>supabase/seed.sql</code>, to save your metrics.
        </div>
      </div>
    );
  }
  return null;
}
