import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { QrCode } from 'lucide-react';
import QRCodeScanner from '@/components/checkin/QRCodeScanner';

const milesBetween = (lat1, lon1, lat2, lon2) => {
  const R = 3959;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const getPosition = () => new Promise((resolve) => {
  if (!navigator.geolocation) return resolve(null);
  navigator.geolocation.getCurrentPosition(
    (position) => resolve(position),
    () => resolve(null)
  );
});

const formatEventDates = (event) => {
  const start = event.start_date || '';
  const end = event.end_date || start;
  if (!start) return '';
  return start === end ? start : `${start} – ${end}`;
};

/**
 * The selector that matches the chosen check-in type:
 *  - sale_visit       → a nearby EstateSalen sale, or the sale's QR code
 *  - event_attendance → a published EstateSalen event, or the event's QR code
 *  - shop_visit       → the shop's own name, or the shop's QR code
 * Every type can be filled by scanning the venue's QR code.
 * onChange receives { location_id, location_name }.
 */
export default function CheckInTargetPicker({ type, value, onChange }) {
  const [sales, setSales] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showScanner, setShowScanner] = useState(false);

  useEffect(() => {
    let active = true;

    const load = async () => {
      if (type !== 'sale_visit' && type !== 'event_attendance') return;
      setLoading(true);
      try {
        if (type === 'sale_visit') {
          const list = await base44.entities.EstateSale.filter(
            { status: ['upcoming', 'active'] },
            '-created_date',
            50
          );
          const position = await getPosition();
          const withDistance = list.map((sale) => ({
            ...sale,
            distance: position && sale.location?.lat && sale.location?.lng
              ? milesBetween(
                position.coords.latitude,
                position.coords.longitude,
                sale.location.lat,
                sale.location.lng
              )
              : null,
          })).sort((a, b) => (a.distance ?? 9999) - (b.distance ?? 9999));
          if (active) setSales(withDistance);
        } else {
          const list = await base44.entities.CommunityEvent.filter(
            { status: 'published' },
            'start_date',
            50
          );
          const today = new Date().toISOString().slice(0, 10);
          if (active) setEvents(list.filter((event) => !event.end_date || event.end_date >= today));
        }
      } catch (error) {
        console.error('Error loading check-in targets:', error);
      } finally {
        if (active) setLoading(false);
      }
    };

    load();
    return () => { active = false; };
  }, [type]);

  // A venue QR code is "id:name" (sale signage). A code with no id fills the name only.
  const handleScan = (decodedText) => {
    const [targetId, targetName] = decodedText.split(':');
    onChange({
      location_id: targetName ? targetId : '',
      location_name: (targetName || targetId || '').trim(),
    });
    setShowScanner(false);
  };

  const scannerButton = (
    <Button
      type="button"
      variant="outline"
      onClick={() => setShowScanner(true)}
      className="w-full sm:w-auto whitespace-nowrap"
    >
      <QrCode className="w-4 h-4 mr-2" />
      QR code scanner
    </Button>
  );

  const scannerDialog = (
    <Dialog open={showScanner} onOpenChange={setShowScanner}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Scan the venue's QR code</DialogTitle>
        </DialogHeader>
        <QRCodeScanner onScan={handleScan} onClose={() => setShowScanner(false)} />
      </DialogContent>
    </Dialog>
  );

  if (type === 'shop_visit') {
    return (
      <div className="space-y-3">
        <div>
          <Label>Shop Name *</Label>
          <div className="flex flex-col sm:flex-row gap-2">
            <Input
              value={value.location_name}
              onChange={(e) => onChange({ location_name: e.target.value, location_id: '' })}
              placeholder="Antique mall, thrift store, or retail shop"
              required
            />
            {scannerButton}
          </div>
        </div>
        {scannerDialog}
      </div>
    );
  }

  if (type === 'event_attendance') {
    return (
      <div className="space-y-3">
        <div>
          <Label>EstateSalen Event</Label>
          <div className="flex flex-col sm:flex-row gap-2">
            <Select
              value={value.location_id || ''}
              onValueChange={(id) => {
                const event = events.find((e) => e.id === id);
                onChange({ location_id: id, location_name: event?.title || '' });
              }}
              disabled={loading}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder={loading ? 'Loading events...' : 'Select an event'} />
              </SelectTrigger>
              <SelectContent>
                {events.length === 0 ? (
                  <SelectItem value="none" disabled>No published events right now</SelectItem>
                ) : (
                  events.map((event) => (
                    <SelectItem key={event.id} value={event.id}>
                      {event.title}{formatEventDates(event) ? ` — ${formatEventDates(event)}` : ''}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
            {scannerButton}
          </div>
        </div>
        <div>
          <Label>Event Name *</Label>
          <Input
            value={value.location_name}
            onChange={(e) => onChange({ location_name: e.target.value })}
            placeholder="Event not listed? Type its name"
            required
          />
        </div>
        {scannerDialog}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div>
        <Label>Nearby Estate Sale</Label>
        <div className="flex flex-col sm:flex-row gap-2">
          <Select
            value={value.location_id || ''}
            onValueChange={(id) => {
              const sale = sales.find((s) => s.id === id);
              onChange({ location_id: id, location_name: sale?.title || '' });
            }}
            disabled={loading}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder={loading ? 'Loading nearby sales...' : 'Select a nearby sale'} />
            </SelectTrigger>
            <SelectContent>
              {sales.length === 0 ? (
                <SelectItem value="none" disabled>No sales found nearby</SelectItem>
              ) : (
                sales.map((sale) => (
                  <SelectItem key={sale.id} value={sale.id}>
                    {sale.title}{sale.distance != null ? ` — ${sale.distance.toFixed(1)} mi` : ''}
                  </SelectItem>
                ))
              )}
            </SelectContent>
          </Select>
          {scannerButton}
        </div>
      </div>

      <div>
        <Label>Location Name *</Label>
        <Input
          value={value.location_name}
          onChange={(e) => onChange({ location_name: e.target.value })}
          placeholder="Estate sale location"
          required
        />
      </div>

      {scannerDialog}
    </div>
  );
}