import { UserRole } from "./auth";

declare module "@/pages/Calendar" {
  const Calendar: React.ComponentType;
  export default Calendar;
}

declare module "@/pages/Tasks" {
  const Tasks: React.ComponentType;
  export default Tasks;
}

declare module "@/pages/Documents" {
  const Documents: React.ComponentType;
  export default Documents;
}

declare module "@/pages/Reports" {
  const Reports: React.ComponentType;
  export default Reports;
}

declare module "@/pages/Settings" {
  const Settings: React.ComponentType;
  export default Settings;
}

declare module "@/pages/Help" {
  const Help: React.ComponentType;
  export default Help;
}

declare module "@/pages/admin/Users" {
  const Users: React.ComponentType;
  export default Users;
}

declare module "@/pages/admin/Roles" {
  const Roles: React.ComponentType;
  export default Roles;
}

declare module "@/pages/admin/Permissions" {
  const Permissions: React.ComponentType;
  export default Permissions;
}

declare module "@/pages/admin/AdminSettings" {
  const AdminSettings: React.ComponentType;
  export default AdminSettings;
}
