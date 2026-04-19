import { motion } from "framer-motion";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
} from "recharts";
import {
  CheckCircle2,
  MessageSquare,
  FileText,
  TrendingUp,
  Clock,
  AlertCircle,
  Calendar,
  CheckCheck,
  Info,
  ChevronRight,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Link } from "react-router-dom";

// ─── Mock data ────────────────────────────────────────────────────────────────

const barData = [
  { name: "Lun", value: 12 },
  { name: "Mar", value: 19 },
  { name: "Mer", value: 8 },
  { name: "Jeu", value: 15 },
  { name: "Ven", value: 7 },
  { name: "Sam", value: 3 },
  { name: "Dim", value: 0 },
];

const sparklineTaches = [5, 8, 12, 9, 14, 12, 15, 12];
const sparklineMessages = [2, 4, 3, 5, 4, 6, 5, 5];
const sparklineDocs = [10, 14, 16, 19, 21, 23, 23, 26];
const sparklineTaux = [64, 68, 71, 74, 73, 77, 78, 78];

// Missions urgentes (endDate < 7 jours)
const urgentMissions = [
  { id: 1, title: "Audit sécurité — Établ. Rebeuss", daysLeft: 2, type: "Sur site", status: "En cours" },
  { id: 2, title: "Rapport QC mensuel — DRAP Kaolack", daysLeft: 4, type: "F2F", status: "En cours" },
  { id: 3, title: "Transmission fichiers RH — DGAP-DC-RH", daysLeft: 6, type: "CATI", status: "En cours" },
];

// Activité récente (10 derniers events)
const recentActivity = [
  { id: 1, type: "task_done", text: "Tâche «Pointage hebdomadaire» complétée", time: "Il y a 5 min", icon: CheckCheck, color: "text-emerald-500" },
  { id: 2, type: "message", text: "Nouveau message de M. Diallo (DRAP-DIR)", time: "Il y a 12 min", icon: MessageSquare, color: "text-blue-500" },
  { id: 3, type: "doc", text: "Document «Rapport S1 2025» partagé", time: "Il y a 34 min", icon: FileText, color: "text-amber-500" },
  { id: 4, type: "alert", text: "Mission «Audit Rebeuss» expire dans 2 jours", time: "Il y a 1h", icon: AlertCircle, color: "text-rose-500" },
  { id: 5, type: "task_done", text: "Tâche «Mise à jour permissions» complétée", time: "Il y a 2h", icon: CheckCheck, color: "text-emerald-500" },
  { id: 6, type: "calendar", text: "Rappel : réunion bilan mensuel demain 9h00", time: "Il y a 3h", icon: Calendar, color: "text-violet-500" },
  { id: 7, type: "doc", text: "Nouveau rapport «Statistiques pénitentiaires Mai»", time: "Il y a 4h", icon: FileText, color: "text-amber-500" },
  { id: 8, type: "message", text: "Message de Mme Sow (ETS-DIR Ziguinchor)", time: "Il y a 5h", icon: MessageSquare, color: "text-blue-500" },
  { id: 9, type: "info", text: "Mise à jour du système planifiée ce soir 23h", time: "Hier", icon: Info, color: "text-slate-400" },
  { id: 10, type: "task_done", text: "Rapport mensuel soumis avec succès", time: "Hier", icon: CheckCheck, color: "text-emerald-500" },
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
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      ease: [0.22, 1, 0.36, 1],
      duration: 0.45,
    },
  },
};

// ─── Mini Sparkline Component ─────────────────────────────────────────────────

function MiniSparkline({ data, color }: { data: number[]; color: string }) {
  const chartData = data.map((v, i) => ({ i, v }));
  return (
    <div style={{ width: 80, height: 40 }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData} margin={{ top: 2, right: 2, bottom: 2, left: 2 }}>
          <Line
            type="monotone"
            dataKey="v"
            stroke={color}
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

// ─── KPI Card with Sparkline ──────────────────────────────────────────────────

interface KpiWithSparklineProps {
  title: string;
  value: string;
  sub: string;
  sparkData: number[];
  sparkColor: string;
  icon: React.ReactNode;
}

function KpiWithSparkline({ title, value, sub, sparkData, sparkColor, icon }: KpiWithSparklineProps) {
  return (
    <motion.div variants={itemVariants}>
      <Card className="border-border/80 hover:border-primary/30 transition-colors duration-200 hover:shadow-md">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
          <div className="text-muted-foreground">{icon}</div>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="flex items-end justify-between gap-2">
            <div>
              <div className="text-2xl font-bold text-foreground leading-tight">{value}</div>
              <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>
            </div>
            <MiniSparkline data={sparkData} color={sparkColor} />
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ─── Custom Tooltip ───────────────────────────────────────────────────────────

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div
        style={{
          backgroundColor: "hsl(var(--card))",
          border: "1px solid hsl(var(--border))",
          borderRadius: "8px",
          padding: "8px 12px",
          fontSize: "12px",
          color: "hsl(var(--foreground))",
          boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
        }}
      >
        <p className="font-semibold text-xs mb-1">{label}</p>
        <p className="text-xs">
          Activité : <span className="font-medium">{payload[0].value}</span>
        </p>
      </div>
    );
  }
  return null;
};

// ─── Main Component ───────────────────────────────────────────────────────────

export default function Dashboard() {
  return (
    <div className="space-y-6">
      {/* Page header */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ease: [0.22, 1, 0.36, 1], duration: 0.45 }}
        className="flex items-center justify-between"
      >
        <h2 className="text-2xl font-bold tracking-tight md:text-3xl">Tableau de bord</h2>
        <Link to="/analytics">
          <Badge variant="outline" className="text-xs rounded-full gap-1 cursor-pointer hover:bg-accent">
            <TrendingUp className="h-3 w-3" />
            Voir les analytics
          </Badge>
        </Link>
      </motion.div>

      {/* KPI Cards with Sparklines */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="grid gap-4 md:grid-cols-2 lg:grid-cols-4"
      >
        <KpiWithSparkline
          title="Tâches en cours"
          value="12"
          sub="+2 depuis hier"
          sparkData={sparklineTaches}
          sparkColor="#3b82f6"
          icon={<CheckCircle2 className="h-4 w-4" />}
        />
        <KpiWithSparkline
          title="Messages non lus"
          value="5"
          sub="+1 depuis hier"
          sparkData={sparklineMessages}
          sparkColor="#10b981"
          icon={<MessageSquare className="h-4 w-4" />}
        />
        <KpiWithSparkline
          title="Documents partagés"
          value="23"
          sub="+3 cette semaine"
          sparkData={sparklineDocs}
          sparkColor="#f59e0b"
          icon={<FileText className="h-4 w-4" />}
        />
        <KpiWithSparkline
          title="Taux de complétion"
          value="78%"
          sub="+5% ce mois-ci"
          sparkData={sparklineTaux}
          sparkColor="#8b5cf6"
          icon={<TrendingUp className="h-4 w-4" />}
        />
      </motion.div>

      {/* Charts + Activité récente */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="grid gap-4 md:grid-cols-2 lg:grid-cols-7"
      >
        {/* Bar chart activité */}
        <motion.div variants={itemVariants} className="col-span-full lg:col-span-4">
          <Card className="border-border/80">
            <CardHeader>
              <CardTitle className="text-base">Activité de la semaine</CardTitle>
            </CardHeader>
            <CardContent className="pl-2">
              <div className="h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barData} margin={{ top: 4, right: 8, bottom: 0, left: -10 }} barSize={20}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" strokeOpacity={0.5} vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Tâches récentes */}
        <motion.div variants={itemVariants} className="col-span-full lg:col-span-3">
          <Card className="border-border/80">
            <CardHeader>
              <CardTitle className="text-base">Tâches récentes</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
                      <span className="text-xs font-medium">T{i}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium leading-none truncate">Tâche importante {i}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">Échéance : 2025-12-{10 + i}</p>
                    </div>
                    <Badge
                      variant={i % 2 === 0 ? "default" : "secondary"}
                      className="text-xs rounded-full flex-shrink-0"
                    >
                      {i % 2 === 0 ? "En cours" : "Terminée"}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>

      {/* Missions urgentes + Activité récente */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="grid gap-4 md:grid-cols-2"
      >
        {/* Widget Missions urgentes */}
        <motion.div variants={itemVariants}>
          <Card className="border-rose-200/60 dark:border-rose-900/40 bg-rose-50/30 dark:bg-rose-950/10">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                {/* Badge pulsant */}
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-500" />
                </span>
                <CardTitle className="text-base text-rose-700 dark:text-rose-400">Missions urgentes</CardTitle>
                <Badge className="ml-auto text-xs rounded-full bg-rose-500 text-white hover:bg-rose-600">
                  {urgentMissions.length}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {urgentMissions.map((mission) => (
                <div
                  key={mission.id}
                  className="rounded-xl border border-rose-200/60 dark:border-rose-900/40 bg-white dark:bg-rose-950/20 p-3 flex items-start gap-3"
                >
                  <div className="flex-shrink-0 mt-0.5">
                    <Clock className="h-4 w-4 text-rose-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground leading-tight truncate">{mission.title}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="outline" className="text-xs rounded-full border-rose-300 text-rose-600 dark:text-rose-400">
                        {mission.type}
                      </Badge>
                      <span className="text-xs text-rose-600 dark:text-rose-400 font-medium">
                        Expire dans {mission.daysLeft}j
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0 mt-0.5" />
                </div>
              ))}
              <Link to="/projects">
                <p className="text-xs text-center text-rose-600 dark:text-rose-400 hover:underline cursor-pointer mt-2">
                  Voir toutes les missions
                </p>
              </Link>
            </CardContent>
          </Card>
        </motion.div>

        {/* Timeline Activité récente */}
        <motion.div variants={itemVariants}>
          <Card className="border-border/80">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Activité récente</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="relative">
                {/* Ligne verticale */}
                <div className="absolute left-[15px] top-0 bottom-0 w-px bg-border" />
                <div className="space-y-3">
                  {recentActivity.slice(0, 8).map((event, index) => {
                    const Icon = event.icon;
                    return (
                      <motion.div
                        key={event.id}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{
                          ease: [0.22, 1, 0.36, 1],
                          duration: 0.4,
                          delay: 0.3 + index * 0.05,
                        }}
                        className="flex items-start gap-3 pl-1"
                      >
                        {/* Dot on timeline */}
                        <div className="relative z-10 flex-shrink-0 flex h-[30px] w-[30px] items-center justify-center rounded-full bg-background border border-border">
                          <Icon className={`h-3.5 w-3.5 ${event.color}`} />
                        </div>
                        <div className="flex-1 min-w-0 pt-1">
                          <p className="text-xs text-foreground leading-tight">{event.text}</p>
                          <p className="text-[10px] text-muted-foreground mt-0.5">{event.time}</p>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>
    </div>
  );
}
