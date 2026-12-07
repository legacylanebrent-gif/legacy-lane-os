import React from 'react';
import HeyGenIntegrationCard from '@/components/integrations/HeyGenIntegrationCard';

// Company Settings → Integrations.
// Connections are company-scoped: each company authorizes its own provider account,
// and one company's connection is never used for another.
export default function IntegrationsTab() {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">Integrations</h2>
        <p className="text-sm text-slate-600">
          Connect the outside services your company uses. Each company authorizes its own account, and
          credentials are stored encrypted on our servers — never in this browser.
        </p>
      </div>
      <HeyGenIntegrationCard />
    </div>
  );
}