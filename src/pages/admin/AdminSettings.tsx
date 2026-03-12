import { useEffect, useState } from "react";
import { Save, AlertCircle, Clock, Mail, Lock, Shield, Database, Cpu, Bell, Globe, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import adminDataService, { type Settings as SettingsType } from "@/services/adminDataService";

type Timezone = {
  value: string;
  label: string;
};

const timezones: Timezone[] = [
  { value: 'Europe/Paris', label: '(GMT+1) Paris, France' },
  { value: 'Europe/London', label: '(GMT+0) London, United Kingdom' },
  { value: 'America/New_York', label: '(GMT-5) New York, USA' },
  { value: 'Asia/Tokyo', label: '(GMT+9) Tokyo, Japan' },
  { value: 'Australia/Sydney', label: '(GMT+10) Sydney, Australia' },
];

const languages = [
  { value: 'fr', label: 'Français' },
  { value: 'en', label: 'English' },
  { value: 'es', label: 'Español' },
  { value: 'de', label: 'Deutsch' },
];

type Settings = {
  general: {
    appName: string;
    timezone: string;
    language: string;
    dateFormat: string;
    timeFormat: string;
  };
  security: {
    require2FA: boolean;
    passwordExpiry: number; // days
    failedLoginAttempts: number;
    sessionTimeout: number; // minutes
  };
  email: {
    smtpHost: string;
    smtpPort: string;
    smtpUser: string;
    smtpPassword: string;
    fromEmail: string;
    fromName: string;
  };
  maintenance: {
    mode: boolean;
    message: string;
  };
  backup: {
    autoBackup: boolean;
    backupFrequency: 'daily' | 'weekly' | 'monthly';
    backupTime: string;
    keepBackups: number; // days
  };
};

export default function AdminSettings() {
  const [settings, setSettings] = useState<Settings>(() => adminDataService.getSettings() as any);

  const [activeTab, setActiveTab] = useState('general');
  const [isSaving, setIsSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  const handleInputChange = (section: keyof Settings, field: string, value: any) => {
    setSettings(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: value
      }
    }));
    setHasChanges(true);
  };

  useEffect(() => {
    // Charger paramètres persistés
    const persisted = adminDataService.getSettings();
    setSettings(persisted as any);
  }, []);

  const handleSave = () => {
    setIsSaving(true);
    try {
      adminDataService.saveSettings(settings as unknown as SettingsType);
    } finally {
      setIsSaving(false);
      setHasChanges(false);
    }
  };

  const SettingSection = ({ 
    title, 
    description, 
    icon: Icon, 
    children 
  }: { 
    title: string; 
    description: string; 
    icon: any; 
    children: React.ReactNode;
  }) => (
    <div className="space-y-4">
      <div className="flex items-center space-x-3">
        <div className="p-2 rounded-lg bg-primary/10">
          <Icon className="h-5 w-5 text-primary" />
        </div>
        <div>
          <h3 className="text-lg font-medium">{title}</h3>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
      </div>
      <div className="pl-11 space-y-6">
        {children}
      </div>
    </div>
  );

  const SettingItem = ({ 
    label, 
    description,
    children 
  }: { 
    label: string; 
    description?: string;
    children: React.ReactNode;
  }) => (
    <div className="space-y-2">
      <div className="flex justify-between">
        <Label htmlFor={label.toLowerCase().replace(/\s+/g, '-')} className="font-medium">
          {label}
        </Label>
        {description && (
          <span className="text-sm text-muted-foreground">
            {description}
          </span>
        )}
      </div>
      <div className="max-w-md">
        {children}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Paramètres d'administration</h2>
        <p className="text-muted-foreground">
          Configurez les paramètres généraux et les préférences du système
        </p>
      </div>

      <div className="space-y-6">
        <Tabs 
          value={activeTab} 
          onValueChange={setActiveTab}
          className="space-y-6"
        >
          <TabsList className="w-full justify-start overflow-x-auto">
            <TabsTrigger value="general">
              <Globe className="mr-2 h-4 w-4" />
              Général
            </TabsTrigger>
            <TabsTrigger value="security">
              <Shield className="mr-2 h-4 w-4" />
              Sécurité
            </TabsTrigger>
            <TabsTrigger value="email">
              <Mail className="mr-2 h-4 w-4" />
              Email
            </TabsTrigger>
            <TabsTrigger value="maintenance">
              <Cpu className="mr-2 h-4 w-4" />
              Maintenance
            </TabsTrigger>
            <TabsTrigger value="backup">
              <Database className="mr-2 h-4 w-4" />
              Sauvegarde
            </TabsTrigger>
          </TabsList>

          <div className="flex justify-end">
            <Button 
              onClick={handleSave} 
              disabled={!hasChanges || isSaving}
              className="w-full sm:w-auto"
            >
              {isSaving ? (
                <>
                  <Clock className="mr-2 h-4 w-4 animate-spin" />
                  Enregistrement...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  Enregistrer les modifications
                </>
              )}
            </Button>
          </div>

          <TabsContent value="general" className="space-y-8">
            <SettingSection 
              title="Paramètres généraux" 
              description="Configurez les paramètres de base de l'application"
              icon={Globe}
            >
              <SettingItem label="Nom de l'application">
                <Input 
                  value={settings.general.appName}
                  onChange={(e) => handleInputChange('general', 'appName', e.target.value)}
                />
              </SettingItem>
              
              <SettingItem label="Fuseau horaire">
                <Select 
                  value={settings.general.timezone}
                  onValueChange={(value) => handleInputChange('general', 'timezone', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionnez un fuseau horaire" />
                  </SelectTrigger>
                  <SelectContent>
                    {timezones.map((tz) => (
                      <SelectItem key={tz.value} value={tz.value}>
                        {tz.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </SettingItem>
              
              <SettingItem label="Langue par défaut">
                <Select 
                  value={settings.general.language}
                  onValueChange={(value) => handleInputChange('general', 'language', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionnez une langue" />
                  </SelectTrigger>
                  <SelectContent>
                    {languages.map((lang) => (
                      <SelectItem key={lang.value} value={lang.value}>
                        {lang.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </SettingItem>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <SettingItem label="Format de date">
                  <Select 
                    value={settings.general.dateFormat}
                    onValueChange={(value) => handleInputChange('general', 'dateFormat', value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Sélectionnez un format" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="DD/MM/YYYY">JJ/MM/AAAA</SelectItem>
                      <SelectItem value="MM/DD/YYYY">MM/JJ/AAAA</SelectItem>
                      <SelectItem value="YYYY-MM-DD">AAAA-MM-JJ</SelectItem>
                    </SelectContent>
                  </Select>
                </SettingItem>
                
                <SettingItem label="Format d'heure">
                  <Select 
                    value={settings.general.timeFormat}
                    onValueChange={(value) => handleInputChange('general', 'timeFormat', value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Sélectionnez un format" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="HH:mm">24 heures (14:30)</SelectItem>
                      <SelectItem value="hh:mm a">12 heures (2:30 PM)</SelectItem>
                    </SelectContent>
                  </Select>
                </SettingItem>
              </div>
            </SettingSection>
          </TabsContent>

          <TabsContent value="security" className="space-y-8">
            <SettingSection 
              title="Paramètres de sécurité" 
              description="Configurez les paramètres de sécurité de l'application"
              icon={Shield}
            >
              <SettingItem 
                label="Authentification à deux facteurs"
                description="Exigez une vérification en deux étapes pour tous les utilisateurs"
              >
                <div className="flex items-center space-x-2">
                  <Switch 
                    id="require2FA" 
                    checked={settings.security.require2FA}
                    onCheckedChange={(checked) => handleInputChange('security', 'require2FA', checked)}
                  />
                  <Label htmlFor="require2FA">
                    {settings.security.require2FA ? 'Activée' : 'Désactivée'}
                  </Label>
                </div>
              </SettingItem>
              
              <SettingItem 
                label="Expiration du mot de passe (jours)"
                description="Définissez après combien de jours les utilisateurs doivent changer leur mot de passe"
              >
                <Input 
                  type="number" 
                  min="1"
                  value={settings.security.passwordExpiry}
                  onChange={(e) => handleInputChange('security', 'passwordExpiry', parseInt(e.target.value))}
                  className="w-24"
                />
              </SettingItem>
              
              <SettingItem 
                label="Tentatives de connexion échouées"
                description="Nombre de tentatives de connexion échouées avant verrouillage du compte"
              >
                <Input 
                  type="number" 
                  min="1" 
                  max="10"
                  value={settings.security.failedLoginAttempts}
                  onChange={(e) => handleInputChange('security', 'failedLoginAttempts', parseInt(e.target.value))}
                  className="w-24"
                />
              </SettingItem>
              
              <SettingItem 
                label="Délai d'expiration de session (minutes)"
                description="Temps d'inactivité avant déconnexion automatique"
              >
                <Input 
                  type="number" 
                  min="1"
                  value={settings.security.sessionTimeout}
                  onChange={(e) => handleInputChange('security', 'sessionTimeout', parseInt(e.target.value))}
                  className="w-24"
                />
              </SettingItem>
            </SettingSection>
          </TabsContent>

          <TabsContent value="email" className="space-y-8">
            <SettingSection 
              title="Paramètres d'email" 
              description="Configurez les paramètres du serveur SMTP pour les notifications par email"
              icon={Mail}
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <SettingItem label="Serveur SMTP">
                  <Input 
                    value={settings.email.smtpHost}
                    onChange={(e) => handleInputChange('email', 'smtpHost', e.target.value)}
                    placeholder="smtp.example.com"
                  />
                </SettingItem>
                
                <SettingItem label="Port SMTP">
                  <Input 
                    type="number"
                    value={settings.email.smtpPort}
                    onChange={(e) => handleInputChange('email', 'smtpPort', e.target.value)}
                    placeholder="587"
                  />
                </SettingItem>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <SettingItem label="Nom d'utilisateur SMTP">
                  <Input 
                    value={settings.email.smtpUser}
                    onChange={(e) => handleInputChange('email', 'smtpUser', e.target.value)}
                    placeholder="user@example.com"
                  />
                </SettingItem>
                
                <SettingItem label="Mot de passe SMTP">
                  <Input 
                    type="password"
                    value={settings.email.smtpPassword}
                    onChange={(e) => handleInputChange('email', 'smtpPassword', e.target.value)}
                    placeholder="••••••••"
                  />
                </SettingItem>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <SettingItem label="Email de l'expéditeur">
                  <Input 
                    type="email"
                    value={settings.email.fromEmail}
                    onChange={(e) => handleInputChange('email', 'fromEmail', e.target.value)}
                    placeholder="noreply@example.com"
                  />
                </SettingItem>
                
                <SettingItem label="Nom de l'expéditeur">
                  <Input 
                    value={settings.email.fromName}
                    onChange={(e) => handleInputChange('email', 'fromName', e.target.value)}
                    placeholder="Admin TA"
                  />
                </SettingItem>
              </div>
              
              <div className="pt-2">
                <Button variant="outline">
                  Tester la configuration SMTP
                </Button>
              </div>
            </SettingSection>
          </TabsContent>

          <TabsContent value="maintenance" className="space-y-8">
            <SettingSection 
              title="Mode maintenance" 
              description="Mettez le site en mode maintenance pour effectuer des mises à jour"
              icon={Cpu}
            >
              <SettingItem 
                label="Activer le mode maintenance"
                description="Seuls les administrateurs pourront accéder au site"
              >
                <div className="flex items-center space-x-2">
                  <Switch 
                    id="maintenanceMode" 
                    checked={settings.maintenance.mode}
                    onCheckedChange={(checked) => handleInputChange('maintenance', 'mode', checked)}
                  />
                  <Label htmlFor="maintenanceMode">
                    {settings.maintenance.mode ? 'Activé' : 'Désactivé'}
                  </Label>
                </div>
              </SettingItem>
              
              <SettingItem 
                label="Message de maintenance"
                description="Message affiché aux utilisateurs lorsque le mode maintenance est activé"
              >
                <Textarea 
                  value={settings.maintenance.message}
                  onChange={(e) => handleInputChange('maintenance', 'message', e.target.value)}
                  rows={4}
                  className="max-w-2xl"
                />
              </SettingItem>
              
              <div className="rounded-md bg-yellow-50 p-4 border border-yellow-200">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <AlertCircle className="h-5 w-5 text-yellow-400" aria-hidden="true" />
                  </div>
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-yellow-800">Avertissement</h3>
                    <div className="mt-2 text-sm text-yellow-700">
                      <p>
                        Le mode maintenance empêchera l'accès au site pour tous les utilisateurs non administrateurs.
                        Utilisez cette fonctionnalité avec précaution.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </SettingSection>
          </TabsContent>

          <TabsContent value="backup" className="space-y-8">
            <SettingSection 
              title="Sauvegarde des données" 
              description="Configurez les paramètres de sauvegarde automatique"
              icon={Database}
            >
              <SettingItem 
                label="Sauvegarde automatique"
                description="Activez les sauvegardes automatiques de la base de données"
              >
                <div className="flex items-center space-x-2">
                  <Switch 
                    id="autoBackup" 
                    checked={settings.backup.autoBackup}
                    onCheckedChange={(checked) => handleInputChange('backup', 'autoBackup', checked)}
                  />
                  <Label htmlFor="autoBackup">
                    {settings.backup.autoBackup ? 'Activée' : 'Désactivée'}
                  </Label>
                </div>
              </SettingItem>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <SettingItem 
                  label="Fréquence de sauvegarde"
                  description="Définissez la fréquence des sauvegardes automatiques"
                >
                  <Select 
                    value={settings.backup.backupFrequency}
                    onValueChange={(value) => handleInputChange('backup', 'backupFrequency', value as any)}
                    disabled={!settings.backup.autoBackup}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Sélectionnez une fréquence" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="daily">Quotidienne</SelectItem>
                      <SelectItem value="weekly">Hebdomadaire</SelectItem>
                      <SelectItem value="monthly">Mensuelle</SelectItem>
                    </SelectContent>
                  </Select>
                </SettingItem>
                
                <SettingItem 
                  label="Heure de sauvegarde"
                  description="Heure à laquelle les sauvegardes seront effectuées"
                >
                  <Input 
                    type="time"
                    value={settings.backup.backupTime}
                    onChange={(e) => handleInputChange('backup', 'backupTime', e.target.value)}
                    disabled={!settings.backup.autoBackup}
                    className="w-32"
                  />
                </SettingItem>
              </div>
              
              <SettingItem 
                label="Conserver les sauvegardes (jours)"
                description="Durée de conservation des anciennes sauvegardes"
              >
                <Input 
                  type="number" 
                  min="1"
                  value={settings.backup.keepBackups}
                  onChange={(e) => handleInputChange('backup', 'keepBackups', parseInt(e.target.value))}
                  disabled={!settings.backup.autoBackup}
                  className="w-24"
                />
              </SettingItem>
              
              <div className="pt-2 space-x-2">
                <Button variant="outline" disabled={!settings.backup.autoBackup}>
                  <Database className="mr-2 h-4 w-4" />
                  Sauvegarder maintenant
                </Button>
                <Button variant="outline" disabled={!settings.backup.autoBackup}>
                  <FileText className="mr-2 h-4 w-4" />
                  Voir les sauvegardes
                </Button>
              </div>
            </SettingSection>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
