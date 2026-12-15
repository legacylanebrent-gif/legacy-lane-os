import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

// LIABILITY WAIVER — shown before an operator can save a standard contract.
// EstateSalen offers wording as a convenience only. Choosing or uploading a
// contract requires an explicit agreement: the operator has an attorney review
// it before it is ever used or signed, and EstateSalen accepts zero liability.

export const LIABILITY_WAIVER_VERSION = '2026-12-15';

export default function ContractLiabilityWaiver({ agreed, onChange }) {
  return (
    <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 space-y-2">
      <div className="flex items-center gap-2 text-amber-900 font-semibold text-sm">
        <ShieldAlert className="w-4 h-4 flex-shrink-0" /> Liability Waiver — Required
      </div>
      <p className="text-xs text-amber-900 leading-relaxed">
        EstateSalen is not a law firm, does not practice law, and is not your attorney. The contracts offered here,
        and any contract you upload, are templates and starting wording only. Nothing on this page is legal advice,
        and no one at EstateSalen has reviewed your contract or your sale.
      </p>
      <ul className="text-xs text-amber-900 leading-relaxed list-disc pl-5 space-y-1">
        <li>I will have a licensed attorney review this contract before it is used or signed for any sale.</li>
        <li>
          I am responsible for the wording, the terms, the signatures, and how this contract is used on every sale.
        </li>
        <li>
          EstateSalen accepts zero liability for any loss, claim, dispute, or damages arising from the contract I
          choose or upload, or from its use on any sale.
        </li>
      </ul>
      <div className="flex items-start gap-2 pt-1">
        <Checkbox
          id="liability-waiver"
          checked={!!agreed}
          onCheckedChange={(v) => onChange(!!v)}
          className="mt-0.5 border-amber-600 data-[state=checked]:bg-amber-600 data-[state=checked]:border-amber-600"
        />
        <Label htmlFor="liability-waiver" className="text-xs text-amber-900 leading-snug cursor-pointer font-normal">
          I have read and agree to the above. I understand EstateSalen accepts zero liability for the contract I
          choose or upload, and that I must have an attorney review it before it is signed.
        </Label>
      </div>
    </div>
  );
}