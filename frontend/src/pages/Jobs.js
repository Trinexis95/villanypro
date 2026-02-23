import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { getJobs, createJob, updateJob, deleteJob, getCustomers, getWorkers } from "../services/api";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { Badge } from "../components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "../components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../components/ui/dropdown-menu";
import { Plus, MoreVertical, Search, Filter, Briefcase, MapPin, User, Calendar } from "lucide-react";
import { toast } from "sonner";

const Jobs = () => {
  const { user } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingJob, setEditingJob] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    customer_id: "",
    address: "",
    scheduled_date: "",
    scheduled_time: "",
    estimated_hours: "",
    assigned_worker_id: "",
    priority: "normal"
  });

  const canEdit = user?.role === "admin" || user?.role === "worker";

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [jobsRes] = await Promise.all([getJobs()]);
      setJobs(jobsRes.data);

      if (canEdit) {
        const [customersRes, workersRes] = await Promise.all([
          getCustomers().catch(() => ({ data: [] })),
          user?.role === "admin" ? getWorkers().catch(() => ({ data: [] })) : Promise.resolve({ data: [] })
        ]);
        setCustomers(customersRes.data);
        setWorkers(workersRes.data);
      }
    } catch (error) {
      toast.error("Hiba az adatok betöltésekor");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const submitData = {
        ...formData,
        estimated_hours: formData.estimated_hours ? parseFloat(formData.estimated_hours) : null
      };

      if (editingJob) {
        await updateJob(editingJob.id, submitData);
        toast.success("Munka sikeresen frissítve!");
      } else {
        await createJob(submitData);
        toast.success("Munka sikeresen létrehozva!");
      }
      setDialogOpen(false);
      resetForm();
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Hiba történt");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Biztosan törölni szeretné ezt a munkát?")) return;
    try {
      await deleteJob(id);
      toast.success("Munka sikeresen törölve!");
      fetchData();
    } catch (error) {
      toast.error("Hiba a törlés során");
    }
  };

  const handleStatusChange = async (id, newStatus) => {
    try {
      await updateJob(id, { status: newStatus });
      toast.success("Státusz frissítve!");
      fetchData();
    } catch (error) {
      toast.error("Hiba a státusz frissítésekor");
    }
  };

  const resetForm = () => {
    setFormData({
      title: "",
      description: "",
      customer_id: "",
      address: "",
      scheduled_date: "",
      scheduled_time: "",
      estimated_hours: "",
      assigned_worker_id: "",
      priority: "normal"
    });
    setEditingJob(null);
  };

  const openEditDialog = (job) => {
    setEditingJob(job);
    setFormData({
      title: job.title,
      description: job.description,
      customer_id: job.customer_id,
      address: job.address,
      scheduled_date: job.scheduled_date || "",
      scheduled_time: job.scheduled_time || "",
      estimated_hours: job.estimated_hours?.toString() || "",
      assigned_worker_id: job.assigned_worker_id || "",
      priority: job.priority
    });
    setDialogOpen(true);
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

  const getPriorityBadge = (priority) => {
    const priorityMap = {
      low: { label: "Alacsony", class: "priority-low" },
      normal: { label: "Normál", class: "priority-normal" },
      high: { label: "Magas", class: "priority-high" },
      urgent: { label: "Sürgős", class: "priority-urgent" }
    };
    const p = priorityMap[priority] || { label: priority, class: "priority-normal" };
    return <Badge className={`${p.class} text-xs`}>{p.label}</Badge>;
  };

  const filteredJobs = jobs.filter(job => {
    const matchesSearch = job.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      job.customer_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      job.address.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || job.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-yellow-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="jobs-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white uppercase tracking-tight" style={{ fontFamily: 'var(--font-heading)' }}>
            Munkák
          </h1>
          <p className="text-zinc-500 mt-1">Munkák kezelése és nyomon követése</p>
        </div>
        {canEdit && (
          <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetForm(); }}>
            <DialogTrigger asChild>
              <Button className="bg-yellow-500 text-black hover:bg-yellow-400 font-bold uppercase tracking-wider text-sm" data-testid="add-job-btn">
                <Plus className="h-4 w-4 mr-2" />
                Új munka
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-zinc-900 border-zinc-800 max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="text-xl font-bold text-white uppercase tracking-tight" style={{ fontFamily: 'var(--font-heading)' }}>
                  {editingJob ? "Munka szerkesztése" : "Új munka létrehozása"}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <Label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Munka címe</Label>
                    <Input
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      placeholder="pl. Kapcsolótábla csere"
                      required
                      className="bg-zinc-950 border-zinc-800 text-white mt-1.5"
                      data-testid="job-title-input"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <Label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Leírás</Label>
                    <Textarea
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      placeholder="Munka részletes leírása..."
                      required
                      className="bg-zinc-950 border-zinc-800 text-white mt-1.5 min-h-[100px]"
                      data-testid="job-description-input"
                    />
                  </div>
                  <div>
                    <Label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Ügyfél</Label>
                    <Select value={formData.customer_id} onValueChange={(value) => setFormData({ ...formData, customer_id: value })}>
                      <SelectTrigger className="bg-zinc-950 border-zinc-800 text-white mt-1.5" data-testid="job-customer-select">
                        <SelectValue placeholder="Válasszon ügyfelet" />
                      </SelectTrigger>
                      <SelectContent className="bg-zinc-900 border-zinc-800">
                        {customers.map((c) => (
                          <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Cím</Label>
                    <Input
                      value={formData.address}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                      placeholder="pl. Budapest, Fő utca 1."
                      required
                      className="bg-zinc-950 border-zinc-800 text-white mt-1.5"
                      data-testid="job-address-input"
                    />
                  </div>
                  <div>
                    <Label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Ütemezett dátum</Label>
                    <Input
                      type="date"
                      value={formData.scheduled_date}
                      onChange={(e) => setFormData({ ...formData, scheduled_date: e.target.value })}
                      className="bg-zinc-950 border-zinc-800 text-white mt-1.5"
                      data-testid="job-date-input"
                    />
                  </div>
                  <div>
                    <Label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Időpont</Label>
                    <Input
                      type="time"
                      value={formData.scheduled_time}
                      onChange={(e) => setFormData({ ...formData, scheduled_time: e.target.value })}
                      className="bg-zinc-950 border-zinc-800 text-white mt-1.5"
                      data-testid="job-time-input"
                    />
                  </div>
                  <div>
                    <Label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Becsült órák</Label>
                    <Input
                      type="number"
                      step="0.5"
                      value={formData.estimated_hours}
                      onChange={(e) => setFormData({ ...formData, estimated_hours: e.target.value })}
                      placeholder="pl. 4"
                      className="bg-zinc-950 border-zinc-800 text-white mt-1.5"
                      data-testid="job-hours-input"
                    />
                  </div>
                  <div>
                    <Label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Prioritás</Label>
                    <Select value={formData.priority} onValueChange={(value) => setFormData({ ...formData, priority: value })}>
                      <SelectTrigger className="bg-zinc-950 border-zinc-800 text-white mt-1.5" data-testid="job-priority-select">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-zinc-900 border-zinc-800">
                        <SelectItem value="low">Alacsony</SelectItem>
                        <SelectItem value="normal">Normál</SelectItem>
                        <SelectItem value="high">Magas</SelectItem>
                        <SelectItem value="urgent">Sürgős</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {user?.role === "admin" && (
                    <div>
                      <Label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Hozzárendelt dolgozó</Label>
                      <Select value={formData.assigned_worker_id || undefined} onValueChange={(value) => setFormData({ ...formData, assigned_worker_id: value === "none" ? "" : value })}>
                        <SelectTrigger className="bg-zinc-950 border-zinc-800 text-white mt-1.5" data-testid="job-worker-select">
                          <SelectValue placeholder="Válasszon dolgozót" />
                        </SelectTrigger>
                        <SelectContent className="bg-zinc-900 border-zinc-800">
                          <SelectItem value="none">Nincs hozzárendelve</SelectItem>
                          {workers.map((w) => (
                            <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>
                <div className="flex justify-end gap-2 pt-4">
                  <Button type="button" variant="ghost" onClick={() => setDialogOpen(false)} className="text-zinc-400">
                    Mégse
                  </Button>
                  <Button type="submit" className="bg-yellow-500 text-black hover:bg-yellow-400 font-bold" data-testid="job-submit-btn">
                    {editingJob ? "Mentés" : "Létrehozás"}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
          <Input
            placeholder="Keresés..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 bg-zinc-900 border-zinc-800 text-white"
            data-testid="jobs-search-input"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-48 bg-zinc-900 border-zinc-800 text-white" data-testid="jobs-status-filter">
            <Filter className="h-4 w-4 mr-2" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-zinc-900 border-zinc-800">
            <SelectItem value="all">Minden státusz</SelectItem>
            <SelectItem value="pending">Függőben</SelectItem>
            <SelectItem value="scheduled">Ütemezve</SelectItem>
            <SelectItem value="in_progress">Folyamatban</SelectItem>
            <SelectItem value="completed">Befejezve</SelectItem>
            <SelectItem value="cancelled">Törölve</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Jobs Grid */}
      {filteredJobs.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredJobs.map((job) => (
            <Card key={job.id} className="bg-zinc-900 border-zinc-800 card-hover" data-testid={`job-card-${job.id}`}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-8 h-8 rounded-sm bg-yellow-500/10 flex items-center justify-center flex-shrink-0">
                      <Briefcase className="h-4 w-4 text-yellow-500" />
                    </div>
                    <CardTitle className="text-base font-semibold text-white truncate">{job.title}</CardTitle>
                  </div>
                  {canEdit && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-zinc-500 hover:text-white" data-testid={`job-menu-${job.id}`}>
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="bg-zinc-900 border-zinc-800">
                        <DropdownMenuItem onClick={() => openEditDialog(job)} className="text-zinc-300 hover:text-white">
                          Szerkesztés
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleStatusChange(job.id, "in_progress")} className="text-cyan-400">
                          Indítás
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleStatusChange(job.id, "completed")} className="text-green-400">
                          Befejezés
                        </DropdownMenuItem>
                        {user?.role === "admin" && (
                          <DropdownMenuItem onClick={() => handleDelete(job.id)} className="text-red-400">
                            Törlés
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-zinc-400 line-clamp-2">{job.description}</p>
                <div className="space-y-2 text-xs">
                  <div className="flex items-center gap-2 text-zinc-500">
                    <User className="h-3 w-3" />
                    <span>{job.customer_name || "Nincs ügyfél"}</span>
                  </div>
                  <div className="flex items-center gap-2 text-zinc-500">
                    <MapPin className="h-3 w-3" />
                    <span className="truncate">{job.address}</span>
                  </div>
                  {job.scheduled_date && (
                    <div className="flex items-center gap-2 text-zinc-500">
                      <Calendar className="h-3 w-3" />
                      <span>{job.scheduled_date} {job.scheduled_time}</span>
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2 pt-2">
                  {getStatusBadge(job.status)}
                  {getPriorityBadge(job.priority)}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="bg-zinc-900 border-zinc-800">
          <CardContent className="py-12 text-center">
            <Briefcase className="h-12 w-12 text-zinc-700 mx-auto mb-4" />
            <p className="text-zinc-500">Nincs megjeleníthető munka</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default Jobs;
