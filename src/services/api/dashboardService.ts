import apiClient from './config';

export interface DashboardStats {
  totalTasks: number;
  completedTasks: number;
  pendingTasks: number;
  inProgressTasks: number;
  overdueTasks: number;
  tasksByStatus: Array<{
    status: string;
    count: number;
    percentage: number;
  }>;
  tasksByPriority: Array<{
    priority: string;
    count: number;
    percentage: number;
  }>;
  tasksByCategory: Array<{
    category: string;
    count: number;
    percentage: number;
  }>;
  recentActivities: Array<{
    id: string;
    type: 'task_created' | 'task_updated' | 'task_completed' | 'comment_added' | 'file_uploaded';
    description: string;
    userId: string;
    userName: string;
    userAvatar?: string;
    timestamp: string;
    metadata?: Record<string, any>;
  }>;
  upcomingDeadlines: Array<{
    id: string;
    title: string;
    dueDate: string;
    priority: 'low' | 'medium' | 'high' | 'urgent';
    status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
    assignedTo?: {
      id: string;
      name: string;
      avatar?: string;
    };
  }>;
  userPerformance?: {
    completedTasks: number;
    completedOnTime: number;
    averageCompletionTime: number; // en heures
    rating: number; // 1-5
  };
  teamPerformance?: Array<{
    userId: string;
    userName: string;
    userAvatar?: string;
    completedTasks: number;
    inProgressTasks: number;
    overdueTasks: number;
    completionRate: number;
  }>;
}

export interface TaskTimeline {
  date: string;
  created: number;
  completed: number;
  inProgress: number;
}

export const dashboardService = {
  // Récupérer les statistiques du tableau de bord
  async getDashboardStats(timeRange: 'today' | 'week' | 'month' | 'year' = 'week'): Promise<DashboardStats> {
    return apiClient<DashboardStats>(`/dashboard/stats?range=${timeRange}`);
  },

  // Récupérer les statistiques pour un utilisateur spécifique (pour le tableau de bord TA)
  async getUserDashboardStats(userId: string, timeRange: 'today' | 'week' | 'month' | 'year' = 'week'): Promise<DashboardStats> {
    return apiClient<DashboardStats>(`/dashboard/user/${userId}/stats?range=${timeRange}`);
  },

  // Récupérer l'historique des tâches sur une période
  async getTaskTimeline(
    startDate: string,
    endDate: string,
    interval: 'day' | 'week' | 'month' = 'day'
  ): Promise<TaskTimeline[]> {
    return apiClient<TaskTimeline[]>(
      `/dashboard/timeline?startDate=${startDate}&endDate=${endDate}&interval=${interval}`
    );
  },

  // Récupérer les tâches récentes
  async getRecentTasks(limit: number = 5): Promise<any[]> {
    return apiClient<any[]>(`/dashboard/recent-tasks?limit=${limit}`);
  },

  // Récupérer les messages récents
  async getRecentMessages(limit: number = 5): Promise<any[]> {
    return apiClient<any[]>(`/dashboard/recent-messages?limit=${limit}`);
  },

  // Récupérer les activités récentes
  async getRecentActivities(limit: number = 10): Promise<Array<{
    id: string;
    type: string;
    description: string;
    userId: string;
    userName: string;
    userAvatar?: string;
    timestamp: string;
    metadata?: Record<string, any>;
  }>> {
    return apiClient(`/dashboard/activities?limit=${limit}`);
  },

  // Récupérer les indicateurs de performance clés (KPIs)
  async getKPIs(): Promise<{
    taskCompletionRate: number;
    onTimeDelivery: number;
    teamProductivity: number;
    customerSatisfaction?: number;
  }> {
    return apiClient('/dashboard/kpis');
  },

  // Récupérer les données pour les graphiques
  async getChartData(chartType: 'tasksByStatus' | 'tasksByPriority' | 'tasksOverTime' | 'teamPerformance', options: Record<string, any> = {}): Promise<any> {
    const queryParams = new URLSearchParams();
    
    // Ajouter les options aux paramètres de requête
    Object.entries(options).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        queryParams.append(key, String(value));
      }
    });

    return apiClient(`/dashboard/charts/${chartType}?${queryParams.toString()}`);
  },

  // Récupérer les tâches en retard
  async getOverdueTasks(): Promise<Array<{
    id: string;
    title: string;
    dueDate: string;
    priority: 'low' | 'medium' | 'high' | 'urgent';
    assignedTo?: {
      id: string;
      name: string;
      avatar?: string;
    };
  }>> {
    return apiClient('/dashboard/overdue-tasks');
  },

  // Récupérer les tâches à venir (échéances proches)
  async getUpcomingTasks(daysAhead: number = 7): Promise<Array<{
    id: string;
    title: string;
    dueDate: string;
    priority: 'low' | 'medium' | 'high' | 'urgent';
    status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
    assignedTo?: {
      id: string;
      name: string;
      avatar?: string;
    };
  }>> {
    return apiClient(`/dashboard/upcoming-tasks?daysAhead=${daysAhead}`);
  },
};

export default dashboardService;
