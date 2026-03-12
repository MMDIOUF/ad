import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import QuotaCard from "@/components/projects/QuotaCard";
import { useMemo, useState } from "react";
import { addQuota, useProjectCreationStore } from "@/store/projectCreationStore";

const CATEGORIES = [
  { key: 'sexe', label: 'Sexe' },
  { key: 'age', label: 'Âge' },
  { key: 'region', label: 'Région' },
  { key: 'wilaya', label: 'Wilaya' },
  { key: 'departement', label: 'Département' },
  { key: 'niveau', label: "Niveau d'étude" },
  { key: 'socio', label: 'Statut socio-pro' },
  { key: 'zone', label: 'Zone' },
  { key: 'revenu', label: 'Niveau de vie' },
] as const;

type Props = {
  className?: string;
};

export default function QuotaTabs({ className }: Props) {
  const [current, setCurrent] = useState<string>('sexe');
  const quotas = useProjectCreationStore(s => s.quotas);
  const total = useMemo(() => quotas.reduce((s, q) => s + (Number(q.value) || 0), 0), [quotas]);
  const [addSelections, setAddSelections] = useState<Record<string, { label?: string; value?: string }>>({});

  // default presets for quick start
  const presets: Record<string, { label: string; value: number }[]> = {
    sexe: [ { label: 'Homme', value: 50 }, { label: 'Femme', value: 50 } ],
    age: [
      { label: '15-24 ans', value: 80 },
      { label: '25-34 ans', value: 100 },
      { label: '35-44 ans', value: 80 },
      { label: '45-54 ans', value: 60 },
      { label: '55+ ans', value: 40 },
    ],
    region: [
      { label: 'Dakar', value: 120 },
      { label: 'Thiès', value: 60 },
      { label: 'Saint-Louis', value: 40 },
      { label: 'Kaolack', value: 30 },
      { label: 'Ziguinchor', value: 30 },
    ],
    wilaya: [
      { label: 'Guédiawaye', value: 40 },
      { label: 'Pikine', value: 50 },
      { label: 'Mbour', value: 30 },
      { label: 'Podor', value: 20 },
    ],
    departement: [
      { label: 'Dakar-Plateau', value: 25 },
      { label: 'Parcelles-Assainies', value: 25 },
      { label: 'Rufisque', value: 20 },
      { label: 'Médina', value: 10 },
    ],
    niveau: [
      { label: 'Primaire', value: 30 },
      { label: 'Secondaire', value: 80 },
      { label: 'Supérieur', value: 60 },
      { label: 'Aucun', value: 10 },
    ],
    socio: [
      { label: 'CSP+', value: 40 },
      { label: 'CSP', value: 90 },
      { label: 'CSP-', value: 50 },
      { label: 'Informel', value: 30 },
    ],
    zone: [
      { label: 'Urbain', value: 160 },
      { label: 'Rural', value: 70 },
    ],
    revenu: [
      { label: 'Faible', value: 80 },
      { label: 'Moyen', value: 110 },
      { label: 'Élevé', value: 40 },
    ],
  };

  const handleAddCustom = () => {
    const label = window.prompt('Intitulé du quota ?');
    if (!label) return;
    const v = window.prompt('Valeur ? (nombre)');
    const num = v ? Number(v) : 0;
    addQuota(label, Number.isFinite(num) ? num : 0, current);
  };

  return (
    <div className={className}>
      <Tabs value={current} onValueChange={setCurrent}>
        <TabsList className="flex flex-wrap">
          {CATEGORIES.map(c => (
            <TabsTrigger key={c.key} value={c.key} className="text-xs">{c.label}</TabsTrigger>
          ))}
        </TabsList>
        {CATEGORIES.map(c => (
          <TabsContent key={c.key} value={c.key} className="pt-3 space-y-3">
            {/* default presets if any */}
            {presets[c.key]?.length ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {presets[c.key].map(p => (
                  <QuotaCard key={`${c.key}:${p.label}`} label={p.label} defaultValue={p.value} category={c.key} />
                ))}
              </div>
            ) : (
              <div className="text-xs text-muted-foreground">Aucune suggestion pour cette catégorie. Ajoutez des quotas personnalisés.</div>
            )}

            {/* user added quotas for this category */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {quotas.filter(q => q.category === c.key).map(q => (
                <QuotaCard key={q.id} id={q.id} label={q.label} defaultValue={q.value} category={q.category} />
              ))}
            </div>

            {/* Ajout depuis une liste déroulante (options connues) */}
            <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-end">
              <div className="grow">
                <label className="text-xs text-muted-foreground">Ajouter depuis la liste</label>
                <Select
                  value={(addSelections[c.key]?.label || '') as any}
                  onValueChange={(v) => setAddSelections(prev => ({ ...prev, [c.key]: { ...prev[c.key], label: v } }))}
                >
                  <SelectTrigger className="w-full"><SelectValue placeholder={`Choisir (${c.label})`} /></SelectTrigger>
                  <SelectContent>
                    {presets[c.key]
                      .filter(p => !quotas.some(q => q.category === c.key && q.label === p.label))
                      .map(p => (
                        <SelectItem key={`${c.key}:opt:${p.label}`} value={p.label}>{p.label}</SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="w-full sm:w-32">
                <label className="text-xs text-muted-foreground">Valeur</label>
                <Input
                  type="number"
                  inputMode="numeric"
                  placeholder="0"
                  value={addSelections[c.key]?.value || ''}
                  onChange={(e) => setAddSelections(prev => ({ ...prev, [c.key]: { ...prev[c.key], value: e.target.value } }))}
                />
              </div>
              <div>
                <Button
                  variant="outline"
                  onClick={() => {
                    const sel = addSelections[c.key];
                    const label = sel?.label?.trim();
                    if (!label) return;
                    const num = sel?.value ? Number(sel.value) : 0;
                    addQuota(label, Number.isFinite(num) ? num : 0, c.key);
                    setAddSelections(prev => ({ ...prev, [c.key]: { label: '', value: '' } }));
                  }}
                  disabled={!addSelections[c.key]?.label}
                >
                  Ajouter
                </Button>
              </div>
            </div>

            <div className="flex justify-between items-center">
              <Button variant="outline" size="sm" onClick={handleAddCustom}>Ajouter un quota personnalisé</Button>
              <div className="text-xs text-muted-foreground">Total {c.label.toLowerCase()} actuel: {quotas.filter(q => q.category === c.key).reduce((s,q)=>s+(Number(q.value)||0),0)}</div>
            </div>
          </TabsContent>
        ))}
      </Tabs>
      <div className="mt-3 text-sm">Total des quotas: <span className="font-semibold">{total}</span></div>
    </div>
  );
}
