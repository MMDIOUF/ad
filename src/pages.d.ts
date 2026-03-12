declare module '*.tsx' {
  const content: any;
  export default content;
}

declare module '*.module.css' {
  const classes: { [key: string]: string };
  export default classes;
}

declare module './pages/Dashboard';
declare module './pages/Calendar';
declare module './pages/Tasks';
declare module './pages/Documents';
declare module './pages/Reports';
declare module './pages/Settings';
declare module './pages/Help';
declare module './pages/admin/Users';
declare module './pages/admin/Roles';
declare module './pages/admin/Permissions';
declare module './pages/admin/AdminSettings';
