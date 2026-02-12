import { LoadingSpinner } from '@/components/common/loading-spinner';

export function RoutePending() {
  // #region agent log
  fetch('http://127.0.0.1:7255/ingest/b05f982e-8691-4cc8-aabc-1d84c05aabfc',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({runId:'select-clinic-initial',hypothesisId:'H1',location:'src/components/core/route-pending.tsx:4',message:'global route pending rendered',data:{pathname:typeof window !== 'undefined' ? window.location.pathname : null},timestamp:Date.now()})}).catch(()=>{});
  // #endregion
  return (
    <div className="flex min-h-dvh w-full items-center justify-center p-6">
      <LoadingSpinner size="lg" color="primary" />
    </div>
  );
}
