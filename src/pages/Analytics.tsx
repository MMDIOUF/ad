import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Target,
  Clock,
  CheckCircle2,
  AlertCircle,
  Download,
  Filter,
  Calendar,
  Activity,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";

// ─── Mock Data ────────────────────────────────────────────────────────────────

const connexionsData = Array.from({ length: 30 }, (_, i) => {
  const d = new Date();
  d.setDate(d.getDate() - (29 - i));
  return {
    date: d.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" }),
    connexions: Math.floor(Math.random() * 80 + 20),
    actifs: Math.floor(Math.random() * 40 + 10),
  };
});

const missionsByType = [
  { type: "CATI", total: 42, actives: 18, terminees: 24 },
  { type: "F2F", total: 31, actives: 12, terminees: 19 },
  { type: "Sur site", total: 27, actives: 9, terminees: 18 },
  { type: "Mixte", total: 15, actives: 6, terminees: 9 },
  { type: "En ligne", total: 20, actives: 8, terminees: 12 },
];

const missionsByStatus = [
  { name: "En cours", value: 53, color: "#3b82f6" },
  { name: "Terminées", value: 82, color: "#10b981" },
  { name: "En pause", value: 18, color: "#f59e0b" },
  { name: "Annulées", value: 7, color: "#ef4444" },
];

const completionTrend = [
  { mois: "Jan", taux: 68, objectif: 75 },
  { mois: "Fév", taux: 72, objectif: 75 },
  { mois: "Mar", taux: 71, objectif: 75 },
  { mois: "Avr", taux: 78, objectif: 80 },
  { mois: "Mai", taux: 82, objectif: 80 },
  { mois: "Jun", taux: 79, objectif: 80 },
  { mois: "Jul", taux: 85, objectif: 82 },
  { mois: "Aoû", taux: 84, objectif: 82 },
  { mois: "Sep", taux: 88, objectif: 85 },
  { mois: "Oct", taux: 87, objectif: 85 },
  { mois: "Nov", taux: 91, objectif: 87 },
  { mois: "Déc", taux: 89, objectif: 87 },
];

const regionOptions = [
  { value: "all", label: "Toutes les régions" },
  { value: "dakar", label: "Dakar" },
  { value: "thies", label: "Thiès" },
  { value: "kaolack", label: "Kaolack" },
  { value: "saint-louis", label: "Saint-Louis" },
  { value: "ziguinchor", label: "Ziguinchor" },
];

// ─── Animation Variants ───────────────────────────────────────────────────────

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      delayChildren: 0.1,
      staggerChildren: 0.08,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      ease: [0.22, 1, 0.36, 1],
      duration: 0.5,
    },
  },
};

// ─── Custom Tooltip ───────────────────────────────────────────────────────────

const CustomTooltipStyle = {
  backgroundColor: "hsl(var(--card))",
  border: "1px solid hsl(var(--border))",
  borderRadius: "8px",
  padding: "8px 12px",
  fontSize: "12px",
  color: "hsl(var(--foreground))",
  boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
};

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div style={CustomTooltipStyle}>
        <p className="font-semibold text-xs mb-1">{label}</p>
        {payload.map((entry: any, index: number) => (
          <p key={index} style={{ color: entry.color }} className="text-xs">
            {entry.name}: <span className="font-medium">{entry.value}</span>
          </p>
        ))}
      </div>
    );
  }
  return null;
};

// ─── KPI Card ─────────────────────────────────────────────────────────────────

interface KpiCardProps {
  title: string;
  value: string;
  sub: string;
  icon: React.ComponentType<{ className?: string }>;
  trend?: "up" | "down" | "neutral";
  trendValue?: string;
  color: "blue" | "emerald" | "amber" | "rose";
}

const colorMap = {
  blue: {
    bg: "bg-blue-50 dark:bg-blue-950/30",
    icon: "text-blue-600",
    badge: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  },
  emerald: {
    bg: "bg-emerald-50 dark:bg-emerald-950/30",
    icon: "text-emerald-600",
    badge: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
  },
  amber: {
    bg: "bg-amber-50 dark:bg-amber-950/30",
    icon: "text-amber-500",
    badge: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  },
  rose: {
    bg: "bg-rose-50 dark:bg-rose-950/30",
    icon: "text-rose-500",
    badge: "bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300",
  },
};

function KpiCard({ title, value, sub, icon: Icon, trend, trendValue, color }: KpiCardProps) {
  const c = colorMap[color];
  return (
    <motion.div variants={itemVariants}>
      <Card className="border-border/80 hover:border-primary/30 transition-colors duration-200 hover:shadow-md">
        <CardContent className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1 flex-1 min-w-0">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide truncate">{title}</p>
              <p className="text-2xl font-bold text-foreground leading-tight">{value}</p>
              <p className="text-xs text-muted-foreground">{sub}</p>
            </div>
            <div className={`flex-shrink-0 rounded-xl p-2.5 ${c.bg}`}>
              <Icon className={`h-5 w-5 ${c.icon}`} />
            </div>
          </div>
          {trend && trendValue && (
            <div className="mt-3 flex items-center gap-1.5">
              {trend === "up" ? (
                <TrendingUp className="h-3.5 w-3.5 text-emerald-500" />
              ) : trend === "down" ? (
                <TrendingDown className="h-3.5 w-3.5 text-rose-500" />
              ) : (
                <Activity className="h-3.5 w-3.5 text-amber-500" />
              )}
              <span
                className={`text-xs font-medium ${
                  trend === "up"
                    ? "text-emerald-600"
                    : trend === "down"
                    ? "text-rose-600"
                    : "text-amber-600"
                }`}
              >
                {trendValue}
              </span>
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ─── CSV Export ───────────────────────────────────────────────────────────────

function exportToCSV(data: any[], filename: string) {
  if (!data.length) return;
  const keys = Object.keys(data[0]);
  const rows = [keys.join(","), ...data.map((row) => keys.map((k) => row[k]).join(","))];
  const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function Analytics() {
  const [period, setPeriod] = useState("30j");
  const [region, setRegion] = useState("all");

  const totalMissions = missionsByStatus.reduce((s, d) => s + d.value, 0);
  const activeMissions = (missionsByStatus.find((d) => d.name === "En cours")?.value ?? 0);
  const doneMissions = (missionsByStatus.find((d) => d.name === "Terminées")?.value ?? 0);
  const completionRate = Math.round((doneMissions / totalMissions) * 100);

  const avgConnexions = useMemo(
    () => Math.round(connexionsData.reduce((s, d) => s + d.connexions, 0) / connexionsData.length),
    []
  );

  return (
    <div className="mx-auto max-w-screen-2xl px-4 py-4 md:py-6 space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ease: [0.22, 1, 0.36, 1], duration: 0.5 }}
        className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-blue-100 p-2.5 dark:bg-blue-950/40">
            <BarChart3 className="h-6 w-6 text-blue-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground md:text-3xl">Statistiques & Analyses</h1>
            <p className="text-sm text-muted-foreground">Tableau de bord analytique DGAP</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* Period filter */}
          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger className="w-[120px] h-9 text-xs rounded-xl">
              <Calendar className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7j">7 derniers jours</SelectItem>
              <SelectItem value="30j">30 derniers jours</SelectItem>
              <SelectItem value="3m">3 derniers mois</SelectItem>
              <SelectItem value="1an">12 derniers mois</SelectItem>
            </SelectContent>
          </Select>

          {/* Region filter */}
          <Select value={region} onValueChange={setRegion}>
            <SelectTrigger className="w-[170px] h-9 text-xs rounded-xl">
              <Filter className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {regionOptions.map((r) => (
                <SelectItem key={r.value} value={r.value}>
                  {r.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Export CSV */}
          <Button
            variant="outline"
            size="sm"
            className="h-9 rounded-xl text-xs gap-1.5"
            onClick={() => exportToCSV(connexionsData, "dgap-analytics.csv")}
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>
        </div>
      </motion.div>

      {/* KPI Cards */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <KpiCard
          title="Taux d'occupation moyen"
          value="73%"
          sub="Capacité carcérale utilisée"
          icon={Target}
          trend="up"
          trendValue="+4% vs mois dernier"
          color="blue"
        />
        <KpiCard
          title="Missions actives"
          value={String(activeMissions)}
          sub={`sur ${totalMissions} missions total`}
          icon={Activity}
          trend="neutral"
          trendValue="Stable cette semaine"
          color="emerald"
        />
        <KpiCard
          title="Délai moyen de validation"
          value="2.4j"
          sub="Objectif cible : 3 jours"
          icon={Clock}
          trend="up"
          trendValue="-0.6j vs période préc."
          color="amber"
        />
        <KpiCard
          title="% Quotas atteints"
          value={`${completionRate}%`}
          sub={`${doneMissions} missions terminées`}
          icon={CheckCircle2}
          trend={completionRate >= 80 ? "up" : "down"}
          trendValue={completionRate >= 80 ? "Objectif dépassé" : "Sous l'objectif"}
          color={completionRate >= 80 ? "emerald" : "rose"}
        />
      </motion.div>

      {/* Charts Row 1 */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 gap-4 lg:grid-cols-2"
      >
        {/* AreaChart — Connexions 30 jours */}
        <motion.div variants={itemVariants}>
          <Card className="border-border/80">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base">Évolution des connexions</CardTitle>
                  <CardDescription className="text-xs mt-0.5">30 derniers jours — agents actifs</CardDescription>
                </div>
                <Badge variant="secondary" className="text-xs rounded-full">
                  Moy. {avgConnexions}/j
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <div className="h-[220px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={connexionsData} margin={{ top: 4, right: 8, bottom: 0, left: -10 }}>
                    <defs>
                      <linearGradient id="gradientConnexions" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="gradientActifs" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" strokeOpacity={0.5} />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                      tickLine={false}
                      axisLine={false}
                      interval={4}
                    />
                    <YAxis
                      tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend
                      wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }}
                      iconType="circle"
                      iconSize={8}
                    />
                    <Area
                      type="monotone"
                      dataKey="connexions"
                      name="Connexions"
                      stroke="#3b82f6"
                      strokeWidth={2}
                      fill="url(#gradientConnexions)"
                      dot={false}
                    />
                    <Area
                      type="monotone"
                      dataKey="actifs"
                      name="Agents actifs"
                      stroke="#10b981"
                      strokeWidth={2}
                      fill="url(#gradientActifs)"
                      dot={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* BarChart — Missions par type */}
        <motion.div variants={itemVariants}>
          <Card className="border-border/80">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base">Missions par type</CardTitle>
                  <CardDescription className="text-xs mt-0.5">Répartition CATI / F2F / Sur site</CardDescription>
                </div>
                <Badge variant="secondary" className="text-xs rounded-full">
                  {missionsByType.reduce((s, d) => s + d.total, 0)} total
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <div className="h-[220px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={missionsByType} margin={{ top: 4, right: 8, bottom: 0, left: -10 }} barSize={16}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" strokeOpacity={0.5} vertical={false} />
                    <XAxis
                      dataKey="type"
                      tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend
                      wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }}
                      iconType="circle"
                      iconSize={8}
                    />
                    <Bar dataKey="actives" name="Actives" fill="#3b82f6" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="terminees" name="Terminées" fill="#10b981" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>

      {/* Charts Row 2 */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 gap-4 lg:grid-cols-3"
      >
        {/* PieChart — Répartition par statut */}
        <motion.div variants={itemVariants}>
          <Card className="border-border/80">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Statut des missions</CardTitle>
              <CardDescription className="text-xs mt-0.5">Répartition globale</CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <div className="h-[200px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={missionsByStatus}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {missionsByStatus.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 space-y-1.5">
                {missionsByStatus.map((item) => (
                  <div key={item.name} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span
                        className="inline-block h-2.5 w-2.5 rounded-full flex-shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="text-muted-foreground">{item.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{item.value}</span>
                      <span className="text-muted-foreground w-8 text-right">
                        {Math.round((item.value / totalMissions) * 100)}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* LineChart — Taux de complétion 12 mois */}
        <motion.div variants={itemVariants} className="lg:col-span-2">
          <Card className="border-border/80">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base">Taux de complétion</CardTitle>
                  <CardDescription className="text-xs mt-0.5">12 derniers mois vs objectif</CardDescription>
                </div>
                <Badge
                  className="text-xs rounded-full"
                  style={{
                    backgroundColor: "#10b981",
                    color: "white",
                  }}
                >
                  {completionTrend[completionTrend.length - 1].taux}% ce mois
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <div className="h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={completionTrend} margin={{ top: 4, right: 8, bottom: 0, left: -10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" strokeOpacity={0.5} />
                    <XAxis
                      dataKey="mois"
                      tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      domain={[60, 100]}
                      tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v) => `${v}%`}
                    />
                    <Tooltip content={<CustomTooltip />} formatter={(v) => [`${v}%`]} />
                    <Legend
                      wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }}
                      iconType="circle"
                      iconSize={8}
                    />
                    <Line
                      type="monotone"
                      dataKey="taux"
                      name="Taux réel"
                      stroke="#3b82f6"
                      strokeWidth={2.5}
                      dot={{ r: 3, fill: "#3b82f6", strokeWidth: 0 }}
                      activeDot={{ r: 5 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="objectif"
                      name="Objectif"
                      stroke="#f59e0b"
                      strokeWidth={2}
                      strokeDasharray="5 4"
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>

      {/* Summary footer */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6, duration: 0.4 }}
      >
        <Card className="border-border/80 bg-muted/30">
          <CardContent className="p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <AlertCircle className="h-3.5 w-3.5 text-amber-500" />
                <span>
                  Données issues du système DGAP — Dernière mise à jour :{" "}
                  {new Date().toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" })}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {region !== "all" && (
                  <Badge variant="secondary" className="text-xs rounded-full capitalize">
                    {regionOptions.find((r) => r.value === region)?.label}
                  </Badge>
                )}
                <Badge variant="outline" className="text-xs rounded-full">
                  Période : {period}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
