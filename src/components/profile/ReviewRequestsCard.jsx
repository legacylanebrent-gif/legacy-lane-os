import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Loader2, Star } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

/**
 * The operator's approval for post sale review requests. Nothing is ever sent
 * without this switch on: when a sale is completed, one email goes to the people
 * who checked in, asking them to review the company on its public page.
 */
export default function ReviewRequestsCard({ user }) {
  const { toast } = useToast();
  const [record, setRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user?.id) return;
    (async () => {
      try {
        const rows = await base44.entities.ReviewRequestSettings.filter({ operator_id: user.id });
        setRecord(rows[0] || null);
      } finally {
        setLoading(false);
      }
    })();
  }, [user?.id]);

  const toggle = async (enabled) => {
    setSaving(true);
    try {
      if (record) {
        const updated = await base44.entities.ReviewRequestSettings.update(record.id, {
          enabled,
          updated_at: new Date().toISOString(),
        });
        setRecord(updated);
      } else {
        const created = await base44.entities.ReviewRequestSettings.create({
          operator_id: user.id,
          enabled,
          updated_at: new Date().toISOString(),
        });
        setRecord(created);
      }
      toast({ title: enabled ? 'Review requests turned on' : 'Review requests turned off' });
    } catch (e) {
      toast({ title: 'Could not save that setting', description: e.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Star className="w-5 h-5" />Ask for Reviews
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-sm font-medium text-slate-800">Email attendees after a sale</p>
            <p className="text-sm text-slate-500 mt-1">
              When you mark a sale completed, the people who checked in get one email asking them to review your
              company on your public page. Each sale is asked about once, and you can turn this off at any time.
            </p>
          </div>
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin text-slate-400 flex-shrink-0 mt-1" />
          ) : (
            <Switch
              checked={!!record?.enabled}
              disabled={saving}
              onCheckedChange={toggle}
              aria-label="Email attendees after a sale asking for a review"
            />
          )}
        </div>
        <p className="text-xs text-slate-400">
          Reviews left by someone who checked in at one of your sales are marked as a verified visit.
        </p>
      </CardContent>
    </Card>
  );
}