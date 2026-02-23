import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { getInvoices, createInvoice, deleteInvoice, updateInvoiceStatus, getCustomers, getQuotes } from "../services/api";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Badge } from "../components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "../components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/table";
import { Plus, MoreVertical, Search, Receipt, Filter, Trash2 } from "lucide-react";
import { toast } from "sonner";

const Invoices = () => {
  const { user } = useAuth();
  const [invoices, setInvoices] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [quotes, setQuotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [formData, setFormData] = useState({
    customer_id: "",
    quote_id: "",
    title: "",
    items: [],
    labor_hours: "",
    hourly_rate: "8000",
    due_date: ""
  });
  const [newItem, setNewItem] = useState({ description: "", quantity: "", unit: "db", unit_price: "" });

  const canEdit = user?.role === "admin" || user?.role === "worker";

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const invoicesRes = await getInvoices();
      setInvoices(invoicesRes.data);
      if (canEdit) {
        const [customersRes, quotesRes] = await Promise.all([
          getCustomers().catch(() => ({ data: [] })),
          getQuotes().catch(() => ({ data: [] }))
        ]);
        setCustomers(customersRes.data);
        setQuotes(quotesRes.data.filter(q => q.status === "accepted"));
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
        labor_hours: formData.labor_hours ? parseFloat(formData.labor_hours) : null,
        hourly_rate: formData.hourly_rate ? parseFloat(formData.hourly_rate) : null
      };
      await createInvoice(submitData);
      toast.success("Számla sikeresen létrehozva!");
      setDialogOpen(false);
      resetForm();
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Hiba történt");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Biztosan törölni szeretné ezt a számlát?")) return;
    try {
      await deleteInvoice(id);
      toast.success("Számla sikeresen törölve!");
      fetchData();
    } catch (error) {
      toast.error("Hiba a törlés során");
    }
  };

  const handleStatusChange = async (id, status) => {
    try {
      await updateInvoiceStatus(id, status);
      toast.success("Státusz frissítve!");
      fetchData();
    } catch (error) {
      toast.error("Hiba a státusz frissítésekor");
    }
  };

  const loadFromQuote = (quoteId) => {
    const quote = quotes.find(q => q.id === quoteId);
    if (quote) {
      setFormData({
        ...formData,
        quote_id: quoteId,
        customer_id: quote.customer_id,
        title: quote.title,
        items: quote.items || [],
        labor_hours: quote.labor_hours?.toString() || "",
        hourly_rate: quote.hourly_rate?.toString() || "8000"
      });
    }
  };

  const resetForm = () => {
    setFormData({
      customer_id: "",
      quote_id: "",
      title: "",
      items: [],
      labor_hours: "",
      hourly_rate: "8000",
      due_date: ""
    });
  };

  const addItem = () => {
    if (!newItem.description || !newItem.quantity || !newItem.unit_price) {
      toast.error("Töltse ki az összes mezőt!");
      return;
    }
    setFormData({
      ...formData,
      items: [...formData.items, {
        ...newItem,
        quantity: parseFloat(newItem.quantity),
        unit_price: parseFloat(newItem.unit_price)
      }]
    });
    setNewItem({ description: "", quantity: "", unit: "db", unit_price: "" });
  };

  const removeItem = (index) => {
    setFormData({
      ...formData,
      items: formData.items.filter((_, i) => i !== index)
    });
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("hu-HU", {
      style: "currency",
      currency: "HUF",
      maximumFractionDigits: 0
    }).format(amount);
  };

  const getStatusBadge = (status) => {
    const statusMap = {
      pending: { label: "Függőben", class: "bg-amber-500/20 text-amber-400 border-amber-500/30" },
      paid: { label: "Fizetve", class: "bg-green-500/20 text-green-400 border-green-500/30" },
      overdue: { label: "Lejárt", class: "bg-red-500/20 text-red-400 border-red-500/30" },
      cancelled: { label: "Törölve", class: "bg-zinc-500/20 text-zinc-400 border-zinc-500/30" }
    };
    const s = statusMap[status] || statusMap.pending;
    return <Badge className={`${s.class} text-xs border`}>{s.label}</Badge>;
  };

  const filteredInvoices = invoices.filter(inv => {
    const matchesSearch = inv.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inv.customer_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inv.invoice_number.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || inv.status === statusFilter;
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
    <div className="space-y-6" data-testid="invoices-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white uppercase tracking-tight" style={{ fontFamily: 'var(--font-heading)' }}>
            Számlák
          </h1>
          <p className="text-zinc-500 mt-1">Számlázás és fizetések kezelése</p>
        </div>
        {canEdit && (
          <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetForm(); }}>
            <DialogTrigger asChild>
              <Button className="bg-yellow-500 text-black hover:bg-yellow-400 font-bold uppercase tracking-wider text-sm" data-testid="add-invoice-btn">
                <Plus className="h-4 w-4 mr-2" />
                Új számla
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-zinc-900 border-zinc-800 max-w-3xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="text-xl font-bold text-white uppercase tracking-tight" style={{ fontFamily: 'var(--font-heading)' }}>
                  Új számla létrehozása
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                {quotes.length > 0 && (
                  <div>
                    <Label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Betöltés ajánlatból</Label>
                    <Select onValueChange={loadFromQuote}>
                      <SelectTrigger className="bg-zinc-950 border-zinc-800 text-white mt-1.5">
                        <SelectValue placeholder="Válasszon elfogadott ajánlatot" />
                      </SelectTrigger>
                      <SelectContent className="bg-zinc-900 border-zinc-800">
                        {quotes.map((q) => (
                          <SelectItem key={q.id} value={q.id}>{q.title} - {q.customer_name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Ügyfél</Label>
                    <Select value={formData.customer_id} onValueChange={(value) => setFormData({ ...formData, customer_id: value })}>
                      <SelectTrigger className="bg-zinc-950 border-zinc-800 text-white mt-1.5" data-testid="invoice-customer-select">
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
                    <Label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Fizetési határidő</Label>
                    <Input
                      type="date"
                      value={formData.due_date}
                      onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                      className="bg-zinc-950 border-zinc-800 text-white mt-1.5"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <Label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Megnevezés</Label>
                    <Input
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      placeholder="pl. Villanyszerelési munkák"
                      required
                      className="bg-zinc-950 border-zinc-800 text-white mt-1.5"
                      data-testid="invoice-title-input"
                    />
                  </div>
                </div>

                {/* Items */}
                <div className="space-y-4">
                  <Label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Tételek</Label>
                  <div className="grid grid-cols-12 gap-2">
                    <Input
                      placeholder="Megnevezés"
                      value={newItem.description}
                      onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
                      className="col-span-5 bg-zinc-950 border-zinc-800 text-white"
                    />
                    <Input
                      type="number"
                      placeholder="Menny."
                      value={newItem.quantity}
                      onChange={(e) => setNewItem({ ...newItem, quantity: e.target.value })}
                      className="col-span-2 bg-zinc-950 border-zinc-800 text-white"
                    />
                    <Select value={newItem.unit} onValueChange={(value) => setNewItem({ ...newItem, unit: value })}>
                      <SelectTrigger className="col-span-2 bg-zinc-950 border-zinc-800 text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-zinc-900 border-zinc-800">
                        <SelectItem value="db">db</SelectItem>
                        <SelectItem value="m">m</SelectItem>
                        <SelectItem value="m2">m²</SelectItem>
                        <SelectItem value="kg">kg</SelectItem>
                      </SelectContent>
                    </Select>
                    <Input
                      type="number"
                      placeholder="Egységár"
                      value={newItem.unit_price}
                      onChange={(e) => setNewItem({ ...newItem, unit_price: e.target.value })}
                      className="col-span-2 bg-zinc-950 border-zinc-800 text-white"
                    />
                    <Button type="button" onClick={addItem} className="col-span-1 bg-zinc-800 hover:bg-zinc-700">
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                  {formData.items.length > 0 && (
                    <div className="space-y-2">
                      {formData.items.map((item, index) => (
                        <div key={index} className="flex items-center justify-between bg-zinc-950 border border-zinc-800 rounded-sm p-3">
                          <span className="text-sm text-zinc-300">
                            {item.description} - {item.quantity} {item.unit} × {formatCurrency(item.unit_price)} = {formatCurrency(item.quantity * item.unit_price)}
                          </span>
                          <Button type="button" variant="ghost" size="icon" onClick={() => removeItem(index)} className="text-red-400 hover:text-red-300">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Labor */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Munkaidő (óra)</Label>
                    <Input
                      type="number"
                      step="0.5"
                      value={formData.labor_hours}
                      onChange={(e) => setFormData({ ...formData, labor_hours: e.target.value })}
                      placeholder="pl. 8"
                      className="bg-zinc-950 border-zinc-800 text-white mt-1.5"
                    />
                  </div>
                  <div>
                    <Label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Óradíj (HUF)</Label>
                    <Input
                      type="number"
                      value={formData.hourly_rate}
                      onChange={(e) => setFormData({ ...formData, hourly_rate: e.target.value })}
                      placeholder="pl. 8000"
                      className="bg-zinc-950 border-zinc-800 text-white mt-1.5"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-4">
                  <Button type="button" variant="ghost" onClick={() => setDialogOpen(false)} className="text-zinc-400">
                    Mégse
                  </Button>
                  <Button type="submit" className="bg-yellow-500 text-black hover:bg-yellow-400 font-bold" data-testid="invoice-submit-btn">
                    Létrehozás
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
            data-testid="invoices-search-input"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-48 bg-zinc-900 border-zinc-800 text-white">
            <Filter className="h-4 w-4 mr-2" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-zinc-900 border-zinc-800">
            <SelectItem value="all">Minden státusz</SelectItem>
            <SelectItem value="pending">Függőben</SelectItem>
            <SelectItem value="paid">Fizetve</SelectItem>
            <SelectItem value="overdue">Lejárt</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Invoices Table */}
      {filteredInvoices.length > 0 ? (
        <Card className="bg-zinc-900 border-zinc-800 overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-zinc-800 hover:bg-transparent">
                  <TableHead className="text-xs font-bold uppercase tracking-wider text-zinc-500">Számlaszám</TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-wider text-zinc-500">Ügyfél</TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-wider text-zinc-500">Megnevezés</TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-wider text-zinc-500">Összeg</TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-wider text-zinc-500">Határidő</TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-wider text-zinc-500">Státusz</TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-wider text-zinc-500 text-right">Műveletek</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredInvoices.map((invoice) => (
                  <TableRow key={invoice.id} className="border-zinc-800 hover:bg-zinc-800/50" data-testid={`invoice-row-${invoice.id}`}>
                    <TableCell>
                      <span className="font-mono text-yellow-500">{invoice.invoice_number}</span>
                    </TableCell>
                    <TableCell className="text-zinc-300">{invoice.customer_name || "-"}</TableCell>
                    <TableCell className="text-zinc-300 max-w-[200px] truncate">{invoice.title}</TableCell>
                    <TableCell>
                      <span className="font-mono font-bold text-white">{formatCurrency(invoice.total_cost)}</span>
                    </TableCell>
                    <TableCell className="text-zinc-400">{invoice.due_date || "-"}</TableCell>
                    <TableCell>{getStatusBadge(invoice.status)}</TableCell>
                    <TableCell className="text-right">
                      {canEdit && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-zinc-500 hover:text-white">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="bg-zinc-900 border-zinc-800">
                            <DropdownMenuItem onClick={() => handleStatusChange(invoice.id, "paid")} className="text-green-400">
                              Fizetve
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleStatusChange(invoice.id, "overdue")} className="text-orange-400">
                              Lejárt
                            </DropdownMenuItem>
                            {user?.role === "admin" && (
                              <DropdownMenuItem onClick={() => handleDelete(invoice.id)} className="text-red-400">
                                Törlés
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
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
            <Receipt className="h-12 w-12 text-zinc-700 mx-auto mb-4" />
            <p className="text-zinc-500">Nincs megjeleníthető számla</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default Invoices;
