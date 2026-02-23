import { useState, useEffect } from "react";
import { getWorkers, createWorker, deleteWorker } from "../services/api";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "../components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/table";
import { Plus, MoreVertical, Search, UserCog, Phone, Mail } from "lucide-react";
import { toast } from "sonner";

const Workers = () => {
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    phone: ""
  });

  useEffect(() => {
    fetchWorkers();
  }, []);

  const fetchWorkers = async () => {
    try {
      const response = await getWorkers();
      setWorkers(response.data);
    } catch (error) {
      toast.error("Hiba a dolgozók betöltésekor");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await createWorker(formData);
      toast.success("Dolgozó sikeresen létrehozva!");
      setDialogOpen(false);
      resetForm();
      fetchWorkers();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Hiba történt");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Biztosan törölni szeretné ezt a dolgozót?")) return;
    try {
      await deleteWorker(id);
      toast.success("Dolgozó sikeresen törölve!");
      fetchWorkers();
    } catch (error) {
      toast.error("Hiba a törlés során");
    }
  };

  const resetForm = () => {
    setFormData({
      name: "",
      email: "",
      password: "",
      phone: ""
    });
  };

  const filteredWorkers = workers.filter(w =>
    w.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    w.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-yellow-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="workers-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white uppercase tracking-tight" style={{ fontFamily: 'var(--font-heading)' }}>
            Dolgozók
          </h1>
          <p className="text-zinc-500 mt-1">Villanyszerelők kezelése</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetForm(); }}>
          <DialogTrigger asChild>
            <Button className="bg-yellow-500 text-black hover:bg-yellow-400 font-bold uppercase tracking-wider text-sm" data-testid="add-worker-btn">
              <Plus className="h-4 w-4 mr-2" />
              Új dolgozó
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-zinc-900 border-zinc-800">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold text-white uppercase tracking-tight" style={{ fontFamily: 'var(--font-heading)' }}>
                Új dolgozó hozzáadása
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 mt-4">
              <div>
                <Label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Név</Label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="pl. Kovács János"
                  required
                  className="bg-zinc-950 border-zinc-800 text-white mt-1.5"
                  data-testid="worker-name-input"
                />
              </div>
              <div>
                <Label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Email</Label>
                <Input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="pelda@email.hu"
                  required
                  className="bg-zinc-950 border-zinc-800 text-white mt-1.5"
                  data-testid="worker-email-input"
                />
              </div>
              <div>
                <Label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Jelszó</Label>
                <Input
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  placeholder="••••••••"
                  required
                  className="bg-zinc-950 border-zinc-800 text-white mt-1.5"
                  data-testid="worker-password-input"
                />
              </div>
              <div>
                <Label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Telefonszám</Label>
                <Input
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="+36 30 123 4567"
                  className="bg-zinc-950 border-zinc-800 text-white mt-1.5"
                  data-testid="worker-phone-input"
                />
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <Button type="button" variant="ghost" onClick={() => setDialogOpen(false)} className="text-zinc-400">
                  Mégse
                </Button>
                <Button type="submit" className="bg-yellow-500 text-black hover:bg-yellow-400 font-bold" data-testid="worker-submit-btn">
                  Létrehozás
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
        <Input
          placeholder="Keresés név vagy email alapján..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10 bg-zinc-900 border-zinc-800 text-white"
          data-testid="workers-search-input"
        />
      </div>

      {/* Workers Table */}
      {filteredWorkers.length > 0 ? (
        <Card className="bg-zinc-900 border-zinc-800 overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-zinc-800 hover:bg-transparent">
                  <TableHead className="text-xs font-bold uppercase tracking-wider text-zinc-500">Dolgozó</TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-wider text-zinc-500">Elérhetőség</TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-wider text-zinc-500">Regisztráció</TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-wider text-zinc-500 text-right">Műveletek</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredWorkers.map((worker) => (
                  <TableRow key={worker.id} className="border-zinc-800 hover:bg-zinc-800/50" data-testid={`worker-row-${worker.id}`}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center">
                          <span className="text-sm font-bold text-yellow-500">
                            {worker.name.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <span className="font-medium text-white">{worker.name}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-sm text-zinc-400">
                          <Mail className="h-3 w-3" />
                          {worker.email}
                        </div>
                        {worker.phone && (
                          <div className="flex items-center gap-2 text-sm text-zinc-400">
                            <Phone className="h-3 w-3" />
                            {worker.phone}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-zinc-400">
                      {new Date(worker.created_at).toLocaleDateString("hu-HU")}
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-zinc-500 hover:text-white">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="bg-zinc-900 border-zinc-800">
                          <DropdownMenuItem onClick={() => handleDelete(worker.id)} className="text-red-400">
                            Törlés
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Card>
      ) : (
        <Card className="bg-zinc-900 border-zinc-800">
          <CardContent className="py-12 text-center">
            <UserCog className="h-12 w-12 text-zinc-700 mx-auto mb-4" />
            <p className="text-zinc-500">Nincs megjeleníthető dolgozó</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default Workers;
