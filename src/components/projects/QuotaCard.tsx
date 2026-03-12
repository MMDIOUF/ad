import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";
import { useState, useEffect } from "react";
import { upsertQuota, removeQuota, QuotaItem } from "@/store/projectCreationStore";

type Props = {
  id?: string;
  label: string;
  defaultValue?: number;
  category: string;
};

const QuotaCard = ({ id, label, defaultValue = 0, category }: Props) => {
  const [title, setTitle] = useState(label);
  const [value, setValue] = useState<number>(defaultValue);
  const quotaId = id || `${category}:${label}`;

  useEffect(() => {
    // seed to store on mount
    upsertQuota({ id: quotaId, label: title, value, category } as QuotaItem);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    upsertQuota({ id: quotaId, label: title.trim() || label, value: Number(value) || 0, category } as QuotaItem);
  }, [title, value, quotaId, category, label]);

  return (
    <Card className="group relative p-3 border rounded-xl hover:shadow-sm transition-shadow">
      <div className="absolute right-1 top-1 opacity-70 group-hover:opacity-100 transition">
        <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => removeQuota(quotaId)} aria-label="Supprimer">
          <X className="h-3.5 w-3.5" />
        </Button>
      </div>
      <div className="space-y-2">
        <Input value={title} onChange={(e) => setTitle(e.target.value)} className="h-8" />
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Valeur</span>
          <Input type="number" inputMode="numeric" value={value} onChange={(e) => setValue(Number(e.target.value))} className="h-8 w-24" />
        </div>
      </div>
    </Card>
  );
};

export default QuotaCard;
