import type { Kategorien } from '@/types/app';
import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { IconPencil, IconFileText } from '@tabler/icons-react';

interface KategorienViewDialogProps {
  open: boolean;
  onClose: () => void;
  record: Kategorien | null;
  onEdit: (record: Kategorien) => void;
}

export function KategorienViewDialog({ open, onClose, record, onEdit }: KategorienViewDialogProps) {
  if (!record) return null;

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Kategorien anzeigen</DialogTitle>
        </DialogHeader>
        <div className="flex justify-end">
          <Button size="sm" onClick={() => { onClose(); onEdit(record); }}>
            <IconPencil className="h-3.5 w-3.5 mr-1.5" />
            Bearbeiten
          </Button>
        </div>

        <div className="space-y-4">
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Datei zur Kategorie hochladen</Label>
            {record.fields.kategorie_datei ? (
              <div className="relative w-full rounded-lg bg-muted overflow-hidden border">
                <img src={record.fields.kategorie_datei} alt="" className="w-full h-auto object-contain" />
              </div>
            ) : <p className="text-sm text-muted-foreground">—</p>}
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Kategoriename</Label>
            <p className="text-sm">{record.fields.kategoriename ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Themenbereich</Label>
            <Badge variant="secondary">{record.fields.themenbereich?.label ?? '—'}</Badge>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Farbe (zur visuellen Kennzeichnung)</Label>
            <Badge variant="secondary">{record.fields.farbe?.label ?? '—'}</Badge>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Icon / Emoji</Label>
            <p className="text-sm">{record.fields.icon_emoji ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Beschreibung der Kategorie</Label>
            <p className="text-sm whitespace-pre-wrap">{record.fields.beschreibung_kategorie ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">URL zur Kategorie-Datei</Label>
            <p className="text-sm">{record.fields.kategorie_datei_url ?? '—'}</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}