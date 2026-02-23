import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  LayoutDashboard,
  Briefcase,
  Users,
  FileText,
  Receipt,
  Package,
  UserCog,
  Clock,
  Calendar,
  LogOut,
  Menu,
  X,
  Zap,
  ChevronRight
} from "lucide-react";
import { Button } from "./ui/button";
import { ScrollArea } from "./ui/scroll-area";

const Layout = ({ children }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const menuItems = [
    { path: "/dashboard", label: "Irányítópult", icon: LayoutDashboard, roles: ["admin", "worker", "customer"] },
    { path: "/jobs", label: "Munkák", icon: Briefcase, roles: ["admin", "worker", "customer"] },
    { path: "/customers", label: "Ügyfelek", icon: Users, roles: ["admin", "worker"] },
    { path: "/quotes", label: "Ajánlatok", icon: FileText, roles: ["admin", "worker", "customer"] },
    { path: "/invoices", label: "Számlák", icon: Receipt, roles: ["admin", "worker", "customer"] },
    { path: "/inventory", label: "Raktár", icon: Package, roles: ["admin", "worker"] },
    { path: "/workers", label: "Dolgozók", icon: UserCog, roles: ["admin"] },
    { path: "/time-tracking", label: "Munkaidő", icon: Clock, roles: ["admin", "worker"] },
    { path: "/calendar", label: "Naptár", icon: Calendar, roles: ["admin", "worker", "customer"] },
  ];

  const filteredMenuItems = menuItems.filter(item => item.roles.includes(user?.role));

  const NavLink = ({ item }) => {
    const isActive = location.pathname === item.path;
    return (
      <Link
        to={item.path}
        onClick={() => setSidebarOpen(false)}
        className={`flex items-center gap-3 px-4 py-3 text-sm font-medium transition-all rounded-sm group ${
          isActive
            ? "bg-yellow-500/10 text-yellow-500 border-l-4 border-yellow-500 -ml-px"
            : "text-zinc-400 hover:text-white hover:bg-zinc-800/50"
        }`}
        data-testid={`nav-${item.path.slice(1)}`}
      >
        <item.icon className={`h-5 w-5 ${isActive ? "text-yellow-500" : "text-zinc-500 group-hover:text-zinc-300"}`} />
        <span className="uppercase tracking-wide">{item.label}</span>
        {isActive && <ChevronRight className="h-4 w-4 ml-auto" />}
      </Link>
    );
  };

  return (
    <div className="min-h-screen bg-[#09090b] flex">
      {/* Mobile sidebar backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-[#121212] border-r border-zinc-800 transform transition-transform duration-200 ease-in-out ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="h-16 flex items-center gap-3 px-6 border-b border-zinc-800">
            <div className="w-10 h-10 rounded-sm bg-yellow-500 flex items-center justify-center">
              <Zap className="h-6 w-6 text-black" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white tracking-tight" style={{ fontFamily: 'var(--font-heading)' }}>
                VILLANYPRO
              </h1>
              <p className="text-[10px] text-zinc-500 uppercase tracking-widest">Cégirányítás</p>
            </div>
          </div>

          {/* Navigation */}
          <ScrollArea className="flex-1 py-4">
            <nav className="space-y-1 px-2">
              {filteredMenuItems.map((item) => (
                <NavLink key={item.path} item={item} />
              ))}
            </nav>
          </ScrollArea>

          {/* User info & Logout */}
          <div className="p-4 border-t border-zinc-800">
            <div className="flex items-center gap-3 mb-4 px-2">
              <div className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center">
                <span className="text-sm font-bold text-yellow-500">
                  {user?.name?.charAt(0)?.toUpperCase() || "U"}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white truncate">{user?.name}</p>
                <p className="text-xs text-zinc-500 capitalize">{user?.role === "admin" ? "Adminisztrátor" : user?.role === "worker" ? "Dolgozó" : "Ügyfél"}</p>
              </div>
            </div>
            <Button
              variant="ghost"
              className="w-full justify-start text-zinc-400 hover:text-white hover:bg-zinc-800"
              onClick={handleLogout}
              data-testid="logout-btn"
            >
              <LogOut className="h-4 w-4 mr-2" />
              Kijelentkezés
            </Button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-h-screen overflow-hidden">
        {/* Top bar */}
        <header className="h-16 bg-[#121212] border-b border-zinc-800 flex items-center justify-between px-4 lg:px-6">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden text-zinc-400"
            onClick={() => setSidebarOpen(true)}
            data-testid="mobile-menu-btn"
          >
            <Menu className="h-6 w-6" />
          </Button>
          <div className="flex-1" />
          <div className="flex items-center gap-2">
            <span className="text-xs text-zinc-500 uppercase tracking-wider hidden sm:block">
              {new Date().toLocaleDateString("hu-HU", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
            </span>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-auto p-4 lg:p-6">
          {children}
        </main>
      </div>
    </div>
  );
};

export default Layout;
