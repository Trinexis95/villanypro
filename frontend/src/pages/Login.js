import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Zap, Eye, EyeOff, AlertCircle } from "lucide-react";
import { toast } from "sonner";

const Login = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await login(email, password);
      toast.success("Sikeres bejelentkezés!");
      navigate("/dashboard");
    } catch (err) {
      const message = err.response?.data?.detail || "Hibás email vagy jelszó";
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#09090b] flex">
      {/* Left side - Image */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: "url('https://images.pexels.com/photos/8488029/pexels-photo-8488029.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940')"
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 to-black/40" />
        <div className="relative z-10 flex flex-col justify-end p-12">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 rounded-sm bg-yellow-500 flex items-center justify-center">
              <Zap className="h-7 w-7 text-black" />
            </div>
            <h1 className="text-3xl font-black text-white tracking-tight uppercase" style={{ fontFamily: 'var(--font-heading)' }}>
              VillanyPro
            </h1>
          </div>
          <p className="text-xl text-zinc-300 max-w-md" style={{ fontFamily: 'var(--font-heading)' }}>
            Professzionális cégirányítási rendszer villanyszerelő vállalkozások számára
          </p>
          <div className="mt-8 grid grid-cols-3 gap-4">
            <div className="bg-black/50 backdrop-blur-sm border border-zinc-800 rounded-sm p-4">
              <p className="text-2xl font-bold text-yellow-500">100+</p>
              <p className="text-xs text-zinc-500 uppercase tracking-wider">Aktív felhasználó</p>
            </div>
            <div className="bg-black/50 backdrop-blur-sm border border-zinc-800 rounded-sm p-4">
              <p className="text-2xl font-bold text-yellow-500">5000+</p>
              <p className="text-xs text-zinc-500 uppercase tracking-wider">Elvégzett munka</p>
            </div>
            <div className="bg-black/50 backdrop-blur-sm border border-zinc-800 rounded-sm p-4">
              <p className="text-2xl font-bold text-yellow-500">98%</p>
              <p className="text-xs text-zinc-500 uppercase tracking-wider">Elégedettség</p>
            </div>
          </div>
        </div>
      </div>

      {/* Right side - Login form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-3 mb-8 justify-center">
            <div className="w-12 h-12 rounded-sm bg-yellow-500 flex items-center justify-center">
              <Zap className="h-7 w-7 text-black" />
            </div>
            <h1 className="text-2xl font-black text-white tracking-tight uppercase" style={{ fontFamily: 'var(--font-heading)' }}>
              VillanyPro
            </h1>
          </div>

          <div className="bg-zinc-900 border border-zinc-800 rounded-md p-8">
            <h2 className="text-2xl font-bold text-white mb-2 uppercase tracking-tight" style={{ fontFamily: 'var(--font-heading)' }}>
              Bejelentkezés
            </h2>
            <p className="text-zinc-500 mb-6">
              Üdvözöljük! Kérjük, jelentkezzen be a folytatáshoz.
            </p>

            {error && (
              <div className="mb-4 p-3 bg-red-900/20 border border-red-900/50 rounded-sm flex items-center gap-2 text-red-400">
                <AlertCircle className="h-4 w-4" />
                <span className="text-sm">{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="email" className="text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1.5 block">
                  Email cím
                </Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="pelda@email.hu"
                  required
                  className="bg-zinc-950 border-zinc-800 text-white placeholder:text-zinc-600 focus:border-yellow-500 focus:ring-1 focus:ring-yellow-500 h-11 rounded-sm"
                  data-testid="login-email-input"
                />
              </div>

              <div>
                <Label htmlFor="password" className="text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1.5 block">
                  Jelszó
                </Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    className="bg-zinc-950 border-zinc-800 text-white placeholder:text-zinc-600 focus:border-yellow-500 focus:ring-1 focus:ring-yellow-500 h-11 rounded-sm pr-10"
                    data-testid="login-password-input"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="w-full bg-yellow-500 text-black hover:bg-yellow-400 font-bold uppercase tracking-wider text-sm h-11 rounded-sm"
                data-testid="login-submit-btn"
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <span className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-black"></span>
                    Bejelentkezés...
                  </span>
                ) : (
                  "Bejelentkezés"
                )}
              </Button>
            </form>

            <div className="mt-6 text-center">
              <p className="text-zinc-500 text-sm">
                Még nincs fiókja?{" "}
                <Link to="/register" className="text-yellow-500 hover:text-yellow-400 font-medium">
                  Regisztráció
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
