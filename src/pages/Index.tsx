import { Layout } from "@/components/Layout";
import { Dashboard } from "@/components/Dashboard";

const Index = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 to-blue-950 p-4">
      <div className="w-full max-w-screen-lg bg-white rounded-2xl shadow-2xl p-4 md:p-6">
        <Layout>
          <Dashboard />
        </Layout>
      </div>
    </div>
  );
};

export default Index;
