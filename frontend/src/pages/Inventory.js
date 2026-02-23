import { useState, useEffect } from "react";
import { getInventory, createInventoryItem, updateInventoryItem, deleteInventoryItem } from "../services/api";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { Badge } from "../components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "../components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/table";
import { Plus, MoreVertical, Search, Package, AlertTriangle, Filter } from "lucide-react";
import { toast } from "sonner";

const CATEGORIES = [
  { value: "cable", label: "Kábelek" },
  { value: "switch", label: "Kapcsolók" },
  { value: "socket", label: "Konnektorok" },
  { value: "lighting", label: "Világítás" },
  { value: "panel", label: "Kapcsolótábla" },
  { value: "protection", label: "Védelem" },
  { value: "tool", label: "Szerszámok" },
  { value: "other", label: "Egyéb" }
];

const Inventory = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [showLowStock, setShowLowStock] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    category: "other",
    quantity: "",
    unit: "db",
    unit_price: "",
    min_quantity: "",
    supplier: ""
  });

  useEffect(() => {
    fetchItems();
  }, []);

  const fetchItems = async () => {
    try {
      const response = await getInventory();
      setItems(response.data);
    } catch (error) {
      toast.error("Hiba a készlet betöltésekor");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const submitData = {
        ...formData,
        quantity: parseFloat(formData.quantity),
        unit_price: parseFloat(formData.unit_price),
        min_quantity: formData.min_quantity ? parseFloat(formData.min_quantity) : null
      };

      if (editingItem) {
        await updateInventoryItem(editingItem.id, submitData);
        toast.success("Tétel sikeresen frissítve!");
      } else {
        await createInventoryItem(submitData);
        toast.success("Tétel sikeresen létrehozva!");
      }
      setDialogOpen(false);
      resetForm();
      fetchItems();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Hiba történt");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Biztosan törölni szeretné ezt a tételt?")) return;
    try {
      await deleteInventoryItem(id);
      toast.success("Tétel sikeresen törölve!");
      fetchItems();
    } catch (error) {
      toast.error("Hiba a törlés során");
    }
  };

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      category: "other",
      quantity: "",
      unit: "db",
      unit_price: "",
      min_quantity: "",
      supplier: ""
    });
    setEditingItem(null);
  };

  const openEditDialog = (item) => {
    setEditingItem(item);
    setFormData({
      name: item.name,
      description: item.description || "",
      category: item.category,
      quantity: item.quantity.toString(),
      unit: item.unit,
      unit_price: item.unit_price.toString(),
      min_quantity: item.min_quantity?.toString() || "",
      supplier: item.supplier || ""
    });
    setDialogOpen(true);
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("hu-HU", {
      style: "currency",
      currency: "HUF",
      maximumFractionDigits: 0
    }).format(amount);
  };

  const getCategoryLabel = (value) => {
    return CATEGORIES.find(c => c.value === value)?.label || value;
  };

  const isLowStock = (item) => {
    return item.min_quantity && item.quantity <= item.min_quantity;
  };

  const filteredItems = items.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = categoryFilter === "all" || item.category === categoryFilter;
    const matchesLowStock = !showLowStock || isLowStock(item);
    return matchesSearch && matchesCategory && matchesLowStock;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-yellow-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="inventory-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white uppercase tracking-tight" style={{ fontFamily: 'var(--font-heading)' }}>
            Raktár
          </h1>
          <p className="text-zinc-500 mt-1">Anyagok és eszközök kezelése</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetForm(); }}>
          <DialogTrigger asChild>
            <Button className="bg-yellow-500 text-black hover:bg-yellow-400 font-bold uppercase tracking-wider text-sm" data-testid="add-inventory-btn">
              <Plus className="h-4 w-4 mr-2" />
              Új tétel
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-zinc-900 border-zinc-800 max-w-2xl">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold text-white uppercase tracking-tight" style={{ fontFamily: 'var(--font-heading)' }}>
                {editingItem ? "Tétel szerkesztése" : "Új tétel hozzáadása"}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 mt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <Label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Megnevezés</Label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="pl. NYM-J 3x2,5 kábel"
                    required
                    className="bg-zinc-950 border-zinc-800 text-white mt-1.5"
                    data-testid="inventory-name-input"
                  />
                </div>
                <div className="md:col-span-2">
                  <Label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Leírás</Label>
                  <Textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="További információk..."
                    className="bg-zinc-950 border-zinc-800 text-white mt-1.5"
                  />
                </div>
                <div>
                  <Label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Kategória</Label>
                  <Select value={formData.category} onValueChange={(value) => setFormData({ ...formData, category: value })}>
                    <SelectTrigger className="bg-zinc-950 border-zinc-800 text-white mt-1.5" data-testid="inventory-category-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-zinc-900 border-zinc-800">
                      {CATEGORIES.map((cat) => (
                        <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Beszállító</Label>
                  <Input
                    value={formData.supplier}
                    onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
                    placeholder="pl. Elektro Nagyker Kft."
                    className="bg-zinc-950 border-zinc-800 text-white mt-1.5"
                  />
                </div>
                <div>
                  <Label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Mennyiség</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={formData.quantity}
                    onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                    placeholder="pl. 100"
                    required
                    className="bg-zinc-950 border-zinc-800 text-white mt-1.5"
                    data-testid="inventory-quantity-input"
                  />
                </div>
                <div>
                  <Label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Egység</Label>
                  <Select value={formData.unit} onValueChange={(value) => setFormData({ ...formData, unit: value })}>
                    <SelectTrigger className="bg-zinc-950 border-zinc-800 text-white mt-1.5">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-zinc-900 border-zinc-800">
                      <SelectItem value="db">db</SelectItem>
                      <SelectItem value="m">m</SelectItem>
                      <SelectItem value="m2">m²</SelectItem>
                      <SelectItem value="kg">kg</SelectItem>
                      <SelectItem value="l">l</SelectItem>
                      <SelectItem value="csomag">csomag</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Egységár (HUF)</Label>
                  <Input
                    type="number"
                    value={formData.unit_price}
                    onChange={(e) => setFormData({ ...formData, unit_price: e.target.value })}
                    placeholder="pl. 500"
                    required
                    className="bg-zinc-950 border-zinc-800 text-white mt-1.5"
                    data-testid="inventory-price-input"
                  />
                </div>
                <div>
                  <Label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Min. készlet</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={formData.min_quantity}
                    onChange={(e) => setFormData({ ...formData, min_quantity: e.target.value })}
                    placeholder="pl. 10"
                    className="bg-zinc-950 border-zinc-800 text-white mt-1.5"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <Button type="button" variant="ghost" onClick={() => setDialogOpen(false)} className="text-zinc-400">
                  Mégse
                </Button>
                <Button type="submit" className="bg-yellow-500 text-black hover:bg-yellow-400 font-bold" data-testid="inventory-submit-btn">
                  {editingItem ? "Mentés" : "Létrehozás"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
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
            data-testid="inventory-search-input"
          />
        </div>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-full sm:w-48 bg-zinc-900 border-zinc-800 text-white">
            <Filter className="h-4 w-4 mr-2" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-zinc-900 border-zinc-800">
            <SelectItem value="all">Minden kategória</SelectItem>
            {CATEGORIES.map((cat) => (
              <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          variant={showLowStock ? "default" : "outline"}
          onClick={() => setShowLowStock(!showLowStock)}
          className={showLowStock ? "bg-orange-500 text-white hover:bg-orange-400" : "border-zinc-700 text-zinc-400"}
        >
          <AlertTriangle className="h-4 w-4 mr-2" />
          Alacsony készlet
        </Button>
      </div>

      {/* Inventory Table */}
      {filteredItems.length > 0 ? (
        <Card className="bg-zinc-900 border-zinc-800 overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-zinc-800 hover:bg-transparent">
                  <TableHead className="text-xs font-bold uppercase tracking-wider text-zinc-500">Megnevezés</TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-wider text-zinc-500">Kategória</TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-wider text-zinc-500">Mennyiség</TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-wider text-zinc-500">Egységár</TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-wider text-zinc-500">Érték</TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-wider text-zinc-500 text-right">Műveletek</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredItems.map((item) => (
                  <TableRow key={item.id} className="border-zinc-800 hover:bg-zinc-800/50" data-testid={`inventory-row-${item.id}`}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-sm bg-zinc-800 flex items-center justify-center">
                          <Package className="h-5 w-5 text-yellow-500" />
                        </div>
                        <div>
                          <span className="font-medium text-white">{item.name}</span>
                          {isLowStock(item) && (
                            <Badge className="ml-2 bg-orange-500/20 text-orange-400 border-orange-500/30 text-xs">
                              Alacsony
                            </Badge>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-zinc-400 border-zinc-700">
                        {getCategoryLabel(item.category)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <span className={`font-mono ${isLowStock(item) ? "text-orange-400" : "text-white"}`}>
                        {item.quantity} {item.unit}
                      </span>
                      {item.min_quantity && (
                        <span className="text-zinc-500 text-xs block">Min: {item.min_quantity}</span>
                      )}
                    </TableCell>
                    <TableCell className="font-mono text-zinc-300">{formatCurrency(item.unit_price)}</TableCell>
                    <TableCell className="font-mono font-bold text-yellow-500">
                      {formatCurrency(item.quantity * item.unit_price)}
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-zinc-500 hover:text-white">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="bg-zinc-900 border-zinc-800">
                          <DropdownMenuItem onClick={() => openEditDialog(item)} className="text-zinc-300 hover:text-white">
                            Szerkesztés
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleDelete(item.id)} className="text-red-400">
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
            <Package className="h-12 w-12 text-zinc-700 mx-auto mb-4" />
            <p className="text-zinc-500">Nincs megjeleníthető tétel</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default Inventory;
