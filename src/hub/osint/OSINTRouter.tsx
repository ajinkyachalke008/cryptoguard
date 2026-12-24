// src/hub/osint/OSINTRouter.tsx
import React, { lazy, Suspense } from 'react';

const ContractAuditor = lazy(() => import('./features/F8_ContractAudit/ContractAuditor'));
const TransactionTracer = lazy(() => import('./features/F1_Tracer/TransactionTracer'));

export const OSINTRouter: React.FC<{ activeTab?: string }> = ({ activeTab = 'tracer' }) => {
  return (
    <Suspense fallback={<div className="flex items-center justify-center p-20 text-gold animate-pulse font-bold tracking-widest uppercase">Initializing OSINT Intelligence...</div>}>
      {activeTab === 'audit' && <ContractAuditor />}
      {activeTab !== 'audit' && <TransactionTracer />}
    </Suspense>
  );
};
