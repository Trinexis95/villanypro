import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { getDashboardStats, getRecentJobs, getRevenueChart } from "../services/api";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { 
  Briefcase, 
  Users, 
  Receipt, 
  Package, 
  TrendingUp, 
  Clock, 
  AlertTriangle,
  CheckCircle,
  ArrowRight
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Link } from "react-router-dom";

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [recentJobs, setRecentJobs] = useState([]);
  const [revenueData, setRevenueData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        if (user?.role === "admin" || user?.role === "worker") {
          const [statsRes, jobsRes] = await Promise.all([
            getDashboardStats(),
            getRecentJobs(5)
          ]);
          setStats(statsRes.data);
          setRecentJobs(jobsRes.data);

          if (user?.role === "admin") {
            const revenueRes = await getRevenueChart();
            setRevenueData(revenueRes.data);
          }
        }
      } catch (error) {
        console.error("Dashboard fetch error:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user]);

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("hu-HU", {
      style: "currency",
      currency: "HUF",
      maximumFractionDigits: 0
    }).format(amount);
  };

  const getStatusBadge = (status) => {
    const statusMap = {
      pending: { label: "Függőben", class: "status-pending" },
      scheduled: { label: "Ütemezve", class: "status-scheduled" },
      in_progress: { label: "Folyamatban", class: "status-in_progress" },
      completed: { label: "Befejezve", class: "status-completed" },
      cancelled: { label: "Törölve", class: "status-cancelled" }
    };
    const s = statusMap[status] || { label: status, class: "status-pending" };
    return <Badge className={`${s.class} text-xs`}>{s.label}</Badge>;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-yellow-500"></div>
      </div>
    );
  }

  // Customer dashboard
  if (user?.role === "customer") {
    return (
      <div className="space-y-6" data-testid="customer-dashboard">
        <div>
          <h1 className="text-3xl font-bold text-white uppercase tracking-tight" style={{ fontFamily: 'var(--font-heading)' }}>
            Üdvözöljük, {user?.name}!
          </h1>
          <p className="text-zinc-500 mt-1">Ügyfél portál</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Link to="/jobs" className="block">
            <Card className="bg-zinc-900 border-zinc-800 hover:border-yellow-500/50 transition-all cursor-pointer card-hover">
              <CardContent className="p-6 flex items-center gap-4">
                <div className="w-12 h-12 rounded-sm bg-yellow-500/10 flex items-center justify-center">
                  <Briefcase className="h-6 w-6 text-yellow-500" />
                </div>
                <div>
                  <p className="text-zinc-500 text-sm uppercase tracking-wider">Munkáim</p>
                  <p className="text-2xl font-bold text-white">Megtekintés</p>
                </div>
                <ArrowRight className="h-5 w-5 text-zinc-600 ml-auto" />
              </CardContent>
            </Card>
          </Link>

          <Link to="/quotes" className="block">
            <Card className="bg-zinc-900 border-zinc-800 hover:border-yellow-500/50 transition-all cursor-pointer card-hover">
              <CardContent className="p-6 flex items-center gap-4">
                <div className="w-12 h-12 rounded-sm bg-cyan-500/10 flex items-center justify-center">
                  <Receipt className="h-6 w-6 text-cyan-500" />
                </div>
                <div>
                  <p className="text-zinc-500 text-sm uppercase tracking-wider">Ajánlataim</p>
                  <p className="text-2xl font-bold text-white">Megtekintés</p>
                </div>
                <ArrowRight className="h-5 w-5 text-zinc-600 ml-auto" />
              </CardContent>
            </Card>
          </Link>

          <Link to="/invoices" className="block">
            <Card className="bg-zinc-900 border-zinc-800 hover:border-yellow-500/50 transition-all cursor-pointer card-hover">
              <CardContent className="p-6 flex items-center gap-4">
                <div className="w-12 h-12 rounded-sm bg-emerald-500/10 flex items-center justify-center">
                  <Receipt className="h-6 w-6 text-emerald-500" />
                </div>
                <div>
                  <p className="text-zinc-500 text-sm uppercase tracking-wider">Számláim</p>
                  <p className="text-2xl font-bold text-white">Megtekintés</p>
                </div>
                <ArrowRight className="h-5 w-5 text-zinc-600 ml-auto" />
              </CardContent>
            </Card>
          </Link>
        </div>
      </div>
    );
  }

  // Admin/Worker dashboard
  return (
    <div className="space-y-6" data-testid="admin-dashboard">
      <div>
        <h1 className="text-3xl font-bold text-white uppercase tracking-tight" style={{ fontFamily: 'var(--font-heading)' }}>
          Irányítópult
        </h1>
        <p className="text-zinc-500 mt-1">Üdvözöljük, {user?.name}!</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-zinc-900 border-zinc-800 card-hover">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 rounded-sm bg-yellow-500/10 flex items-center justify-center">
                <Briefcase className="h-5 w-5 text-yellow-500" />
              </div>
              <span className="text-xs text-zinc-500 uppercase tracking-wider">Összes</span>
            </div>
            <p className="text-3xl font-bold text-white" style={{ fontFamily: 'var(--font-mono)' }}>
              {stats?.total_jobs || 0}
            </p>
            <p className="text-sm text-zinc-500 mt-1">Munka</p>
          </CardContent>
        </Card>

        <Card className="bg-zinc-900 border-zinc-800 card-hover">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 rounded-sm bg-cyan-500/10 flex items-center justify-center">
                <Clock className="h-5 w-5 text-cyan-500" />
              </div>
              <span className="text-xs text-zinc-500 uppercase tracking-wider">Aktív</span>
            </div>
            <p className="text-3xl font-bold text-white" style={{ fontFamily: 'var(--font-mono)' }}>
              {stats?.in_progress_jobs || 0}
            </p>
            <p className="text-sm text-zinc-500 mt-1">Folyamatban</p>
          </CardContent>
        </Card>

        <Card className="bg-zinc-900 border-zinc-800 card-hover">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 rounded-sm bg-emerald-500/10 flex items-center justify-center">
                <TrendingUp className="h-5 w-5 text-emerald-500" />
              </div>
              <span className="text-xs text-zinc-500 uppercase tracking-wider">Bevétel</span>
            </div>
            <p className="text-2xl font-bold text-white" style={{ fontFamily: 'var(--font-mono)' }}>
              {formatCurrency(stats?.total_revenue || 0)}
            </p>
            <p className="text-sm text-zinc-500 mt-1">Összes bevétel</p>
          </CardContent>
        </Card>

        <Card className="bg-zinc-900 border-zinc-800 card-hover">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 rounded-sm bg-orange-500/10 flex items-center justify-center">
                <AlertTriangle className="h-5 w-5 text-orange-500" />
              </div>
              <span className="text-xs text-zinc-500 uppercase tracking-wider">Figyelem</span>
            </div>
            <p className="text-3xl font-bold text-white" style={{ fontFamily: 'var(--font-mono)' }}>
              {stats?.low_stock_items || 0}
            </p>
            <p className="text-sm text-zinc-500 mt-1">Alacsony készlet</p>
          </CardContent>
        </Card>
      </div>

      {/* Second row stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-zinc-900 border-zinc-800 card-hover">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 rounded-sm bg-blue-500/10 flex items-center justify-center">
                <Users className="h-5 w-5 text-blue-500" />
              </div>
            </div>
            <p className="text-3xl font-bold text-white" style={{ fontFamily: 'var(--font-mono)' }}>
              {stats?.total_customers || 0}
            </p>
            <p className="text-sm text-zinc-500 mt-1">Ügyfelek</p>
          </CardContent>
        </Card>

        <Card className="bg-zinc-900 border-zinc-800 card-hover">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 rounded-sm bg-purple-500/10 flex items-center justify-center">
                <Users className="h-5 w-5 text-purple-500" />
              </div>
            </div>
            <p className="text-3xl font-bold text-white" style={{ fontFamily: 'var(--font-mono)' }}>
              {stats?.total_workers || 0}
            </p>
            <p className="text-sm text-zinc-500 mt-1">Dolgozók</p>
          </CardContent>
        </Card>

        <Card className="bg-zinc-900 border-zinc-800 card-hover">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 rounded-sm bg-amber-500/10 flex items-center justify-center">
                <Receipt className="h-5 w-5 text-amber-500" />
              </div>
            </div>
            <p className="text-2xl font-bold text-white" style={{ fontFamily: 'var(--font-mono)' }}>
              {formatCurrency(stats?.pending_invoices || 0)}
            </p>
            <p className="text-sm text-zinc-500 mt-1">Függő számlák</p>
          </CardContent>
        </Card>

        <Card className="bg-zinc-900 border-zinc-800 card-hover">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 rounded-sm bg-green-500/10 flex items-center justify-center">
                <CheckCircle className="h-5 w-5 text-green-500" />
              </div>
            </div>
            <p className="text-3xl font-bold text-white" style={{ fontFamily: 'var(--font-mono)' }}>
              {stats?.completed_jobs || 0}
            </p>
            <p className="text-sm text-zinc-500 mt-1">Befejezett munkák</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts and Recent Jobs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Revenue Chart - Admin only */}
        {user?.role === "admin" && (
          <Card className="lg:col-span-8 bg-zinc-900 border-zinc-800">
            <CardHeader className="border-b border-zinc-800">
              <CardTitle className="text-lg font-bold text-white uppercase tracking-tight" style={{ fontFamily: 'var(--font-heading)' }}>
                Havi bevétel
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              {revenueData.length > 0 ? (
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={revenueData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                      <XAxis dataKey="month" stroke="#71717a" fontSize={12} />
                      <YAxis stroke="#71717a" fontSize={12} tickFormatter={(value) => `${value / 1000}k`} />
                      <Tooltip
                        contentStyle={{ backgroundColor: "#18181b", border: "1px solid #27272a", borderRadius: "4px" }}
                        labelStyle={{ color: "#fff" }}
                        formatter={(value) => [formatCurrency(value), "Bevétel"]}
                      />
                      <Bar dataKey="revenue" fill="#eab308" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-[300px] flex items-center justify-center text-zinc-500">
                  Még nincs adat a megjelenítéshez
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Recent Jobs */}
        <Card className={`${user?.role === "admin" ? "lg:col-span-4" : "lg:col-span-12"} bg-zinc-900 border-zinc-800`}>
          <CardHeader className="border-b border-zinc-800">
            <CardTitle className="text-lg font-bold text-white uppercase tracking-tight flex items-center justify-between" style={{ fontFamily: 'var(--font-heading)' }}>
              Legutóbbi munkák
              <Link to="/jobs" className="text-sm text-yellow-500 hover:text-yellow-400 font-normal normal-case">
                Összes →
              </Link>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {recentJobs.length > 0 ? (
              <div className="divide-y divide-zinc-800">
                {recentJobs.map((job) => (
                  <div key={job.id} className="p-4 hover:bg-zinc-800/50 transition-colors">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-white truncate">{job.title}</p>
                        <p className="text-xs text-zinc-500 truncate">{job.customer_name}</p>
                      </div>
                      {getStatusBadge(job.status)}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 text-center text-zinc-500">
                Még nincs munka
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;
