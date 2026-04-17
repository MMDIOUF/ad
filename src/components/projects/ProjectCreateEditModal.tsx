import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2, Save, ShieldCheck, Info } from 'lucide-react';

import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';

import { useToast } from '@/components/ui/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { projectService } from '@/services/api/projectService';
import type { Project, CreateProjectInput } from '@/types/project';
import {
  DRAP_LIST,
  DGAP_MISSION_TYPES,
  DGAP_OPERATIONAL_AXES,
  ESTABLISHMENT_TYPE_OPTIONS,
  ESTABLISHMENT_CAPACITY_OPTIONS,
  ADMIN_UI_ROLES,
} from '@/config/dgapReference';

/* ─── Types ─────────────────────────────────────────────────── */
interface Props {
  open: boolean;
  onClose: () => void;
  project?: Project;
  onSuccess: (p: Project) => void;
}

type FormErrors = Partial<Record<keyof FormState, string>>;

interface FormState {
  name: string;
  drap: string;
  legalBasis: string;
  missionScope: string;
  establishment: string;
  establishmentType: string;
  establishmentCapacity: string;
  missionType: string;
  operationalAxis: string;
  description: string;
  client: string;
  startDate: string;
  endDate: string;
  referenceCode: string;
  priority: string;
  detentionContext: string;
  projectType: 'CATI' | 'F2F';
}

const INITIAL_STATE: FormState = {
  name: '',
  drap: '',
  legalBasis: '',
  missionScope: '',
  establishment: '',
  establishmentType: '',
  establishmentCapacity: '',
  missionType: '',
  operationalAxis: '',
  description: '',
  client: '',
  startDate: '',
  endDate: '',
  referenceCode: '',
  priority: '',
  detentionContext: '',
  projectType: 'CATI',
};

/* ─── Animation variants ─────────────────────────────────────── */
const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.05 },
  },
};

const fieldVariants = {
  hidden: { opacity: 0, y: 16 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] },
  },
};

/* ─── Component ──────────────────────────────────────────────── */
const ProjectCreateEditModal = ({ open, onClose, project, onSuccess }: Props) => {
  const isEdit = Boolean(project);
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const isAdmin = ADMIN_UI_ROLES.includes(user?.role ?? '');

  const [form, setForm] = useState<FormState>(INITIAL_STATE);
  const [errors, setErrors] = useState<FormErrors>({});

  /* Populate form when editing */
  useEffect(() => {
    if (project) {
      setForm({
        name: project.name ?? '',
        drap: project.drap ?? '',
        legalBasis: project.legalBasis ?? '',
        missionScope: project.missionScope ?? '',
        establishment: project.establishment ?? '',
        establishmentType: project.establishmentType ?? '',
        establishmentCapacity: project.establishmentCapacity ?? '',
        missionType: project.missionType ?? '',
        operationalAxis: project.operationalAxis ?? '',
        description: project.description ?? '',
        client: project.client ?? '',
        startDate: project.startDate ?? '',
        endDate: project.endDate ?? '',
        referenceCode: project.referenceCode ?? '',
        priority: project.priority ?? '',
        detentionContext: project.detentionContext ?? '',
        projectType: project.projectType ?? 'CATI',
      });
    } else {
      setForm(INITIAL_STATE);
    }
    setErrors({});
  }, [project, open]);

  /* Field helpers */
  const set = (key: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };
  const setSelect = (key: keyof FormState) => (value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  /* Validation */
  const validate = (): boolean => {
    const newErrors: FormErrors = {};
    if (!form.name.trim()) newErrors.name = 'Intitulé de la mission requis';
    if (!form.drap) newErrors.drap = 'DRAP requise';
    if (!form.legalBasis.trim()) newErrors.legalBasis = 'Base légale requise';
    if (!form.missionScope.trim()) newErrors.missionScope = 'Périmètre de mission requis';
    if (!form.establishment.trim()) newErrors.establishment = "Établissement requis";
    if (!form.establishmentType) newErrors.establishmentType = "Type d'établissement requis";
    if (!form.establishmentCapacity) newErrors.establishmentCapacity = 'Capacité requise';
    if (!form.missionType) newErrors.missionType = 'Type de mission requis';
    if (!form.operationalAxis) newErrors.operationalAxis = 'Axe opérationnel requis';
    if (!form.startDate) newErrors.startDate = 'Date de début requise';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  /* Mutations */
  const createMutation = useMutation({
    mutationFn: (data: CreateProjectInput) => projectService.createProject(data),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      toast({ title: 'Mission créée', description: result.name });
      onSuccess(result);
      onClose();
    },
    onError: () => {
      toast({ title: 'Erreur', description: 'Impossible de créer la mission.', variant: 'destructive' });
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: Partial<Project>) => projectService.updateProject(project!.id, data),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      toast({ title: 'Mission mise à jour', description: result.name });
      onSuccess(result);
      onClose();
    },
    onError: () => {
      toast({ title: 'Erreur', description: 'Impossible de mettre à jour la mission.', variant: 'destructive' });
    },
  });

  const isLoading = createMutation.isPending || updateMutation.isPending;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const payload = {
      name: form.name.trim(),
      drap: form.drap,
      legalBasis: form.legalBasis.trim(),
      missionScope: form.missionScope.trim(),
      establishment: form.establishment.trim(),
      establishmentType: form.establishmentType,
      establishmentCapacity: form.establishmentCapacity,
      missionType: form.missionType,
      operationalAxis: form.operationalAxis,
      description: form.description.trim() || undefined,
      client: form.client.trim() || undefined,
      startDate: form.startDate,
      endDate: form.endDate || undefined,
      referenceCode: form.referenceCode.trim() || undefined,
      priority: form.priority.trim() || undefined,
      detentionContext: form.detentionContext.trim() || undefined,
      projectType: form.projectType,
      status: isEdit ? project!.status : ('active' as const),
    };

    if (isEdit) {
      updateMutation.mutate(payload);
    } else {
      createMutation.mutate(payload);
    }
  };

  /* ─── Render ─────────────────────────────────────────────── */
  return (
    <Sheet open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-2xl overflow-y-auto flex flex-col gap-0 p-0"
      >
        {/* Header */}
        <div className="sticky top-0 z-10 bg-background border-b px-6 py-4">
          <SheetHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
                <ShieldCheck className="h-5 w-5 text-primary" />
              </div>
              <div>
                <SheetTitle className="text-base">
                  {isEdit ? 'Modifier la mission' : 'Nouvelle mission DGAP'}
                </SheetTitle>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {isEdit ? `Édition : ${project?.name}` : 'Remplissez les champs obligatoires (*)'}
                </p>
              </div>
            </div>
          </SheetHeader>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5">
          <AnimatePresence>
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="show"
              className="space-y-6"
            >
              {/* Section: Identification */}
              <SectionLabel label="Identification de la mission" />

              <motion.div variants={fieldVariants} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FieldWrapper label="Intitulé *" error={errors.name}>
                  <Input
                    placeholder="Ex: Inspection sécurité Dakar"
                    value={form.name}
                    onChange={set('name')}
                    className={errors.name ? 'border-destructive' : ''}
                  />
                </FieldWrapper>
                <FieldWrapper label="Code de référence" error={errors.referenceCode}>
                  <Input
                    placeholder="Ex: DGAP-2024-001"
                    value={form.referenceCode}
                    onChange={set('referenceCode')}
                  />
                </FieldWrapper>
              </motion.div>

              <motion.div variants={fieldVariants} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FieldWrapper label="DRAP *" error={errors.drap}>
                  <Select value={form.drap} onValueChange={setSelect('drap')}>
                    <SelectTrigger className={errors.drap ? 'border-destructive' : ''}>
                      <SelectValue placeholder="Sélectionner une DRAP" />
                    </SelectTrigger>
                    <SelectContent>
                      {DRAP_LIST.map((d) => (
                        <SelectItem key={d.code} value={d.code}>
                          {d.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FieldWrapper>
                <FieldWrapper label="Priorité" error={errors.priority}>
                  <Input
                    placeholder="Ex: Haute, Urgente…"
                    value={form.priority}
                    onChange={set('priority')}
                  />
                </FieldWrapper>
              </motion.div>

              {/* Section: Cadre légal */}
              <SectionLabel label="Cadre légal & périmètre" />

              <motion.div variants={fieldVariants} className="space-y-4">
                <FieldWrapper label="Base légale *" error={errors.legalBasis}>
                  <Input
                    placeholder="Ex: Décret 2023-679, loi pénitentiaire…"
                    value={form.legalBasis}
                    onChange={set('legalBasis')}
                    className={errors.legalBasis ? 'border-destructive' : ''}
                  />
                </FieldWrapper>
                <FieldWrapper label="Périmètre de la mission *" error={errors.missionScope}>
                  <Textarea
                    placeholder="Décrivez le périmètre géographique et fonctionnel…"
                    value={form.missionScope}
                    onChange={set('missionScope')}
                    rows={2}
                    className={errors.missionScope ? 'border-destructive' : ''}
                  />
                </FieldWrapper>
              </motion.div>

              {/* Section: Établissement */}
              <SectionLabel label="Établissement concerné" />

              <motion.div variants={fieldVariants} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FieldWrapper label="Établissement *" error={errors.establishment}>
                  <Input
                    placeholder="Ex: MAC Thiès, M.A.R. Dakar…"
                    value={form.establishment}
                    onChange={set('establishment')}
                    className={errors.establishment ? 'border-destructive' : ''}
                  />
                </FieldWrapper>
                <FieldWrapper label="Type d'établissement *" error={errors.establishmentType}>
                  <Select value={form.establishmentType} onValueChange={setSelect('establishmentType')}>
                    <SelectTrigger className={errors.establishmentType ? 'border-destructive' : ''}>
                      <SelectValue placeholder="Sélectionner le type" />
                    </SelectTrigger>
                    <SelectContent>
                      {ESTABLISHMENT_TYPE_OPTIONS.map((o) => (
                        <SelectItem key={o.value} value={o.value}>
                          {o.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FieldWrapper>
              </motion.div>

              <motion.div variants={fieldVariants} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FieldWrapper label="Capacité de détention *" error={errors.establishmentCapacity}>
                  <Select value={form.establishmentCapacity} onValueChange={setSelect('establishmentCapacity')}>
                    <SelectTrigger className={errors.establishmentCapacity ? 'border-destructive' : ''}>
                      <SelectValue placeholder="Sélectionner la capacité" />
                    </SelectTrigger>
                    <SelectContent>
                      {ESTABLISHMENT_CAPACITY_OPTIONS.map((o) => (
                        <SelectItem key={o.value} value={o.value}>
                          {o.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FieldWrapper>
                <FieldWrapper label="Contexte de détention" error={errors.detentionContext}>
                  <Input
                    placeholder="Ex: provisoire, condamné…"
                    value={form.detentionContext}
                    onChange={set('detentionContext')}
                  />
                </FieldWrapper>
              </motion.div>

              {/* Section: Mission */}
              <SectionLabel label="Caractérisation de la mission" />

              <motion.div variants={fieldVariants} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FieldWrapper label="Type de mission *" error={errors.missionType}>
                  <Select value={form.missionType} onValueChange={setSelect('missionType')}>
                    <SelectTrigger className={errors.missionType ? 'border-destructive' : ''}>
                      <SelectValue placeholder="Sélectionner le type" />
                    </SelectTrigger>
                    <SelectContent>
                      {DGAP_MISSION_TYPES.map((m) => (
                        <SelectItem key={m.value} value={m.value}>
                          {m.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FieldWrapper>
                <FieldWrapper label="Axe opérationnel *" error={errors.operationalAxis}>
                  <Select value={form.operationalAxis} onValueChange={setSelect('operationalAxis')}>
                    <SelectTrigger className={errors.operationalAxis ? 'border-destructive' : ''}>
                      <SelectValue placeholder="Sélectionner l'axe" />
                    </SelectTrigger>
                    <SelectContent>
                      {DGAP_OPERATIONAL_AXES.map((a) => (
                        <SelectItem key={a.value} value={a.value}>
                          {a.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FieldWrapper>
              </motion.div>

              {/* Section: Dates & infos */}
              <SectionLabel label="Période & informations complémentaires" />

              <motion.div variants={fieldVariants} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FieldWrapper label="Date de début *" error={errors.startDate}>
                  <Input
                    type="date"
                    value={form.startDate}
                    onChange={set('startDate')}
                    className={errors.startDate ? 'border-destructive' : ''}
                  />
                </FieldWrapper>
                <FieldWrapper label="Date de fin (prévue)" error={errors.endDate}>
                  <Input
                    type="date"
                    value={form.endDate}
                    onChange={set('endDate')}
                  />
                </FieldWrapper>
              </motion.div>

              <motion.div variants={fieldVariants} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FieldWrapper label="Client / commanditaire" error={errors.client}>
                  <Input
                    placeholder="Ex: DGAP / Direction régionale…"
                    value={form.client}
                    onChange={set('client')}
                  />
                </FieldWrapper>
                {isAdmin && (
                  <FieldWrapper label="Type de projet (admin)" error={errors.projectType}>
                    <Select value={form.projectType} onValueChange={(v) => setSelect('projectType')(v as 'CATI' | 'F2F')}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="CATI">CATI</SelectItem>
                        <SelectItem value="F2F">F2F</SelectItem>
                      </SelectContent>
                    </Select>
                  </FieldWrapper>
                )}
              </motion.div>

              <motion.div variants={fieldVariants}>
                <FieldWrapper label="Description / notes" error={errors.description}>
                  <Textarea
                    placeholder="Observations, contexte particulier, objectifs détaillés…"
                    value={form.description}
                    onChange={set('description')}
                    rows={3}
                  />
                </FieldWrapper>
              </motion.div>

              {/* Info note */}
              <motion.div variants={fieldVariants}>
                <div className="flex items-start gap-2 rounded-lg border border-primary/20 bg-primary/5 px-3 py-2.5 text-xs text-muted-foreground">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                  <span>
                    Les champs marqués <Badge variant="outline" className="text-[10px] px-1 py-0">*</Badge> sont
                    obligatoires. La mission sera créée avec le statut <strong>En attente de validation</strong> et
                    devra être approuvée par un responsable DGAP.
                  </span>
                </div>
              </motion.div>
            </motion.div>
          </AnimatePresence>
        </form>

        {/* Footer */}
        <div className="sticky bottom-0 bg-background border-t px-6 py-4 flex items-center justify-end gap-3">
          <Button type="button" variant="outline" onClick={onClose} disabled={isLoading}>
            Annuler
          </Button>
          <Button type="submit" onClick={handleSubmit} disabled={isLoading}>
            {isLoading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Save className="mr-2 h-4 w-4" />
            )}
            {isEdit ? 'Enregistrer les modifications' : 'Créer la mission'}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
};

/* ─── Helper sub-components ──────────────────────────────────── */
const SectionLabel = ({ label }: { label: string }) => (
  <div className="flex items-center gap-2">
    <div className="h-px flex-1 bg-border" />
    <span className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground whitespace-nowrap">
      {label}
    </span>
    <div className="h-px flex-1 bg-border" />
  </div>
);

interface FieldWrapperProps {
  label: string;
  error?: string;
  children: React.ReactNode;
}
const FieldWrapper = ({ label, error, children }: FieldWrapperProps) => (
  <div className="space-y-1.5">
    <Label className="text-sm font-medium">{label}</Label>
    {children}
    {error && (
      <p className="text-xs text-destructive">{error}</p>
    )}
  </div>
);

export default ProjectCreateEditModal;
