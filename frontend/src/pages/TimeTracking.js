import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { getTimeEntries, createTimeEntry, deleteTimeEntry, getJobs } from "../services/api";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "../components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/table";
import { Plus, Clock, Trash2, Briefcase, Calendar } from "lucide-react";
import { toast } from "sonner";

const TimeTracking = () => {
  const { user } = useAuth();
  const [entries, setEntries] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    job_id: "",
    date: new Date().toISOString().split("T")[0],
    hours: "",
    description: ""
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [entriesRes, jobsRes] = await Promise.all([
        getTimeEntries(),
        getJobs()
      ]);
      setEntries(entriesRes.data);
      setJobs(jobsRes.data.filter(j => j.status !== "completed" && j.status !== "cancelled"));
    } catch (error) {
      toast.error("Hiba az adatok betöltésekor");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await createTimeEntry({
        ...formData,
        hours: parseFloat(formData.hours)
      });
      toast.success("Munkaidő rögzítve!");
      setDialogOpen(false);
      resetForm();
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Hiba történt");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Biztosan törölni szeretné ezt a bejegyzést?")) return;
    try {
      await deleteTimeEntry(id);
      toast.success("Bejegyzés törölve!");
      fetchData();
    } catch (error) {
      toast.error("Hiba a törlés során");
    }
  };

  const resetForm = () => {
    setFormData({
      job_id: "",
      date: new Date().toISOString().split("T")[0],
      hours: "",
      description: ""
    });
  };

  // Calculate totals
  const totalHours = entries.reduce((sum, e) => sum + e.hours, 0);
  const thisWeekEntries = entries.filter(e => {
    const entryDate = new Date(e.date);
    const now = new Date();
    const weekStart = new Date(now.setDate(now.getDate() - now.getDay()));
    return entryDate >= weekStart;
  });
  const weekHours = thisWeekEntries.reduce((sum, e) => sum + e.hours, 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-yellow-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="time-tracking-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white uppercase tracking-tight" style={{ fontFamily: 'var(--font-heading)' }}>
            Munkaidő
          </h1>
          <p className="text-zinc-500 mt-1">Munkaidő nyilvántartás</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetForm(); }}>
          <DialogTrigger asChild>
            <Button className="bg-yellow-500 text-black hover:bg-yellow-400 font-bold uppercase tracking-wider text-sm" data-testid="add-time-entry-btn">
              <Plus className="h-4 w-4 mr-2" />
              Új bejegyzés
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-zinc-900 border-zinc-800">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold text-white uppercase tracking-tight" style={{ fontFamily: 'var(--font-heading)' }}>
                Munkaidő rögzítése
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 mt-4">
              <div>
                <Label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Munka</Label>
                <Select value={formData.job_id} onValueChange={(value) => setFormData({ ...formData, job_id: value })}>
                  <SelectTrigger className="bg-zinc-950 border-zinc-800 text-white mt-1.5" data-testid="time-job-select">
                    <SelectValue placeholder="Válasszon munkát" />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-900 border-zinc-800">
                    {jobs.map((job) => (
                      <SelectItem key={job.id} value={job.id}>{job.title}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Dátum</Label>
                  <Input
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    required
                    className="bg-zinc-950 border-zinc-800 text-white mt-1.5"
                    data-testid="time-date-input"
                  />
                </div>
                <div>
                  <Label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Órák</Label>
                  <Input
                    type="number"
                    step="0.5"
                    min="0.5"
                    max="24"
                    value={formData.hours}
                    onChange={(e) => setFormData({ ...formData, hours: e.target.value })}
                    placeholder="pl. 8"
                    required
                    className="bg-zinc-950 border-zinc-800 text-white mt-1.5"
                    data-testid="time-hours-input"
                  />
                </div>
              </div>
              <div>
                <Label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Megjegyzés</Label>
                <Textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Elvégzett munka leírása..."
                  className="bg-zinc-950 border-zinc-800 text-white mt-1.5"
                  data-testid="time-description-input"
                />
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <Button type="button" variant="ghost" onClick={() => setDialogOpen(false)} className="text-zinc-400">
                  Mégse
                </Button>
                <Button type="submit" className="bg-yellow-500 text-black hover:bg-yellow-400 font-bold" data-testid="time-submit-btn">
                  Rögzítés
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="bg-zinc-900 border-zinc-800">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-sm bg-yellow-500/10 flex items-center justify-center">
                <Clock className="h-6 w-6 text-yellow-500" />
              </div>
              <div>
                <p className="text-zinc-500 text-sm uppercase tracking-wider">Heti órák</p>
                <p className="text-3xl font-bold text-white" style={{ fontFamily: 'var(--font-mono)' }}>
                  {weekHours.toFixed(1)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-zinc-900 border-zinc-800">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-sm bg-cyan-500/10 flex items-center justify-center">
                <Calendar className="h-6 w-6 text-cyan-500" />
              </div>
              <div>
                <p className="text-zinc-500 text-sm uppercase tracking-wider">Összes óra</p>
                <p className="text-3xl font-bold text-white" style={{ fontFamily: 'var(--font-mono)' }}>
                  {totalHours.toFixed(1)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-zinc-900 border-zinc-800">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-sm bg-emerald-500/10 flex items-center justify-center">
                <Briefcase className="h-6 w-6 text-emerald-500" />
              </div>
              <div>
                <p className="text-zinc-500 text-sm uppercase tracking-wider">Bejegyzések</p>
                <p className="text-3xl font-bold text-white" style={{ fontFamily: 'var(--font-mono)' }}>
                  {entries.length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Time Entries Table */}
      {entries.length > 0 ? (
        <Card className="bg-zinc-900 border-zinc-800 overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-zinc-800 hover:bg-transparent">
                  <TableHead className="text-xs font-bold uppercase tracking-wider text-zinc-500">Dátum</TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-wider text-zinc-500">Munka</TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-wider text-zinc-500">Órák</TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-wider text-zinc-500">Megjegyzés</TableHead>
                  {user?.role === "admin" && (
                    <TableHead className="text-xs font-bold uppercase tracking-wider text-zinc-500">Dolgozó</TableHead>
                  )}
                  <TableHead className="text-xs font-bold uppercase tracking-wider text-zinc-500 text-right">Műveletek</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {entries.map((entry) => (
                  <TableRow key={entry.id} className="border-zinc-800 hover:bg-zinc-800/50" data-testid={`time-entry-row-${entry.id}`}>
                    <TableCell className="font-mono text-zinc-300">{entry.date}</TableCell>
                    <TableCell className="text-white">{entry.job_title || "-"}</TableCell>
                    <TableCell>
                      <span className="font-mono font-bold text-yellow-500">{entry.hours} óra</span>
                    </TableCell>
                    <TableCell className="text-zinc-400 max-w-[200px] truncate">{entry.description || "-"}</TableCell>
                    {user?.role === "admin" && (
                      <TableCell className="text-zinc-300">{entry.worker_name}</TableCell>
                    )}
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(entry.id)}
                        className="h-8 w-8 text-zinc-500 hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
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
            <Clock className="h-12 w-12 text-zinc-700 mx-auto mb-4" />
            <p className="text-zinc-500">Nincs megjeleníthető bejegyzés</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default TimeTracking;
