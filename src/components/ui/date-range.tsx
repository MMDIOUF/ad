import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export type DateRange = { start?: string; end?: string };

export default function DateRangePicker({ value, onChange, compact }: { value: DateRange; onChange: (v: DateRange) => void; compact?: boolean }) {
  return (
    <div className={`grid ${compact ? 'grid-cols-2 gap-2' : 'grid-cols-2 gap-3'} items-end`}>
      <div>
        <Label className="text-xs">Début</Label>
        <Input type="date" value={value.start || ''} onChange={(e) => onChange({ ...value, start: e.target.value })} className="h-9" />
      </div>
      <div>
        <Label className="text-xs">Fin</Label>
        <Input type="date" value={value.end || ''} onChange={(e) => onChange({ ...value, end: e.target.value })} className="h-9" />
      </div>
    </div>
  );
}
