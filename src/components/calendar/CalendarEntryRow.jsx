import React from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Trash2, Clock, Heart } from 'lucide-react';
import CalendarAddress from '@/components/calendar/CalendarAddress';

/**
 * One sale on the calendar for a given day: title, operator, address (hidden
 * until it is public) and that day's hours, with a remove control.
 */
export default function CalendarEntryRow({ entry, dateKey, onRemove }) {
  const dateInfo = (entry.sale_dates || []).find(sd => sd.date === dateKey);
  return (
    <Card className="overflow-hidden">
      <CardContent className="p-3">
        <div className="flex items-start justify-between gap-2">
          <Link to={`/EstateSaleDetail?id=${entry.sale_id}`} className="flex-1 min-w-0">
            <h4 className="font-semibold text-sm text-slate-800 truncate">
              {entry.sale_title}
              {entry.is_favorite && (
                <Heart className="inline w-3 h-3 ml-1 -mt-0.5 text-rose-500" />
              )}
            </h4>
            {entry.sale_operator_name && (
              <p className="text-xs text-orange-600 mt-0.5">{entry.sale_operator_name}</p>
            )}
            <CalendarAddress line={entry.address_line} short={entry.address_short} />
            {dateInfo?.start_time && (
              <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {dateInfo.start_time}{dateInfo.end_time ? ` - ${dateInfo.end_time}` : ''}
              </p>
            )}
          </Link>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-slate-400 hover:text-red-500 flex-shrink-0"
            onClick={() => onRemove(entry)}
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}