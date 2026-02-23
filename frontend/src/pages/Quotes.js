import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { getQuotes, createQuote, deleteQuote, updateQuoteStatus, generateAIQuote, getCustomers } from "../services/api";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { Badge } from "../components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "../components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../components/ui/dropdown-menu";
import { Plus, MoreVertical, Search, FileText, Sparkles, Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";

const Quotes = () => {
  const { user } = useAuth();
  const [quotes, setQuotes] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [aiDialogOpen, setAiDialogOpen] = useState(false);
  const [aiGenerating, setAiGenerating] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [aiJobDescription, setAiJobDescription] = useState("");
  const [aiCustomerId, setAiCustomerId] = useState("");
  const [generatedQuote, setGeneratedQuote] = useState(null);
  const [formData, setFormData] = useState({
    customer_id: "",
    title: "",
    description: "",
    items: [],
    labor_hours: "",
    hourly_rate: "8000",
    valid_until: ""
  });
  const [newItem, setNewItem] = useState({ description: "", quantity: "", unit: "db", unit_price: "" });

  const canEdit = user?.role === "admin" || user?.role === "worker";

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const quotesRes = await getQuotes();
      setQuotes(quotesRes.data);
      if (canEdit) {
        const customersRes = await getCustomers().catch(() => ({ data: [] }));
        setCustomers(customersRes.data);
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
      await createQuote(submitData);
      toast.success("Ajánlat sikeresen létrehozva!");
      setDialogOpen(false);
      resetForm();
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Hiba történt");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Biztosan törölni szeretné ezt az ajánlatot?")) return;
    try {
      await deleteQuote(id);
      toast.success("Ajánlat sikeresen törölve!");
      fetchData();
    } catch (error) {
      toast.error("Hiba a törlés során");
    }
  };

  const handleStatusChange = async (id, status) => {
    try {
      await updateQuoteStatus(id, status);
      toast.success("Státusz frissítve!");
      fetchData();
    } catch (error) {
      toast.error("Hiba a státusz frissítésekor");
    }
  };

  const handleGenerateAI = async () => {
    if (!aiJobDescription.trim()) {
      toast.error("Kérjük, adja meg a munka leírását!");
      return;
    }
    setAiGenerating(true);
    try {
      const response = await generateAIQuote(aiJobDescription, aiCustomerId);
      setGeneratedQuote(response.data.generated_quote);
      toast.success("Ajánlat sikeresen generálva!");
    } catch (error) {
      toast.error(error.response?.data?.detail || "Hiba az AI generálás során");
    } finally {
      setAiGenerating(false);
    }
  };

  const applyGeneratedQuote = () => {
    if (generatedQuote) {
      setFormData({
        customer_id: aiCustomerId,
        title: generatedQuote.title || "",
        description: generatedQuote.description || "",
        items: generatedQuote.items || [],
        labor_hours: generatedQuote.labor_hours?.toString() || "",
        hourly_rate: generatedQuote.hourly_rate?.toString() || "8000",
        valid_until: ""
      });
      setAiDialogOpen(false);
      setDialogOpen(true);
      setGeneratedQuote(null);
      setAiJobDescription("");
    }
  };

  const resetForm = () => {
    setFormData({
      customer_id: "",
      title: "",
      description: "",
      items: [],
      labor_hours: "",
      hourly_rate: "8000",
      valid_until: ""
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
      draft: { label: "Piszkozat", class: "bg-zinc-500/20 text-zinc-400 border-zinc-500/30" },
      sent: { label: "Elküldve", class: "bg-blue-500/20 text-blue-400 border-blue-500/30" },
      accepted: { label: "Elfogadva", class: "bg-green-500/20 text-green-400 border-green-500/30" },
      rejected: { label: "Elutasítva", class: "bg-red-500/20 text-red-400 border-red-500/30" }
    };
    const s = statusMap[status] || statusMap.draft;
    return <Badge className={`${s.class} text-xs border`}>{s.label}</Badge>;
  };

  const filteredQuotes = quotes.filter(q =>
    q.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    q.customer_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-yellow-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="quotes-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white uppercase tracking-tight" style={{ fontFamily: 'var(--font-heading)' }}>
            Ajánlatok
          </h1>
          <p className="text-zinc-500 mt-1">Ajánlatok kezelése és AI generálás</p>
        </div>
        {canEdit && (
          <div className="flex gap-2">
            <Dialog open={aiDialogOpen} onOpenChange={setAiDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="border-cyan-500/50 text-cyan-400 hover:bg-cyan-500/10" data-testid="ai-quote-btn">
                  <Sparkles className="h-4 w-4 mr-2" />
                  AI Generálás
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-zinc-900 border-zinc-800 max-w-2xl">
                <DialogHeader>
                  <DialogTitle className="text-xl font-bold text-white uppercase tracking-tight flex items-center gap-2" style={{ fontFamily: 'var(--font-heading)' }}>
                    <Sparkles className="h-5 w-5 text-cyan-400" />
                    AI Ajánlat Generálás
                  </DialogTitle>
                </DialogHeader>
                <div className="space-y-4 mt-4">
                  <div>
                    <Label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Ügyfél (opcionális)</Label>
                    <Select value={aiCustomerId} onValueChange={setAiCustomerId}>
                      <SelectTrigger className="bg-zinc-950 border-zinc-800 text-white mt-1.5">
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
                    <Label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Munka leírása</Label>
                    <Textarea
                      value={aiJobDescription}
                      onChange={(e) => setAiJobDescription(e.target.value)}
                      placeholder="Írja le részletesen a munkát, pl.: Családi ház teljes villanyszerelése, 150 négyzetméter, 3 szoba, konyha, fürdőszoba..."
                      className="bg-zinc-950 border-zinc-800 text-white mt-1.5 min-h-[150px]"
                      data-testid="ai-job-description-input"
                    />
                  </div>
                  {generatedQuote && (
                    <Card className="bg-zinc-950 border-cyan-500/30">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm text-cyan-400">Generált ajánlat</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-2 text-sm">
                        <p className="text-white font-medium">{generatedQuote.title}</p>
                        <p className="text-zinc-400">{generatedQuote.description}</p>
                        {generatedQuote.items && (
                          <div className="mt-2">
                            <p className="text-zinc-500 text-xs uppercase mb-1">Anyagok:</p>
                            {generatedQuote.items.map((item, i) => (
                              <p key={i} className="text-zinc-300">• {item.description}: {item.quantity} {item.unit} × {formatCurrency(item.unit_price)}</p>
                            ))}
                          </div>
                        )}
                        <p className="text-zinc-300 mt-2">Munkadíj: {generatedQuote.labor_hours} óra × {formatCurrency(generatedQuote.hourly_rate || 8000)}/óra</p>
                      </CardContent>
                    </Card>
                  )}
                  <div className="flex justify-end gap-2 pt-4">
                    <Button variant="ghost" onClick={() => setAiDialogOpen(false)} className="text-zinc-400">
                      Mégse
                    </Button>
                    {generatedQuote ? (
                      <Button onClick={applyGeneratedQuote} className="bg-cyan-500 text-white hover:bg-cyan-400">
                        Alkalmazás
                      </Button>
                    ) : (
                      <Button onClick={handleGenerateAI} disabled={aiGenerating} className="bg-cyan-500 text-white hover:bg-cyan-400" data-testid="generate-ai-btn">
                        {aiGenerating ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Generálás...
                          </>
                        ) : (
                          <>
                            <Sparkles className="h-4 w-4 mr-2" />
                            Generálás
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                </div>
              </DialogContent>
            </Dialog>
            <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetForm(); }}>
              <DialogTrigger asChild>
                <Button className="bg-yellow-500 text-black hover:bg-yellow-400 font-bold uppercase tracking-wider text-sm" data-testid="add-quote-btn">
                  <Plus className="h-4 w-4 mr-2" />
                  Új ajánlat
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-zinc-900 border-zinc-800 max-w-3xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle className="text-xl font-bold text-white uppercase tracking-tight" style={{ fontFamily: 'var(--font-heading)' }}>
                    Új ajánlat létrehozása
                  </DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Ügyfél</Label>
                      <Select value={formData.customer_id} onValueChange={(value) => setFormData({ ...formData, customer_id: value })}>
                        <SelectTrigger className="bg-zinc-950 border-zinc-800 text-white mt-1.5" data-testid="quote-customer-select">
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
                      <Label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Érvényesség</Label>
                      <Input
                        type="date"
                        value={formData.valid_until}
                        onChange={(e) => setFormData({ ...formData, valid_until: e.target.value })}
                        className="bg-zinc-950 border-zinc-800 text-white mt-1.5"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <Label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Cím</Label>
                      <Input
                        value={formData.title}
                        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                        placeholder="pl. Kapcsolótábla csere ajánlat"
                        required
                        className="bg-zinc-950 border-zinc-800 text-white mt-1.5"
                        data-testid="quote-title-input"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <Label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Leírás</Label>
                      <Textarea
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        placeholder="Ajánlat részletes leírása..."
                        className="bg-zinc-950 border-zinc-800 text-white mt-1.5"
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
                    <Button type="submit" className="bg-yellow-500 text-black hover:bg-yellow-400 font-bold" data-testid="quote-submit-btn">
                      Létrehozás
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        )}
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
        <Input
          placeholder="Keresés cím vagy ügyfél alapján..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10 bg-zinc-900 border-zinc-800 text-white"
          data-testid="quotes-search-input"
        />
      </div>

      {/* Quotes Grid */}
      {filteredQuotes.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredQuotes.map((quote) => (
            <Card key={quote.id} className="bg-zinc-900 border-zinc-800 card-hover" data-testid={`quote-card-${quote.id}`}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-8 h-8 rounded-sm bg-cyan-500/10 flex items-center justify-center flex-shrink-0">
                      <FileText className="h-4 w-4 text-cyan-500" />
                    </div>
                    <CardTitle className="text-base font-semibold text-white truncate">{quote.title}</CardTitle>
                  </div>
                  {canEdit && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-zinc-500 hover:text-white">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="bg-zinc-900 border-zinc-800">
                        <DropdownMenuItem onClick={() => handleStatusChange(quote.id, "sent")} className="text-blue-400">
                          Elküldve
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleStatusChange(quote.id, "accepted")} className="text-green-400">
                          Elfogadva
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleStatusChange(quote.id, "rejected")} className="text-orange-400">
                          Elutasítva
                        </DropdownMenuItem>
                        {user?.role === "admin" && (
                          <DropdownMenuItem onClick={() => handleDelete(quote.id)} className="text-red-400">
                            Törlés
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-zinc-400">{quote.customer_name || "Nincs ügyfél"}</p>
                <div className="space-y-1 text-xs text-zinc-500">
                  <p>Anyagköltség: {formatCurrency(quote.materials_cost)}</p>
                  <p>Munkadíj: {formatCurrency(quote.labor_cost)}</p>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-zinc-800">
                  <p className="text-lg font-bold text-yellow-500" style={{ fontFamily: 'var(--font-mono)' }}>
                    {formatCurrency(quote.total_cost)}
                  </p>
                  {getStatusBadge(quote.status)}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="bg-zinc-900 border-zinc-800">
          <CardContent className="py-12 text-center">
            <FileText className="h-12 w-12 text-zinc-700 mx-auto mb-4" />
            <p className="text-zinc-500">Nincs megjeleníthető ajánlat</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default Quotes;
