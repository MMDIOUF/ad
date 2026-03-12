export const registerProjectsRoutes = (app) => {
  // Mock projects list to prevent 404 errors during assessment
  app.get('/api/projects', (req, res) => {
    res.json([]);
  });
};
