import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Zap, Eye, EyeOff, AlertCircle } from "lucide-react";
import { toast } from "sonner";

const Register = () => {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    phone: "",
    role: "customer"
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (formData.password !== formData.confirmPassword) {
      setError("A jelszavak nem egyeznek");
      return;
    }

    if (formData.password.length < 6) {
      setError("A jelszónak legalább 6 karakter hosszúnak kell lennie");
      return;
    }

    setLoading(true);

    try {
      await register(formData.name, formData.email, formData.password, formData.phone, formData.role);
      toast.success("Sikeres regisztráció!");
      navigate("/dashboard");
    } catch (err) {
      const message = err.response?.data?.detail || "Hiba történt a regisztráció során";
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
            backgroundImage: "url('https://images.pexels.com/photos/27928762/pexels-photo-27928762.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940')"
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
            Csatlakozzon hozzánk és kezdje el használni a legmodernebb cégirányítási rendszert
          </p>
        </div>
      </div>

      {/* Right side - Register form */}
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
              Regisztráció
            </h2>
            <p className="text-zinc-500 mb-6">
              Hozzon létre egy új fiókot a rendszer használatához.
            </p>

            {error && (
              <div className="mb-4 p-3 bg-red-900/20 border border-red-900/50 rounded-sm flex items-center gap-2 text-red-400">
                <AlertCircle className="h-4 w-4" />
                <span className="text-sm">{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="name" className="text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1.5 block">
                  Teljes név
                </Label>
                <Input
                  id="name"
                  name="name"
                  type="text"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Kovács János"
                  required
                  className="bg-zinc-950 border-zinc-800 text-white placeholder:text-zinc-600 focus:border-yellow-500 focus:ring-1 focus:ring-yellow-500 h-11 rounded-sm"
                  data-testid="register-name-input"
                />
              </div>

              <div>
                <Label htmlFor="email" className="text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1.5 block">
                  Email cím
                </Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="pelda@email.hu"
                  required
                  className="bg-zinc-950 border-zinc-800 text-white placeholder:text-zinc-600 focus:border-yellow-500 focus:ring-1 focus:ring-yellow-500 h-11 rounded-sm"
                  data-testid="register-email-input"
                />
              </div>

              <div>
                <Label htmlFor="phone" className="text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1.5 block">
                  Telefonszám
                </Label>
                <Input
                  id="phone"
                  name="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="+36 30 123 4567"
                  className="bg-zinc-950 border-zinc-800 text-white placeholder:text-zinc-600 focus:border-yellow-500 focus:ring-1 focus:ring-yellow-500 h-11 rounded-sm"
                  data-testid="register-phone-input"
                />
              </div>

              <div>
                <Label htmlFor="role" className="text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1.5 block">
                  Felhasználó típusa
                </Label>
                <Select value={formData.role} onValueChange={(value) => setFormData({ ...formData, role: value })}>
                  <SelectTrigger className="bg-zinc-950 border-zinc-800 text-white h-11 rounded-sm" data-testid="register-role-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-900 border-zinc-800">
                    <SelectItem value="customer">Ügyfél</SelectItem>
                    <SelectItem value="worker">Dolgozó</SelectItem>
                    <SelectItem value="admin">Adminisztrátor</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="password" className="text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1.5 block">
                  Jelszó
                </Label>
                <div className="relative">
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="••••••••"
                    required
                    className="bg-zinc-950 border-zinc-800 text-white placeholder:text-zinc-600 focus:border-yellow-500 focus:ring-1 focus:ring-yellow-500 h-11 rounded-sm pr-10"
                    data-testid="register-password-input"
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

              <div>
                <Label htmlFor="confirmPassword" className="text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1.5 block">
                  Jelszó megerősítése
                </Label>
                <Input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showPassword ? "text" : "password"}
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder="••••••••"
                  required
                  className="bg-zinc-950 border-zinc-800 text-white placeholder:text-zinc-600 focus:border-yellow-500 focus:ring-1 focus:ring-yellow-500 h-11 rounded-sm"
                  data-testid="register-confirm-password-input"
                />
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="w-full bg-yellow-500 text-black hover:bg-yellow-400 font-bold uppercase tracking-wider text-sm h-11 rounded-sm"
                data-testid="register-submit-btn"
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <span className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-black"></span>
                    Regisztráció...
                  </span>
                ) : (
                  "Regisztráció"
                )}
              </Button>
            </form>

            <div className="mt-6 text-center">
              <p className="text-zinc-500 text-sm">
                Már van fiókja?{" "}
                <Link to="/login" className="text-yellow-500 hover:text-yellow-400 font-medium">
                  Bejelentkezés
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
