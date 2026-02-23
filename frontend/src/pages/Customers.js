import { useState, useEffect } from "react";
import { getCustomers, createCustomer, updateCustomer, deleteCustomer } from "../services/api";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "../components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/table";
import { Plus, MoreVertical, Search, Users, Phone, Mail, MapPin } from "lucide-react";
import { toast } from "sonner";

const Customers = () => {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    postal_code: "",
    notes: ""
  });

  useEffect(() => {
    fetchCustomers();
  }, []);

  const fetchCustomers = async () => {
    try {
      const response = await getCustomers();
      setCustomers(response.data);
    } catch (error) {
      toast.error("Hiba az ügyfelek betöltésekor");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingCustomer) {
        await updateCustomer(editingCustomer.id, formData);
        toast.success("Ügyfél sikeresen frissítve!");
      } else {
        await createCustomer(formData);
        toast.success("Ügyfél sikeresen létrehozva!");
      }
      setDialogOpen(false);
      resetForm();
      fetchCustomers();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Hiba történt");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Biztosan törölni szeretné ezt az ügyfelet?")) return;
    try {
      await deleteCustomer(id);
      toast.success("Ügyfél sikeresen törölve!");
      fetchCustomers();
    } catch (error) {
      toast.error("Hiba a törlés során");
    }
  };

  const resetForm = () => {
    setFormData({
      name: "",
      email: "",
      phone: "",
      address: "",
      city: "",
      postal_code: "",
      notes: ""
    });
    setEditingCustomer(null);
  };

  const openEditDialog = (customer) => {
    setEditingCustomer(customer);
    setFormData({
      name: customer.name,
      email: customer.email || "",
      phone: customer.phone,
      address: customer.address,
      city: customer.city,
      postal_code: customer.postal_code || "",
      notes: customer.notes || ""
    });
    setDialogOpen(true);
  };

  const filteredCustomers = customers.filter(c =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.phone.includes(searchTerm) ||
    c.city.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-yellow-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="customers-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white uppercase tracking-tight" style={{ fontFamily: 'var(--font-heading)' }}>
            Ügyfelek
          </h1>
          <p className="text-zinc-500 mt-1">Ügyfélnyilvántartás kezelése</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetForm(); }}>
          <DialogTrigger asChild>
            <Button className="bg-yellow-500 text-black hover:bg-yellow-400 font-bold uppercase tracking-wider text-sm" data-testid="add-customer-btn">
              <Plus className="h-4 w-4 mr-2" />
              Új ügyfél
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-zinc-900 border-zinc-800 max-w-2xl">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold text-white uppercase tracking-tight" style={{ fontFamily: 'var(--font-heading)' }}>
                {editingCustomer ? "Ügyfél szerkesztése" : "Új ügyfél létrehozása"}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 mt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <Label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Név</Label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="pl. Kovács János"
                    required
                    className="bg-zinc-950 border-zinc-800 text-white mt-1.5"
                    data-testid="customer-name-input"
                  />
                </div>
                <div>
                  <Label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Email</Label>
                  <Input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="pelda@email.hu"
                    className="bg-zinc-950 border-zinc-800 text-white mt-1.5"
                    data-testid="customer-email-input"
                  />
                </div>
                <div>
                  <Label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Telefon</Label>
                  <Input
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+36 30 123 4567"
                    required
                    className="bg-zinc-950 border-zinc-800 text-white mt-1.5"
                    data-testid="customer-phone-input"
                  />
                </div>
                <div className="md:col-span-2">
                  <Label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Cím</Label>
                  <Input
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    placeholder="pl. Fő utca 1."
                    required
                    className="bg-zinc-950 border-zinc-800 text-white mt-1.5"
                    data-testid="customer-address-input"
                  />
                </div>
                <div>
                  <Label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Város</Label>
                  <Input
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    placeholder="pl. Budapest"
                    required
                    className="bg-zinc-950 border-zinc-800 text-white mt-1.5"
                    data-testid="customer-city-input"
                  />
                </div>
                <div>
                  <Label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Irányítószám</Label>
                  <Input
                    value={formData.postal_code}
                    onChange={(e) => setFormData({ ...formData, postal_code: e.target.value })}
                    placeholder="pl. 1011"
                    className="bg-zinc-950 border-zinc-800 text-white mt-1.5"
                    data-testid="customer-postal-input"
                  />
                </div>
                <div className="md:col-span-2">
                  <Label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Megjegyzések</Label>
                  <Textarea
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    placeholder="További információk..."
                    className="bg-zinc-950 border-zinc-800 text-white mt-1.5"
                    data-testid="customer-notes-input"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <Button type="button" variant="ghost" onClick={() => setDialogOpen(false)} className="text-zinc-400">
                  Mégse
                </Button>
                <Button type="submit" className="bg-yellow-500 text-black hover:bg-yellow-400 font-bold" data-testid="customer-submit-btn">
                  {editingCustomer ? "Mentés" : "Létrehozás"}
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
          placeholder="Keresés név, email, telefon vagy város alapján..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10 bg-zinc-900 border-zinc-800 text-white"
          data-testid="customers-search-input"
        />
      </div>

      {/* Customers Table */}
      {filteredCustomers.length > 0 ? (
        <Card className="bg-zinc-900 border-zinc-800 overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-zinc-800 hover:bg-transparent">
                  <TableHead className="text-xs font-bold uppercase tracking-wider text-zinc-500">Név</TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-wider text-zinc-500">Elérhetőség</TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-wider text-zinc-500">Cím</TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-wider text-zinc-500 text-right">Műveletek</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCustomers.map((customer) => (
                  <TableRow key={customer.id} className="border-zinc-800 hover:bg-zinc-800/50" data-testid={`customer-row-${customer.id}`}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center">
                          <span className="text-sm font-bold text-yellow-500">
                            {customer.name.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <span className="font-medium text-white">{customer.name}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-sm text-zinc-400">
                          <Phone className="h-3 w-3" />
                          {customer.phone}
                        </div>
                        {customer.email && (
                          <div className="flex items-center gap-2 text-sm text-zinc-400">
                            <Mail className="h-3 w-3" />
                            {customer.email}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2 text-sm text-zinc-400">
                        <MapPin className="h-3 w-3" />
                        <span>{customer.postal_code} {customer.city}, {customer.address}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-zinc-500 hover:text-white" data-testid={`customer-menu-${customer.id}`}>
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="bg-zinc-900 border-zinc-800">
                          <DropdownMenuItem onClick={() => openEditDialog(customer)} className="text-zinc-300 hover:text-white">
                            Szerkesztés
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleDelete(customer.id)} className="text-red-400">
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
            <Users className="h-12 w-12 text-zinc-700 mx-auto mb-4" />
            <p className="text-zinc-500">Nincs megjeleníthető ügyfél</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default Customers;
