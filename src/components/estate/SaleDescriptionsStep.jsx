import React from 'react';
import { FileDown, Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

/** Master step 3: the sale's photo descriptions and pricing. The analysis panel is passed in as children. */
export default function SaleDescriptionsStep({ hasPhotos, credits, onExport, onPrint, children }) {
  return (
    <Card>
      <CardContent className="pt-6 space-y-4">
        {credits}
        {!hasPhotos ? (
          <p className="text-slate-500 text-center py-8">No photos added yet</p>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" size="sm" className="text-green-700 border-green-600 text-xs h-auto py-2 px-2 leading-tight" onClick={onExport}>
                <FileDown className="w-3 h-3 mr-1 flex-shrink-0" />
                Export Pricing Sheet
              </Button>
              <Button variant="outline" size="sm" className="text-blue-700 border-blue-600 text-xs h-auto py-2 px-2 leading-tight" onClick={onPrint}>
                <Printer className="w-3 h-3 mr-1 flex-shrink-0" />
                Print Pricing Sheet
              </Button>
            </div>
            {children}
          </div>
        )}
      </CardContent>
    </Card>
  );
}