import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { Switch } from '@/components/ui/switch';
import { toast } from '@/components/ui/use-toast';
import { Plus, Trash2, ArrowLeft, ChevronsUpDown, X } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

import { projectService } from '@/services/api/projectService';
import userService from '@/services/api/userService';
import { AnimatePresence, motion } from 'framer-motion';
import { createNotificationsOnceForUsers } from '@/services/db/localDb';
import { useAuth } from '@/contexts/AuthContext';
import type { ColumnMapping, ColumnMappingItem, ColumnType, CreateProjectInput, ImportJob, Project } from '@/types/project';
import { createProjectSchema, columnTypeEnum } from '@/validation/project';
import QuotaTabs from '@/components/projects/QuotaTabs';
import DateRangePicker from '@/components/ui/date-range';
import { useProjectCreationStore, setInfo, setStepValidated, getProjectCreationState } from '@/store/projectCreationStore';
import {
  ADMIN_UI_ROLES,
  DGAP_CONTROL_ROLES,
  DRAP_LIST,
  DGAP_MISSION_TYPES,
  DGAP_OPERATIONAL_AXES,
  DGAP_PROJECT_LEAD_ROLES,
  DGAP_SUPERVISION_ROLES,
  ESTABLISHMENT_CAPACITY_OPTIONS,
  ESTABLISHMENT_EXAMPLES_BY_DRAP,
  ESTABLISHMENT_TYPE_OPTIONS,
  normalizeMissionType,
  normalizeOperationalAxis,
  type DrapCode,
} from '@/config/dgapReference';
import { formatRoleLabel } from '@/lib/roleLabels';

const chunkSizeDefault = 5 * 1024 * 1024; // 5 MB

type CreateMode = 'without-import' | 'with-import';

const guessType = (samples: any[]): ColumnType => {
  let hasNumber = false, hasDate = false, hasBool = false, hasString = false;
  for (const v of samples) {
    if (v === null || v === undefined || v === '') continue;
    if (typeof v === 'number') { hasNumber = true; continue; }
    if (typeof v === 'boolean') { hasBool = true; continue; }
    const s = String(v).trim();
    if (s === 'true' || s === 'false') { hasBool = true; continue; }
    if (!Number.isNaN(Number(s))) { hasNumber = true; continue; }
    const d = Date.parse(s);
    if (!Number.isNaN(d)) { hasDate = true; continue; }
    hasString = true;
  }
  if (hasString) return 'string';
  if (hasDate) return 'date';
  if (hasBool && !hasNumber) return 'boolean';
  if (hasNumber) return 'number';
  return 'string';
};

const ProjectCreateWizard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const isAdmin = ADMIN_UI_ROLES.includes(((user?.role) || '') as string);

  // Step state
  const [step, setStep] = useState<1|2|3|4|5>(1);
  const [mode, setMode] = useState<CreateMode>('with-import');
  const [project, setProject] = useState<Project | null>(null);

  // Upload state
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [paused, setPaused] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [progress, setProgress] = useState(0);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Preview / JSON rows
  const [rows, setRows] = useState<any[]>([]);
  const [columns, setColumns] = useState<string[]>([]);

  // Autosave / persistence
  const STORAGE_KEY = useMemo(() => `pcw_state_v1_${user?.id || 'anon'}`, [user?.id]);
  const saveTimer = useRef<any>(null);
  // scheduleSave is defined after state declarations to avoid TDZ issues

  // Restore persisted state on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const s = JSON.parse(raw);
      if (s.step) setStep(s.step);
      if (s.mode) setMode(s.mode);
      if (s.form) form.reset(s.form);
      if (Array.isArray(s.quotas)) setQuotas(s.quotas);
      if (Array.isArray(s.agenciesSelected)) setAgenciesSelected(s.agenciesSelected);
      if (typeof s.agenciesText === 'string') setAgenciesText(s.agenciesText);
      if (s.project) setProject(s.project);
      if (Array.isArray(s.columns)) setColumns(s.columns);
      if (s.mapping && Array.isArray(s.mapping.items)) setMapping(s.mapping);
      if (s.keyColumn !== undefined) setKeyColumn(s.keyColumn);
      if (typeof s.sessionId === 'string') setSessionId(s.sessionId);
      if (Array.isArray(s.rpExtraIds)) setRpExtraIds(s.rpExtraIds);
      if (Array.isArray(s.qcIds)) setQcIds(s.qcIds);
      if (Array.isArray(s.spvIds)) setSpvIds(s.spvIds);
      if (typeof s.legalBasis === 'string') setLegalBasis(s.legalBasis);
      if (typeof s.missionScope === 'string') setMissionScope(s.missionScope);
      if (typeof s.detentionContext === 'string') setDetentionContext(s.detentionContext);
      if (typeof s.referenceCode === 'string') setReferenceCode(s.referenceCode);
      if (typeof s.missionType === 'string') setMissionType(normalizeMissionType(s.missionType));
      if (typeof s.priority === 'string') setPriority(s.priority);
      if (typeof s.drap === 'string') setDrap(s.drap);
      if (typeof s.establishment === 'string') setEstablishment(s.establishment);
      if (typeof s.establishmentType === 'string') setEstablishmentType(s.establishmentType);
      if (typeof s.establishmentCapacity === 'string') setEstablishmentCapacity(s.establishmentCapacity);
      if (typeof s.operationalAxis === 'string') setOperationalAxis(normalizeOperationalAxis(s.operationalAxis));
    } catch {}
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Mapping state
  const [mapping, setMapping] = useState<ColumnMapping>({ items: [] });
  const [keyColumn, setKeyColumn] = useState<string | null>(null);
  const [colQuery, setColQuery] = useState<string>('');

  const setIdColumn = (col: string) => {
    setKeyColumn(col);
    setMapping(prev => ({
      items: prev.items.map(it => ({ ...it, isKey: it.source === col }))
    }));
  };

  const toggleQuotaFor = (col: string) => {
    setMapping(prev => {
      const current = prev.items.find(it => it.source === col);
      const willSelect = !current?.isQuotaVar;
      const items = prev.items.map(it => it.source === col
        ? { ...it, isQuotaVar: willSelect }
        : (willSelect ? { ...it, isQuotaVar: false } : it)
      );
      return { items };
    });
  };

  // Import job state
  const [job, setJob] = useState<ImportJob | null>(null);
  const [polling, setPolling] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Form step 1
  const form = useForm<CreateProjectInput>({
    resolver: zodResolver(createProjectSchema),
    defaultValues: {
      name: '', description: '', client: '', startDate: new Date().toISOString().slice(0,10), status: 'active', projectType: 'CATI', isPrivate: false,
    }
  });
  const [quotas, setQuotas] = useState<{ label: string; target: number | ''; socialGroup?: string; socialCategory?: string }[]>([]);
  const [agenciesText, setAgenciesText] = useState<string>('');
  const [agenciesSelected, setAgenciesSelected] = useState<string[]>([]);
  const [newClient, setNewClient] = useState<string>('');
  const [newAgency, setNewAgency] = useState<string>('');
  // Mission identifiers (DGAP)
  const [referenceCode, setReferenceCode] = useState<string>('');
  const [missionType, setMissionType] = useState<string>(() => DGAP_MISSION_TYPES[0].value);
  const [priority, setPriority] = useState<string>('normale');
  const [drap, setDrap] = useState<string>('');
  const [establishment, setEstablishment] = useState<string>('');
  const [establishmentType, setEstablishmentType] = useState<string>('');
  const [establishmentCapacity, setEstablishmentCapacity] = useState<string>('');
  // Roles (RP, QC, Superviseur)
  const [rpId, setRpId] = useState<string>('');
  const [qcId, setQcId] = useState<string>('');
  const [supervisorId, setSupervisorId] = useState<string>('');
  // Multi-select additions
  const [rpExtraIds, setRpExtraIds] = useState<string[]>([]);
  const [qcIds, setQcIds] = useState<string[]>([]);
  const [spvIds, setSpvIds] = useState<string[]>([]);
  // Institutional context for DGAP
  const [legalBasis, setLegalBasis] = useState('');
  const [missionScope, setMissionScope] = useState('');
  const [operationalAxis, setOperationalAxis] = useState(() => DGAP_OPERATIONAL_AXES[0].value);
  const [detentionContext, setDetentionContext] = useState('detention_provisoire');

  // Store-backed state (modular step 1)
  const storeQuotas = useProjectCreationStore(s => s.quotas);
  const stepValidatedMap = useProjectCreationStore(s => s.validatedSteps);
  const quotasTotal = useMemo(() => storeQuotas.reduce((sum, q) => sum + (Number(q.value) || 0), 0), [storeQuotas]);
  // Sync form info to store for persistence
  useEffect(() => {
    const sub = form.watch((v) => setInfo(v as any));
    return () => sub.unsubscribe();
  }, [form]);

  // Define scheduleSave here (after all dependent states) to avoid TDZ
  const scheduleSave = useCallback((payload?: any) => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      try {
        const data = payload ?? {
          step,
          mode,
          form: form.getValues(),
          quotas,
          agenciesText,
          agenciesSelected,
          project,
          columns,
          mapping,
          keyColumn,
          sessionId,
          rpExtraIds,
          qcIds,
          spvIds,
          legalBasis,
          missionScope,
          operationalAxis,
          detentionContext,
          referenceCode,
          missionType,
          priority,
          drap,
          establishment,
          establishmentType,
          establishmentCapacity,
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      } catch {}
    }, 250);
  }, [STORAGE_KEY, step, mode, quotas, agenciesText, agenciesSelected, project, columns, mapping, keyColumn, form, sessionId, rpExtraIds, qcIds, spvIds, legalBasis, missionScope, operationalAxis, detentionContext, referenceCode, missionType, priority, drap, establishment, establishmentType, establishmentCapacity]);

  // Catalogs
  const { data: clients } = useQuery({ queryKey: ['catalog-clients'], queryFn: () => projectService.getClients() });
  const { data: agenciesCatalog } = useQuery({ queryKey: ['catalog-agencies'], queryFn: () => projectService.getAgencies() });
  const { data: socialGroups } = useQuery({ queryKey: ['catalog-social-groups'], queryFn: () => projectService.getSocialGroups() });
  const { data: socialCategories } = useQuery({ queryKey: ['catalog-social-categories'], queryFn: () => projectService.getSocialCategories() });
  // Users by DGAP functional pools
  const { data: allUsers } = useQuery({
    queryKey: ['users-all-for-dgap-assignment'],
    queryFn: () => userService.getAssignableUsers(),
  });
  const activeUsers = useMemo(() => (allUsers || []).filter((u) => u.status === 'active'), [allUsers]);
  const rpUsers = useMemo(
    () => activeUsers.filter((u) => DGAP_PROJECT_LEAD_ROLES.includes(u.role as string)),
    [activeUsers]
  );
  const qcUsers = useMemo(
    () => activeUsers.filter((u) => DGAP_CONTROL_ROLES.includes(u.role as string)),
    [activeUsers]
  );
  const spvUsers = useMemo(
    () => activeUsers.filter((u) => DGAP_SUPERVISION_ROLES.includes(u.role as string)),
    [activeUsers]
  );

  // Define scheduleSave later (after quotas/agencies state) to avoid TDZ

  const onSubmitStep1 = async (data: CreateProjectInput) => {
    try {
      const roleNow = (user?.role || '') as string;
      const isAdminScope = ADMIN_UI_ROLES.includes(roleNow);
      // Validations additionnelles (description, dates, responsables, quotas)
      if (!data.description || !data.description.trim()) {
        toast({ title: 'Description requise', variant: 'destructive' });
        return;
      }
      if (!data.endDate || !data.endDate.trim()) {
        toast({ title: 'Date de fin requise', variant: 'destructive' });
        return;
      }
      const qcAll = Array.from(new Set([qcId, ...qcIds].filter(Boolean)));
      const spvAll = Array.from(new Set([supervisorId, ...spvIds].filter(Boolean)));
      if (!legalBasis.trim()) {
        toast({ title: 'Base juridique requise', description: 'Précisez le cadre juridique/réglementaire du projet.', variant: 'destructive' });
        return;
      }
      if (!missionScope.trim()) {
        toast({ title: 'Périmètre opérationnel requis', description: 'Décrivez le périmètre de mise en oeuvre.', variant: 'destructive' });
        return;
      }
      if (!drap) {
        toast({ title: 'DRAP requise', description: 'Sélectionnez la direction régionale concernée.', variant: 'destructive' });
        return;
      }
      if (!establishmentType) {
        toast({ title: 'Typologie requise', description: 'Précisez MA, MAC, MC ou camp pénal.', variant: 'destructive' });
        return;
      }
      if (!establishmentCapacity) {
        toast({ title: 'Capacité requise', description: 'Précisez le seuil de capacité (<100 ou >=100).', variant: 'destructive' });
        return;
      }
      if (!(rpId || supervisorId)) {
        toast({ title: 'Pilotage requis', description: 'Assignez au moins un pilote mission (direction/DRAP/établissement) ou un superviseur opérationnel.', variant: 'destructive' });
        return;
      }
      // Les quotas et le QC ne sont plus obligatoires à la création.
      // Construire les quotas initiaux si fournis.
      let quotasInitial: Record<string, number> | undefined = undefined;
      if (storeQuotas.length) {
        // Validation simple: ignorer les lignes vides; refuser nombres invalides
        const invalid = storeQuotas.some(q => (q.label?.trim() && (Number.isNaN(Number(q.value)) || Number(q.value) < 0)));
        if (invalid) {
          toast({ title: 'Quotas invalides', description: 'Veuillez renseigner un nombre positif pour chaque quota nommé.', variant: 'destructive' });
          return;
        }
        const entries = storeQuotas
          .filter(q => q.label.trim() && !Number.isNaN(Number(q.value)))
          .map(q => [q.label.trim(), Number(q.value)] as [string, number]);
        if (entries.length) quotasInitial = Object.fromEntries(entries);
      }
      // Agences (sélection multiple ou fallback champ texte)
      const agencies = (agenciesSelected && agenciesSelected.length > 0)
        ? agenciesSelected
        : agenciesText.split(',').map(s => s.trim()).filter(Boolean);

      // Quotas meta (avec groupe social / catégorie)
      let quotasMeta = undefined as CreateProjectInput['quotasMeta'];
      if (quotasInitial) {
        const entries = storeQuotas
          .filter(q => q.label.trim() && !Number.isNaN(Number(q.value)))
          .map(q => ({ label: q.label.trim(), target: Number(q.value), socialGroup: undefined, socialCategory: undefined }));
        if (entries.length) quotasMeta = entries;
      }

      const members = Array.from(new Set([...qcAll, ...spvAll, ...rpExtraIds]));
      const missionTypeLabel = DGAP_MISSION_TYPES.find((m) => m.value === missionType)?.label ?? missionType;
      const axisLabel = DGAP_OPERATIONAL_AXES.find((a) => a.value === operationalAxis)?.label ?? operationalAxis;
      const drapLabel = drap ? (DRAP_LIST.find((d) => d.code === drap)?.label ?? drap) : '';
      const estTypeLabel = establishmentType
        ? ESTABLISHMENT_TYPE_OPTIONS.find((e) => e.value === establishmentType)?.label
        : '';
      const capLabel = establishmentCapacity
        ? ESTABLISHMENT_CAPACITY_OPTIONS.find((c) => c.value === establishmentCapacity)?.label
        : '';
      const dgapContext = [
        '[CADRE_DGAP]',
        `Base juridique: ${legalBasis.trim()}`,
        `Type de mission: ${missionTypeLabel}`,
        `Axe opérationnel: ${axisLabel}`,
        `Contexte de détention: ${detentionContext}`,
        `Périmètre: ${missionScope.trim()}`,
        drapLabel && `DRAP: ${drapLabel}`,
        establishment.trim() && `Établissement (libellé): ${establishment.trim()}`,
        estTypeLabel && `Typologie d'établissement: ${estTypeLabel}`,
        capLabel && `Capacité: ${capLabel}`,
      ].filter(Boolean).join('\n');
      const enrichedDescription = [dgapContext, data.description || ''].filter(Boolean).join('\n\n');

      const payload: CreateProjectInput = {
        ...data,
        projectType: isAdminScope ? data.projectType : 'CATI',
        description: enrichedDescription,
        quotasInitial: quotasInitial || undefined,
        quotasMeta: quotasMeta || undefined,
        agencies,
        managerId: rpId || undefined,
        members,
        referenceCode: referenceCode.trim() || undefined,
        missionType: missionType || undefined,
        priority: priority || undefined,
        drap: drap.trim() || undefined,
        establishment: establishment.trim() || undefined,
        establishmentType: establishmentType || undefined,
        establishmentCapacity: establishmentCapacity || undefined,
        legalBasis: legalBasis.trim(),
        missionScope: missionScope.trim(),
        operationalAxis,
        detentionContext,
      };
      const created = await projectService.createProject(payload);
      setProject(created);
      toast({ title: 'Mission créée', description: `« ${created.name} »` });
      // Si non approuvé: notifier administrateur/maître et bloquer la suite tant qu'en attente
      if (!created.approved) {
        try {
          // notifier le compte maître par défaut
          createNotificationsOnceForUsers(['7702'], `project-approval-${created.id}`, 'Validation requise', `Le projet « ${created.name} » nécessite une approbation.`);
        } catch {}
        setStepValidated(1, true);
        scheduleSave();
        // Rediriger vers le détail du projet en lecture seule
        navigate(`/projects/${created.id}`);
        return;
      }
      // Notifications aux membres/manager si fournis
      try {
        const receivers = [created.managerId, ...(created.members || [])].filter(Boolean) as string[];
        if (receivers.length) {
          createNotificationsOnceForUsers(
            receivers.filter(r => r !== (user?.id || '')),
            `project-created-${created.id}`,
            'Nouvelle mission',
            `La mission « ${created.name} » a été créée.`
          );
        }
      } catch {}
      // Mark step 1 validated
      setStepValidated(1, true);

      if (mode === 'without-import') {
        navigate(`/projects/${created.id}`);
        return;
      }
      setStep(2);
      scheduleSave();
    } catch (e: any) {
      toast({ title: 'Erreur', description: e?.message || 'Création impossible', variant: 'destructive' });
    }
  };

  // Détection automatique des colonnes clés et variables de quotas
  const autoDetectMapping = () => {
    if (!columns.length) {
      toast({ title: 'Aucune colonne détectée', description: 'Importez un fichier d\'abord.', variant: 'destructive' });
      return;
    }
    const normalize = (s: string) => s.toLowerCase().replace(/\s+/g, '');
    const keyCandidates = columns.filter(c => /^(id|identifiant|no|numero|num|code)$/.test(normalize(c)));
    const newKey = keyCandidates[0] || columns[0];
    setKeyColumn(newKey);
    setMapping(prev => {
      const next = prev.items.map(it => {
        const name = normalize(it.source);
        const isQuotaVar = /(sexe|genre|sex|gender|region|wilaya|departement|dept|agecat|agetranche|agegrp)/.test(name);
        return { ...it, isQuotaVar } as ColumnMappingItem;
      });
      return { items: next };
    });
    toast({ title: 'Auto-détection appliquée', description: `ID unique: ${newKey}` });
  };

  // Steps metadata for visual stepper
  const stepsMeta = useMemo(() => ([
    { id: 1, label: 'Cadrage DGAP' },
    { id: 2, label: 'Source de données' },
    { id: 3, label: 'Contrôle de structure' },
    { id: 4, label: 'Validation & lancement' },
    { id: 5, label: 'Clôture' },
  ] as const), []);

  // Parse file locally for preview
  const parseForPreview = async (f: File) => {
    const ext = f.name.toLowerCase();
    if (ext.endsWith('.csv')) {
      const text = await f.text();
      const res = Papa.parse(text, { header: true, skipEmptyLines: true });
      const cols = res.meta.fields || [];
      setRows([]); // ne pas stocker de données, seulement les colonnes
      setColumns(cols);
      return;
    }
    if (ext.endsWith('.xlsx') || ext.endsWith('.xls')) {
      const buf = await f.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const range = XLSX.utils.decode_range(ws['!ref'] || 'A1:A1');
      const header: string[] = [];
      if (range) {
        const R = range.s.r; // first row
        for (let C = range.s.c; C <= range.e.c; C++) {
          const cell = ws[XLSX.utils.encode_cell({ r: R, c: C })];
          header.push(String(cell?.v ?? `col_${C+1}`));
        }
      }
      const cols = header;
      setRows([]); // ne pas stocker de données, seulement les colonnes
      setColumns(cols);
      return;
    }
    toast({ title: 'Format non supporté', description: 'CSV ou Excel uniquement', variant: 'destructive' });
  };

  // Télécharger un modèle CSV simple pour guider les non-initiés
  const downloadTemplate = () => {
    try {
      const csv = 'id,sexe,age,region\n1,Homme,35,Dakar\n2,Femme,28,Thiès\n';
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = 'modele_projet.csv'; a.click();
      URL.revokeObjectURL(url);
    } catch {}
  };

  // Build default mapping once columns known
  useEffect(() => {
    if (!columns.length) return;
    const items: ColumnMappingItem[] = columns.map((c) => ({
      source: c,
      target: c,
      type: 'string',
      isKey: false,
      isQuotaVar: false,
      ignore: false,
    }));
    setMapping({ items });
    setKeyColumn(null);
    scheduleSave();
  }, [columns]);

  const startUpload = async () => {
    if (!project || !file) return;
    setUploading(true); setPaused(false); setProgress(0);
    try {
      if (!project.approved) { toast({ title: 'Validation requise', description: 'Le projet doit être approuvé par un administrateur avant import.', variant: 'destructive' }); setUploading(false); return; }
      const sess = await projectService.startUpload(project.id, chunkSizeDefault);
      setSessionId(sess.id);
      await uploadChunks(sess.id, file);
      await projectService.completeUpload(sess.id);
      // Fetch columns from backend to avoid keeping any row data in UI
      try {
        const { columns: srvCols } = await projectService.getUploadedColumns(sess.id);
        setColumns(Array.isArray(srvCols) ? srvCols : []);
        setRows([]);
      } catch {}
      toast({ title: 'Upload terminé' });
      setStep(3);
      scheduleSave();
      setUploadError(null);
    } catch (e: any) {
      const msg = e?.message || 'Erreur durant l\'upload';
      setUploadError(msg);
      toast({ title: 'Upload échoué', description: msg, variant: 'destructive' });
    } finally {
      setUploading(false);
    }
  };

  const uploadChunks = async (sid: string, f: File) => {
    const total = f.size;
    let offset = 0;
    while (offset < total) {
      if (paused) { await new Promise(r => setTimeout(r, 200)); continue; }
      const end = Math.min(offset + chunkSizeDefault, total);
      const chunk = f.slice(offset, end);
      abortRef.current = new AbortController();
      let attempt = 0; let lastErr: any = null;
      while (attempt < 3) {
        try {
          await projectService.uploadChunk(sid, chunk);
          lastErr = null;
          break;
        } catch (e) {
          lastErr = e;
          attempt++;
          await new Promise(r => setTimeout(r, 300 * Math.pow(2, attempt)));
        }
      }
      if (lastErr) throw lastErr;
      offset = end;
      setProgress(Math.round((offset / total) * 100));
    }
  };

  const togglePause = () => setPaused(p => !p);

  const updateMappingItem = (idx: number, patch: Partial<ColumnMappingItem>) => {
    setMapping(prev => {
      const next = [...prev.items];
      next[idx] = { ...next[idx], ...patch } as ColumnMappingItem;
      return { items: next };
    });
  };

  const onNextMapping = () => {
    if (!mapping.items.length) { toast({ title: 'Mapping requis', variant: 'destructive' }); return; }
    if (!keyColumn) { toast({ title: 'Colonne ID unique requise', variant: 'destructive' }); return; }
    // Unicité des cibles
    const seen = new Set<string>();
    for (const it of mapping.items) {
      if (it.ignore) continue;
      const tgt = String(it.target || it.source || '').trim();
      if (!tgt) continue;
      if (seen.has(tgt)) {
        toast({ title: 'Conflit de mapping', description: `La colonne « ${tgt} » est mappée plusieurs fois.`, variant: 'destructive' });
        return;
      }
      seen.add(tgt);
    }
    if (!window.confirm('Confirmer le mapping des colonnes sélectionnées ?')) return;
    setStep(4);
  };

  // Import
  const startImport = async () => {
    if (!project) return;
    try {
      const useUpload = !!sessionId; // si upload fait, on prend la source upload; sinon JSON
      let payload: any = undefined;
      if (!useUpload) {
        // Normaliser les données en appliquant les renommages (target)
        const normalizedRows = rows.map((r) => {
          const out: Record<string, any> = {};
          for (const it of mapping.items.filter(it => !it.ignore)) {
            const key = it.target || it.source;
            out[key] = r[it.source];
          }
          return out;
        });

        // Construire un résumé de quotas simple par variables marquées
        const quotaVars = mapping.items.filter(it => it.isQuotaVar).map(it => it.target || it.source);
        const quotaSummary: Record<string, Record<string, number>> = {};
        for (const q of quotaVars) {
          const counts: Record<string, number> = {};
          for (const r of normalizedRows) {
            const v = String(r[q] ?? '').trim();
            counts[v] = (counts[v] || 0) + 1;
          }
          quotaSummary[q] = counts;
        }
        payload = { rows: normalizedRows, quotaSummary };
      }
      const res = await projectService.startImport(project.id, mapping, useUpload ? 'upload' : 'json', payload);
      setJob(res);
      setPolling(true);
    } catch (e: any) {
      toast({ title: 'Import impossible', description: e?.message || 'Erreur', variant: 'destructive' });
    }
  };

  useEffect(() => {
    let timer: any;
    const poll = async () => {
      if (!job) return;
      try {
        const j = await projectService.getImportStatus(job.id);
        setJob(j);
        if (['completed','failed','canceled'].includes(j.status)) {
          setPolling(false);
          if (j.status === 'completed') {
            toast({ title: 'Import terminé' });
            try {
              if (project) {
                const receivers = [project.managerId, ...(project.members || [])].filter(Boolean) as string[];
                if (receivers.length) {
                  createNotificationsOnceForUsers(
                    receivers.filter(r => r !== (user?.id || '')),
                    `import-completed-${project.id}`,
                    'Import terminé',
                    `L'import du projet « ${project.name} » est terminé.`
                  );
                }
              }
            } catch {}
            setStep(5);
          } else if (j.status === 'failed') {
            toast({ title: 'Import échoué', variant: 'destructive' });
          }
          return;
        }
      } catch {}
      timer = setTimeout(poll, 2000);
    };
    if (polling) { poll(); }
    return () => { if (timer) clearTimeout(timer); };
  }, [polling, job?.id]);

  const cancelImport = async () => { if (job) setJob(await projectService.cancelImport(job.id)); };
  const retryImport = async () => { if (job) setJob(await projectService.retryImport(job.id)); setPolling(true); };

  // Drag & drop / sélection fichier
  const MAX_SIZE = 3 * 1024 * 1024 * 1024; // 3 Go
  const handleFiles = async (list: FileList | null) => {
    if (!list || !list.length) return;
    const f = list[0];
    if (!(f.name.toLowerCase().endsWith('.csv') || f.name.toLowerCase().endsWith('.xlsx') || f.name.toLowerCase().endsWith('.xls'))) {
      toast({ title: 'Format non supporté', description: 'Sélectionnez un fichier CSV ou Excel', variant: 'destructive' });
      return;
    }
    if (f.size === 0) {
      toast({ title: 'Fichier vide', description: 'Le fichier sélectionné est vide.', variant: 'destructive' });
      return;
    }
    if (f.size > MAX_SIZE) {
      toast({ title: 'Fichier trop volumineux', description: 'Taille max 3 Go', variant: 'destructive' });
      return;
    }
    setFile(f);
    // Ne pas parser côté UI. Les colonnes seront récupérées depuis le backend après upload.
    setColumns([]);
    setRows([]);
    scheduleSave();
  };

  const onDragOver = (e: any) => { e.preventDefault(); setIsDragging(true); };
  const onDragLeave = (e: any) => { e.preventDefault(); setIsDragging(false); };
  const onDrop = async (e: any) => {
    e.preventDefault();
    setIsDragging(false);
    await handleFiles(e.dataTransfer.files);
  };

  // Progress & top navigation helpers
  const stepCount = stepsMeta.length;
  const progressPercent = Math.round(((stepsMeta.findIndex(s => s.id === step) + 1) / stepCount) * 100);
  const goPrev = () => setStep((s) => Math.max(1, (s as number) - 1) as any);
  const goNext = () => {
    if (step === 1) {
      form.handleSubmit(onSubmitStep1)();
      return;
    }
    if (step === 2) { if (columns.length) setStep(3); return; }
    if (step === 3) { onNextMapping(); return; }
  };
  const canContinue = useMemo(() => {
    if (step === 1) {
      const v = form.getValues();
      const hasPilot = !!(rpId || supervisorId);
      return !!(
        v.name &&
        v.startDate &&
        v.endDate &&
        drap &&
        establishmentType &&
        establishmentCapacity &&
        legalBasis.trim() &&
        missionScope.trim() &&
        hasPilot
      );
    }
    if (step === 2) return columns.length > 0;
    if (step === 3) return !!keyColumn && mapping.items.length > 0;
    return false;
  }, [step, form, columns.length, keyColumn, mapping.items.length, rpId, supervisorId, legalBasis, missionScope, drap, establishmentType, establishmentCapacity]);

  // Persist on key state changes (lightweight)
  useEffect(() => { scheduleSave(); }, [scheduleSave, step, mode, keyColumn, columns.length, mapping.items.length, quotas.length, agenciesSelected.length, agenciesText, project?.id]);
  useEffect(() => { const sub = form.watch(() => scheduleSave()); return () => sub.unsubscribe(); }, [form, scheduleSave]);

  // Debounced backend sync of quotasInitial/quotasMeta when quotas change
  const quotasSyncTimer = useRef<any>(null);
  useEffect(() => {
    if (!project?.id) return;
    if (quotasSyncTimer.current) clearTimeout(quotasSyncTimer.current);
    quotasSyncTimer.current = setTimeout(async () => {
      try {
        let quotasInitial: Record<string, number> | undefined = undefined;
        let quotasMeta: CreateProjectInput['quotasMeta'] | undefined = undefined;
        const qts = storeQuotas;
        if (qts.length) {
          const valid = qts
            .filter(q => String(q.label || '').trim() && q.value !== undefined && !Number.isNaN(Number(q.value)) && Number(q.value) >= 0);
          if (valid.length) {
            quotasInitial = Object.fromEntries(valid.map(q => [String(q.label).trim(), Number(q.value)] as [string, number]));
            quotasMeta = valid.map(q => ({ label: String(q.label).trim(), target: Number(q.value), socialGroup: undefined, socialCategory: undefined }));
          }
        }
        await projectService.updateProject(project.id, { quotasInitial, quotasMeta });
      } catch {}
    }, 400);
    return () => { if (quotasSyncTimer.current) clearTimeout(quotasSyncTimer.current); };
  }, [project?.id, storeQuotas]);

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
        className="rounded-xl border bg-gradient-to-r from-primary/10 via-background to-primary/5 p-4"
      >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button variant="ghost" onClick={() => { if (window.history.length > 1) navigate(-1); else navigate('/projects'); }}>
            <ArrowLeft className="h-4 w-4 mr-1" /> Précédent
          </Button>
          <h1 className="text-2xl font-bold">Nouvelle mission</h1>
        </div>
        <div className="flex items-center gap-3">
          <div className="hidden sm:block text-sm text-muted-foreground">Étape {step} / {stepCount}</div>
          <div className="w-24 sm:w-40">
            <Progress value={progressPercent} className="h-2" />
          </div>
          {step > 1 && (
            <Button variant="outline" onClick={goPrev} data-testid="top-prev">Retour</Button>
          )}
          {step < 5 && (
            <Button onClick={goNext} disabled={!canContinue} data-testid="top-next">Continuer</Button>
          )}
        </div>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        Parcours guidé DGAP: cadrage institutionnel, structuration des données, validation et mise en production.
      </p>
      </motion.div>

      {/* Stepper */}
      <div className="flex items-center gap-2 sm:gap-3 overflow-x-auto pb-1">
        {stepsMeta.map((s, idx) => {
          const active = step === s.id;
          const done = step > s.id;
          return (
            <div key={s.id} className="flex items-center gap-2">
              <div className={`flex items-center gap-2 ${idx > 0 ? 'before:content-["" ] before:block before:h-[2px] before:w-8 before:bg-muted/70' : ''}`}>
                <div className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-medium border ${active ? 'bg-primary text-primary-foreground border-primary' : done ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-muted text-foreground/80 border-muted-foreground/30'}`}>{s.id}</div>
                <span className={`text-xs sm:text-sm whitespace-nowrap ${active ? 'font-semibold' : 'text-muted-foreground'}`}>
                  {s.label}
                  {stepValidatedMap[s.id as number] && <span className="ml-1 text-emerald-500">✓</span>}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
      {step === 1 && (
        <motion.div key="step1" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
        <Card>
          <CardHeader>
            <CardTitle>Fiche de mission DGAP</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-3 items-center">
              <Label>Mode de création</Label>
              <Select value={mode} onValueChange={(v) => setMode(v as CreateMode)}>
                <SelectTrigger className="w-64" data-testid="pcw-mode"><SelectValue placeholder="Choisir un mode" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="with-import">Créer la mission et importer la base nominative</SelectItem>
                  <SelectItem value="without-import">Créer la mission sans import (saisie cadrage uniquement)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <p className="text-xs text-muted-foreground -mt-2">Utilisez l'import immédiat si la base de travail est prête (CSV/Excel). Sinon, enregistrez d'abord le cadrage institutionnel, puis importez ultérieurement.</p>
            <form className="space-y-4" onSubmit={form.handleSubmit(onSubmitStep1)}>
              <div className="rounded-lg border bg-muted/30 p-3 space-y-3">
                <p className="text-sm font-medium">Cadre institutionnel DGAP</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <div>
                    <Label>Référence administrative de mission</Label>
                    <Input
                      value={referenceCode}
                      onChange={(e) => setReferenceCode(e.target.value)}
                      placeholder="Ex: DGAP/DRAP-DKR/MIS-2026-0007"
                    />
                    <p className="text-xs text-muted-foreground mt-1">Recommandé pour la traçabilité des notes de service et comptes rendus.</p>
                  </div>
                  <div>
                    <Label>Type de mission</Label>
                    <Select value={missionType} onValueChange={setMissionType}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {DGAP_MISSION_TYPES.map((m) => (
                          <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Niveau de priorité opérationnelle</Label>
                    <Select value={priority} onValueChange={setPriority}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="basse">Planifiée (routine)</SelectItem>
                        <SelectItem value="normale">Normale (programmée)</SelectItem>
                        <SelectItem value="haute">Sensible (suivi renforcé)</SelectItem>
                        <SelectItem value="urgente">Urgente (traitement immédiat)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <Label>DRAP (direction régionale)</Label>
                    <Select value={drap || '__none'} onValueChange={(v) => setDrap(v === '__none' ? '' : v)}>
                      <SelectTrigger><SelectValue placeholder="Sélectionner une DRAP" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none">— Non renseigné —</SelectItem>
                        {DRAP_LIST.map((d) => (
                          <SelectItem key={d.code} value={d.code}>{d.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground mt-1">Les 6 DRAP officielles (répartition nationale).</p>
                  </div>
                  <div>
                    <Label>Établissement (libellé)</Label>
                    <Input
                      value={establishment}
                      onChange={(e) => setEstablishment(e.target.value)}
                      placeholder="Ex: MAC de Rufisque, camp pénal de …"
                    />
                    {drap && ESTABLISHMENT_EXAMPLES_BY_DRAP[drap as DrapCode]?.length ? (
                      <p className="text-xs text-muted-foreground mt-1">
                        Exemples: {ESTABLISHMENT_EXAMPLES_BY_DRAP[drap as DrapCode].slice(0, 4).join(' · ')}
                      </p>
                    ) : null}
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <Label>Typologie d&apos;établissement</Label>
                    <Select value={establishmentType || '__none'} onValueChange={(v) => setEstablishmentType(v === '__none' ? '' : v)}>
                      <SelectTrigger><SelectValue placeholder="MA, MAC, MC, camp pénal…" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none">— Non renseigné —</SelectItem>
                        {ESTABLISHMENT_TYPE_OPTIONS.map((e) => (
                          <SelectItem key={e.value} value={e.value}>{e.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Capacité (effectif détenus)</Label>
                    <Select value={establishmentCapacity || '__none'} onValueChange={(v) => setEstablishmentCapacity(v === '__none' ? '' : v)}>
                      <SelectTrigger><SelectValue placeholder="Seuil organisationnel" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none">— Non renseigné —</SelectItem>
                        {ESTABLISHMENT_CAPACITY_OPTIONS.map((c) => (
                          <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <Label>Base juridique / réglementaire *</Label>
                    <Input
                      value={legalBasis}
                      onChange={(e) => setLegalBasis(e.target.value)}
                      placeholder="Ex: décision judiciaire, note de service, arrêté..."
                    />
                  </div>
                  <div>
                    <Label>Axe opérationnel</Label>
                    <Select value={operationalAxis} onValueChange={setOperationalAxis}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {DGAP_OPERATIONAL_AXES.map((a) => (
                          <SelectItem key={a.value} value={a.value}>{a.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground mt-1">Aligné sur les directions centrales et missions DGAP.</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <Label>Régime de détention concerné</Label>
                    <Select value={detentionContext} onValueChange={setDetentionContext}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="detention_provisoire">Détention provisoire</SelectItem>
                        <SelectItem value="peine_definitive">Peine définitive</SelectItem>
                        <SelectItem value="mixte">Mixte (provisoire et condamnés)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Périmètre opérationnel DGAP *</Label>
                    <Input
                      value={missionScope}
                      onChange={(e) => setMissionScope(e.target.value)}
                      placeholder="Ex: DRAP concernée, établissements ciblés, effectif, période, livrables attendus..."
                    />
                  </div>
                </div>
              </div>

              <div>
                <Label htmlFor="name">Intitulé de la mission *</Label>
                <Input id="name" data-testid="pcw-name" {...form.register('name')} />
                {form.formState.errors.name && (<p className="text-sm text-red-600">{form.formState.errors.name.message as any}</p>)}
              </div>
              <div>
                <Label htmlFor="description">Objet / consignes</Label>
                <Textarea id="description" data-testid="pcw-description" rows={3} {...form.register('description')} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="client">Direction / service commanditaire</Label>
                  <Select value={(form.watch('client') || '__pick__') as any} onValueChange={(v) => form.setValue('client', v === '__pick__' ? '' : v)}>
                    <SelectTrigger><SelectValue placeholder="Sélectionner un commanditaire interne" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__pick__" disabled>— Sélectionner —</SelectItem>
                      {(clients || []).map(c => (
                        <SelectItem key={c} value={c}>{c}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground mt-1">Liste institutionnelle interne (DGAP, directions centrales, DRAP).</p>
                  {isAdmin && (
                    <div className="mt-2 flex items-center gap-2">
                      <Input placeholder="Ajouter un commanditaire interne" value={newClient} onChange={(e) => setNewClient(e.target.value)} />
                      <Button type="button" variant="outline" onClick={async () => {
                        const name = newClient.trim(); if (!name) return;
                        try {
                          const res = await projectService.addClient(name);
                          await queryClient.invalidateQueries({ queryKey: ['catalog-clients'] });
                          form.setValue('client', res.value);
                          setNewClient('');
                          toast({ title: 'Client ajouté', description: res.value });
                        } catch (e: any) { toast({ title: 'Ajout impossible', description: e?.message || 'Erreur', variant: 'destructive' }); }
                      }}>Ajouter</Button>
                    </div>
                  )}
                </div>
                <div>
                  <Label htmlFor="status">Statut initial de mission</Label>
                  <Select defaultValue={form.getValues('status')} onValueChange={(v) => form.setValue('status', v as any)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">En préparation / actif</SelectItem>
                      <SelectItem value="on_hold">Suspendu temporairement</SelectItem>
                      <SelectItem value="archived">Classé / archivé</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="projectType">Modalité de collecte</Label>
                  <Select
                    value={(form.watch('projectType') || 'CATI') as any}
                    onValueChange={(v) => form.setValue('projectType', v as any)}
                    disabled={!isAdmin}
                  >
                    <SelectTrigger><SelectValue placeholder="Choisir une modalité" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="CATI">CATI</SelectItem>
                      <SelectItem value="F2F">Terrain (Face to Face)</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground mt-1">
                    En contexte DGAP interne, la modalité est verrouillée sur CATI pour les profils hors administration centrale.
                  </p>
                </div>
              </div>

              {/* Responsables */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <Label>Pilote mission (DGAP/DRAP/Établissement)</Label>
                  <Select value={(rpId || '__pick__') as any} onValueChange={(v) => setRpId(v === '__pick__' ? '' : v)}>
                    <SelectTrigger><SelectValue placeholder="Choisir un pilote" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__pick__" disabled>— Choisir —</SelectItem>
                      {(rpUsers || []).map(u => (
                        <SelectItem key={u.id} value={u.id}>{u.fullName} ({formatRoleLabel(u.role)})</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <div className="mt-2">
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" className="w-full justify-between">Pilotes supplémentaires (optionnel)<ChevronsUpDown className="h-4 w-4 opacity-60" /></Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-72 p-2">
                        <div className="max-h-64 overflow-auto space-y-1">
                          {(rpUsers || []).map(u => {
                            const checked = rpExtraIds.includes(u.id);
                            return (
                              <label key={u.id} className="flex items-center gap-2 text-sm">
                                <Checkbox checked={checked} onCheckedChange={(v) => setRpExtraIds(prev => v ? Array.from(new Set([...prev, u.id])) : prev.filter(x => x !== u.id))} />
                                {u.fullName} ({formatRoleLabel(u.role)})
                              </label>
                            );
                          })}
                        </div>
                      </PopoverContent>
                    </Popover>
                    {!!rpExtraIds.length && (
                      <div className="mt-2 flex flex-wrap gap-1">{rpExtraIds.map(id => (<Badge key={id} variant="secondary">{id}</Badge>))}</div>
                    )}
                  </div>
                </div>
                <div>
                  <Label>Contrôle / inspection</Label>
                  <Select value={(qcId || '__pick__') as any} onValueChange={(v) => setQcId(v === '__pick__' ? '' : v)}>
                    <SelectTrigger><SelectValue placeholder="Choisir contrôle" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__pick__" disabled>— Choisir —</SelectItem>
                      {(qcUsers || []).map(u => (
                        <SelectItem key={u.id} value={u.id}>{u.fullName} ({formatRoleLabel(u.role)})</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <div className="mt-2">
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" className="w-full justify-between">Ajouter d'autres contrôleurs<ChevronsUpDown className="h-4 w-4 opacity-60" /></Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-72 p-2">
                        <div className="max-h-64 overflow-auto space-y-1">
                          {(qcUsers || []).map(u => {
                            const base = qcId;
                            const checked = qcIds.includes(u.id) || u.id === base;
                            return (
                              <label key={u.id} className="flex items-center gap-2 text-sm">
                                <Checkbox disabled={u.id === base} checked={checked} onCheckedChange={(v) => setQcIds(prev => v ? Array.from(new Set([...prev, u.id])) : prev.filter(x => x !== u.id))} />
                                {u.fullName} ({formatRoleLabel(u.role)})
                              </label>
                            );
                          })}
                        </div>
                      </PopoverContent>
                    </Popover>
                    {!!qcIds.length && (
                      <div className="mt-2 flex flex-wrap gap-1">{qcIds.map(id => (<Badge key={id} variant="secondary">{id}</Badge>))}</div>
                    )}
                  </div>
                </div>
                <div>
                  <Label>Supervision opérationnelle</Label>
                  <Select value={(supervisorId || '__pick__') as any} onValueChange={(v) => setSupervisorId(v === '__pick__' ? '' : v)}>
                    <SelectTrigger><SelectValue placeholder="Choisir supervision" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__pick__" disabled>— Choisir —</SelectItem>
                      {(spvUsers || []).map(u => (
                        <SelectItem key={u.id} value={u.id}>{u.fullName} ({formatRoleLabel(u.role)})</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <div className="mt-2">
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" className="w-full justify-between">Ajouter d'autres profils supervision<ChevronsUpDown className="h-4 w-4 opacity-60" /></Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-72 p-2">
                        <div className="max-h-64 overflow-auto space-y-1">
                          {(spvUsers || []).map(u => {
                            const base = supervisorId;
                            const checked = spvIds.includes(u.id) || u.id === base;
                            return (
                              <label key={u.id} className="flex items-center gap-2 text-sm">
                                <Checkbox disabled={u.id === base} checked={checked} onCheckedChange={(v) => setSpvIds(prev => v ? Array.from(new Set([...prev, u.id])) : prev.filter(x => x !== u.id))} />
                                {u.fullName} ({formatRoleLabel(u.role)})
                              </label>
                            );
                          })}
                        </div>
                      </PopoverContent>
                    </Popover>
                    {!!spvIds.length && (
                      <div className="mt-2 flex flex-wrap gap-1">{spvIds.map(id => (<Badge key={id} variant="secondary">{id}</Badge>))}</div>
                    )}
                  </div>
                </div>
              </div>
              <div>
                <Label htmlFor="agencies">Structures / unités concernées</Label>
                <div className="flex flex-wrap gap-2">
                  {agenciesSelected.map(a => (
                    <Badge key={a} variant="secondary">{a}</Badge>
                  ))}
                </div>
                <div className="mt-2">
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" type="button" className="w-full justify-between">
                        {agenciesSelected.length ? `${agenciesSelected.length} sélectionnée(s)` : 'Sélectionner des structures'}
                        <ChevronsUpDown className="h-4 w-4 opacity-60" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-72 p-2">
                      <div className="max-h-64 overflow-auto space-y-1">
                        {(agenciesCatalog || []).map(a => {
                          const checked = agenciesSelected.includes(a);
                          return (
                            <label key={a} className="flex items-center gap-2 text-sm">
                              <Checkbox checked={checked} onCheckedChange={(v) => {
                                setAgenciesSelected(prev => v ? Array.from(new Set([...prev, a])) : prev.filter(x => x !== a));
                              }} />
                              {a}
                            </label>
                          );
                        })}
                      </div>
                      <div className="flex justify-between pt-2">
                        <Button type="button" variant="ghost" size="sm" onClick={() => setAgenciesSelected(agenciesCatalog || [])}>Tout sélectionner</Button>
                        <Button type="button" variant="ghost" size="sm" onClick={() => setAgenciesSelected([])}>Effacer</Button>
                      </div>
                    </PopoverContent>
                  </Popover>
                </div>
                <div className="mt-2">
                  {isAdmin && (
                    <>
                      <Input id="agencies" value={agenciesText} onChange={(e) => setAgenciesText(e.target.value)} placeholder="Saisie libre (facultatif) : service, brigade, unité..." />
                      <p className="text-xs text-muted-foreground mt-1">Saisissez manuellement si la structure interne n'apparaît pas dans la liste.</p>
                    </>
                  )}
                </div>
                <div className="mt-2 flex items-center gap-2">
                  {isAdmin && (
                    <>
                      <Input placeholder="Ajouter une structure interne" value={newAgency} onChange={(e) => setNewAgency(e.target.value)} />
                      <Button type="button" variant="outline" onClick={async () => {
                        const name = newAgency.trim(); if (!name) return;
                        try {
                          const res = await projectService.addAgency(name);
                          await queryClient.invalidateQueries({ queryKey: ['catalog-agencies'] });
                          setAgenciesSelected(prev => Array.from(new Set([...prev, res.value])));
                          setNewAgency('');
                          toast({ title: 'Agence ajoutée', description: res.value });
                        } catch (e: any) { toast({ title: 'Ajout impossible', description: e?.message || 'Erreur', variant: 'destructive' }); }
                      }}>Ajouter</Button>
                    </>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">Ces structures servent au filtrage et au suivi des indicateurs opérationnels.</p>
              </div>
              <div className="flex items-center gap-3">
                <Switch checked={!!form.watch('isPrivate')} onCheckedChange={(v) => form.setValue('isPrivate', v)} id="isPrivate" />
                <Label htmlFor="isPrivate">Diffusion restreinte (accès limité)</Label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="startDate">Date de lancement *</Label>
                  <Input id="startDate" type="date" data-testid="pcw-start-date" {...form.register('startDate')} />
                </div>
                <div>
                  <Label htmlFor="endDate">Date de clôture prévisionnelle</Label>
                  <Input id="endDate" type="date" data-testid="pcw-end-date" {...form.register('endDate')} />
                </div>
              </div>
              {/* Quotas par catégories */}
              <div className="space-y-2">
                <Label>Cibles opérationnelles initiales</Label>
                <QuotaTabs />
                <div className="pt-2 text-sm">
                  <span className="text-muted-foreground">Total des quotas:</span>{' '}
                  <span className="font-medium">{quotasTotal}</span>
                </div>
              </div>
              <div className="flex gap-2">
                <Button type="submit" data-testid="pcw-continue-step1">{mode === 'with-import' ? 'Continuer' : 'Créer'}</Button>
                {mode === 'with-import' && (
                  <Button type="button" variant="outline" onClick={() => setStep(2)} data-testid="pcw-importer-base">Importer une base</Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>
        </motion.div>
      )}

      {step === 2 && (
        <motion.div key="step2" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
        <Card>
          <CardHeader><CardTitle>Import de base opérationnelle (CSV/Excel)</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            {/* Drag-and-drop zone */}
            <div
              onDragOver={onDragOver}
              onDragLeave={onDragLeave}
              onDrop={onDrop}
              className={`rounded-lg border-2 border-dashed p-6 text-center transition-colors ${isDragging ? 'border-primary bg-primary/5' : 'border-muted-foreground/30 hover:bg-muted/30'}`}
            >
              <div className="text-sm mb-2">Glissez-déposez la base mission (CSV/Excel) ici</div>
              <div className="text-xs text-muted-foreground">ou sélectionnez un fichier depuis votre poste</div>
              <div className="text-xs text-muted-foreground mt-3">Formats acceptés : .csv, .xlsx, .xls • Taille maximale : 3 Go</div>
              <div className="text-xs text-muted-foreground">Conformité confidentialité : seules les en-têtes sont analysées côté interface (pas les données).</div>
              {file && (
                <div className="mt-3 text-xs text-foreground/90">Sélectionné: <span className="font-medium">{file.name}</span> ({Math.round(file.size/1024)} ko)</div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" type="button" onClick={downloadTemplate}>Télécharger un modèle DGAP CSV</Button>
              <span className="text-xs text-muted-foreground">Exemple minimal de structure : id, sexe, age, region</span>
            </div>

            <Input type="file" accept=".csv,.xlsx,.xls" data-testid="pcw-file-input" onChange={async (e) => {
              await handleFiles(e.target.files);
            }} />
            {file && (
              <div className="space-y-2">
                <div className="flex gap-2">
                  <Button onClick={startUpload} disabled={uploading} data-testid="pcw-start-upload">Démarrer l'upload</Button>
                  <Button variant="outline" onClick={togglePause} disabled={!uploading} data-testid="pcw-toggle-pause">{paused ? 'Reprendre' : 'Pause'}</Button>
                  <Button variant="ghost" onClick={() => { setFile(null); setProgress(0); setSessionId(null); setColumns([]); setRows([]); setUploadError(null); }} data-testid="pcw-reset-upload">Réinitialiser</Button>
                </div>
                <Progress value={progress} className="h-2" data-testid="pcw-progress" />
                <div className="text-xs text-muted-foreground" data-testid="pcw-progress-text">{progress}%</div>
                {uploadError && (
                  <div className="text-xs text-red-600">{uploadError} — vous pouvez réessayer.</div>
                )}
              </div>
            )}
            {!!columns.length && (
              <div className="border rounded-lg p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-sm font-medium">Colonnes détectées ({columns.length})</div>
                  <div className="hidden sm:block text-xs text-muted-foreground">Prévisualisation: seules les entêtes sont listées (pas de lignes).</div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-2">
                  {columns.map(c => (
                    <div key={c} className="group relative rounded-xl border bg-gradient-to-br from-muted/70 to-muted p-2 text-xs shadow-sm hover:shadow transition flex items-center min-h-[42px]">
                      <span className="truncate pr-6">{c}</span>
                      <span className="absolute right-2 top-1.5 text-[10px] text-muted-foreground">col</span>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">Astuce: la sélection de l'ID et des variables de quotas se fait à l'étape « Mapping » via la grille interactive.</p>
              </div>
            )}
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setStep(1)} data-testid="pcw-back-step2">Retour</Button>
              <Button onClick={() => setStep(3)} disabled={!columns.length} data-testid="pcw-continue-step2">Continuer</Button>
            </div>
          </CardContent>
        </Card>
        </motion.div>
      )}

      {step === 3 && (
        <motion.div key="step3" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
        <Card>
          <CardHeader><CardTitle>Correspondance des colonnes (cadrage données)</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            {/* Puzzle-like grid for quick selection */}
            {!!columns.length && (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-sm font-medium">Grille de variables importées</div>
                  <div className="flex items-center gap-2">
                    <Input placeholder="Rechercher une variable" value={colQuery} onChange={(e) => setColQuery(e.target.value)} className="h-8 w-56" />
                  </div>
                </div>
                <TooltipProvider delayDuration={150}>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-2">
                    {columns.filter(c => !colQuery || c.toLowerCase().includes(colQuery.toLowerCase())).map((c) => {
                      const isKey = keyColumn === c;
                      const it = mapping.items.find(it => it.source === c);
                      const isQuota = !!it?.isQuotaVar;
                      return (
                        <div
                          key={c}
                          className={`relative rounded-2xl border p-2 pr-9 cursor-pointer select-none shadow-sm hover:shadow transition group min-h-[50px] ${isQuota ? 'bg-emerald-50 border-emerald-200' : 'bg-muted/40 border-muted-foreground/30'}`}
                          onClick={() => toggleQuotaFor(c)}
                          onDoubleClick={() => toggleQuotaFor(c)}
                          title={isQuota ? 'Cliquer pour retirer de variables de quotas' : 'Cliquer pour marquer comme variable de quotas'}
                        >
                          <div className="text-xs font-medium truncate">{c}</div>
                          <div className="mt-1 flex items-center gap-1">
                            {isQuota && (<span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-600 text-white">Quota</span>)}
                            {isKey && (<span className="text-[10px] px-1.5 py-0.5 rounded-full bg-primary text-primary-foreground">ID</span>)}
                          </div>
                          <div className="absolute right-1.5 top-1.5 flex gap-1 opacity-100">
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button type="button" size="sm" variant={isKey ? 'default' : 'outline'} className="h-6 px-2 rounded-full" onClick={(e) => { e.stopPropagation(); setIdColumn(c); }}>
                                  ID
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>Définir comme identifiant unique</TooltipContent>
                            </Tooltip>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button type="button" size="sm" variant={isQuota ? 'default' : 'outline'} className="h-6 px-2 rounded-full" onClick={(e) => { e.stopPropagation(); toggleQuotaFor(c); }}>
                                  Quota
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>Basculer en variable de quotas</TooltipContent>
                            </Tooltip>
                            {isQuota && (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button type="button" size="sm" variant="ghost" className="h-6 px-2 rounded-full" onClick={(e) => { e.stopPropagation(); toggleQuotaFor(c); }} aria-label="Retirer">
                                    <X className="h-3.5 w-3.5" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Retirer de variables de quotas</TooltipContent>
                              </Tooltip>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </TooltipProvider>
                <div className="text-xs text-muted-foreground">Conseil : utilisez la grille pour définir l'identifiant unique et les variables de suivi. Le tableau permet ensuite les renommages et types.</div>
              </div>
            )}
            <div className="flex items-center justify-between gap-2">
              <div className="text-sm">Sélectionnez la colonne ID unique et les variables de quotas. Laissez le type tel quel par défaut.</div>
              <Button type="button" size="sm" variant="secondary" onClick={autoDetectMapping}>Auto-détecter</Button>
            </div>
            <p className="text-xs text-muted-foreground -mt-2">« Auto‑détecter » tente d’identifier la colonne ID (ex: id, code) et des variables probables de quotas (ex: sexe, région).</p>
            <div className="flex items-center gap-2">
              <Label htmlFor="keycol">Colonne ID unique</Label>
              <Select value={(keyColumn || '__pick__') as any} onValueChange={(v) => setKeyColumn(v === '__pick__' ? null : v)}>
                <SelectTrigger className="w-64"><SelectValue placeholder="Choisir une colonne" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__pick__" disabled>— Choisir —</SelectItem>
                  {columns.map(c => (<SelectItem key={c} value={c}>{c}</SelectItem>))}
                </SelectContent>
              </Select>
            </div>
            <p className="text-xs text-muted-foreground -mt-2">L’ID doit être unique par ligne (ex: identifiant questionnaire). Utilisé pour assurer l’unicité.</p>
            <div className="overflow-auto">
              <table className="text-sm min-w-[700px]">
                <thead>
                  <tr>
                    <th className="text-left p-2">Colonne source</th>
                    <th className="text-left p-2">Renommage</th>
                    <th className="text-left p-2">Type</th>
                    <th className="text-left p-2">Variable quota</th>
                    <th className="text-left p-2">Ignorer</th>
                  </tr>
                </thead>
                <tbody>
                  {mapping.items.map((it, idx) => (
                    <tr key={it.source} className="border-t">
                      <td className="p-2 font-mono">{it.source}</td>
                      <td className="p-2">
                        <Input value={it.target || ''} onChange={(e) => updateMappingItem(idx, { target: e.target.value })} />
                      </td>
                      <td className="p-2">
                        <Select value={it.type} onValueChange={(v) => updateMappingItem(idx, { type: v as any })}>
                          <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {columnTypeEnum.options.map(t => (<SelectItem key={t} value={t}>{t}</SelectItem>))}
                          </SelectContent>
                        </Select>
                      </td>
                      <td className="p-2 text-center">
                        <input type="checkbox" checked={!!it.isQuotaVar} onChange={(e) => updateMappingItem(idx, { isQuotaVar: e.target.checked })} />
                      </td>
                      <td className="p-2 text-center">
                        <input type="checkbox" checked={!!it.ignore} onChange={(e) => updateMappingItem(idx, { ignore: e.target.checked })} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="text-xs text-muted-foreground space-y-1">
              <div>• <span className="font-medium">Renommage</span>: change le nom de la colonne dans le système.</div>
              <div>• <span className="font-medium">Type</span>: indicatif (string/number/date/boolean), laissez par défaut si doute.</div>
              <div>• <span className="font-medium">Variable quota</span>: servira au suivi des quotas (ex: Sexe, Région).</div>
              <div>• <span className="font-medium">Ignorer</span>: exclut cette colonne du traitement.</div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setStep(2)}>Retour</Button>
              <Button onClick={onNextMapping}>Continuer</Button>
            </div>
          </CardContent>
        </Card>
        </motion.div>
      )}

      {step === 4 && (
        <motion.div key="step4" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
        <Card>
          <CardHeader><CardTitle>Validation finale et lancement du traitement</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="text-sm text-muted-foreground">Vérifiez la structure une dernière fois puis lancez le traitement opérationnel DGAP.</div>
            <p className="text-xs text-muted-foreground -mt-2">États possibles: pending → running → processing → success → completed. Vous pouvez annuler ou réessayer si nécessaire.</p>
            <div className="flex gap-2">
              <Button onClick={startImport} disabled={polling || !!job}>Démarrer l'import</Button>
              <Button variant="outline" onClick={() => setStep(3)}>Retour</Button>
            </div>
            {job && (
              <div className="space-y-2">
                <div className="text-sm">Statut: <span className="font-medium">{job.status}</span> ({job.progress || 0}%)</div>
                <Progress value={job.progress || 0} className="h-2" />
                <div className="flex gap-2">
                  <Button variant="outline" onClick={cancelImport} disabled={['completed','failed','canceled'].includes(job.status)}>Annuler</Button>
                  <Button variant="outline" onClick={retryImport}>Réessayer</Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
        </motion.div>
      )}

      {step === 5 && (
        <motion.div key="step5" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
        <Card>
          <CardHeader><CardTitle>Traitement terminé</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="text-sm">Le traitement de la base mission est terminé avec succès.</div>
            <div className="rounded-lg border p-3 text-sm">
              <div className="font-medium mb-1">Résumé</div>
              <div>Nom: <span className="font-medium">{project?.name}</span></div>
              <div>Client: {project?.client || '-'}</div>
              <div>Dates: {project?.startDate} → {project?.endDate || '-'}</div>
              <div>RP: {rpUsers?.find(u => u.id===project?.managerId)?.fullName || rpId}</div>
              <div>QC: {project?.members?.find(m => m===qcId) ? (qcUsers?.find(u => u.id===qcId)?.fullName || qcId) : '-'}</div>
              <div>Superviseur: {project?.members?.find(m => m===supervisorId) ? (spvUsers?.find(u => u.id===supervisorId)?.fullName || supervisorId) : '-'}</div>
            </div>
            <div className="flex gap-2">
              <Button onClick={() => navigate(`/projects/${project?.id}`)}>Aller au projet</Button>
              <Button variant="outline" onClick={() => {
                // Générer un rapport JSON à télécharger
                const blob = new Blob([JSON.stringify({ project, mapping, rowsCount: rows.length }, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url; a.download = `rapport-import-${project?.id}.json`; a.click();
                URL.revokeObjectURL(url);
              }}>Télécharger le rapport</Button>
            </div>
          </CardContent>
        </Card>
        </motion.div>
      )}
      </AnimatePresence>
    </div>
  );
};

export default ProjectCreateWizard;
