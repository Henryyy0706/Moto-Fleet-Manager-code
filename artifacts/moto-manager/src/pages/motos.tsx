import { useListMotorcycles, getListMotorcyclesQueryKey, useCreateMotorcycle } from "@workspace/api-client-react";
import { formatCurrency } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Bike, Plus, Search } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

const motoSchema = z.object({
  brand: z.string().min(1, "Marque requise"),
  model: z.string().min(1, "Modèle requis"),
  plateNumber: z.string().min(1, "Plaque requise"),
  purchasePrice: z.coerce.number().min(0, "Prix invalide"),
  purchaseDate: z.string(),
  status: z.enum(["available", "assigned", "maintenance", "sold"]),
  color: z.string().optional()
});

export default function Motos() {
  const { data: motos, isLoading } = useListMotorcycles({ query: { queryKey: getListMotorcyclesQueryKey() } });
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [isOpen, setIsOpen] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const createMotorcycle = useCreateMotorcycle();

  const form = useForm<z.infer<typeof motoSchema>>({
    resolver: zodResolver(motoSchema),
    defaultValues: {
      brand: "",
      model: "",
      plateNumber: "",
      purchasePrice: 0,
      purchaseDate: new Date().toISOString().split("T")[0],
      status: "available",
      color: ""
    }
  });

  const onSubmit = (data: z.infer<typeof motoSchema>) => {
    createMotorcycle.mutate({ data }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListMotorcyclesQueryKey() });
        setIsOpen(false);
        form.reset();
        toast({ title: "Moto ajoutée avec succès" });
      }
    });
  };

  const filteredMotos = motos?.filter(m => 
    (statusFilter === "all" || m.status === statusFilter) &&
    (`${m.brand} ${m.model} ${m.plateNumber}`.toLowerCase().includes(search.toLowerCase()))
  );

  const getStatusBadge = (status: string) => {
    switch(status) {
      case 'available': return <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200">Disponible</Badge>;
      case 'assigned': return <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">Assignée</Badge>;
      case 'maintenance': return <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">Maintenance</Badge>;
      case 'sold': return <Badge variant="outline" className="bg-gray-50 text-gray-700 border-gray-200">Vendue</Badge>;
      default: return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold tracking-tight" data-testid="page-title">Flotte de Motos</h1>
          <p className="text-muted-foreground mt-1">Gérez votre parc de véhicules.</p>
        </div>
        
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button data-testid="btn-new-moto">
              <Plus className="w-4 h-4 mr-2" /> Nouvelle moto
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Ajouter une moto</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="brand" render={({ field }) => (
                    <FormItem><FormLabel>Marque</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage/></FormItem>
                  )} />
                  <FormField control={form.control} name="model" render={({ field }) => (
                    <FormItem><FormLabel>Modèle</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage/></FormItem>
                  )} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="plateNumber" render={({ field }) => (
                      <FormItem><FormLabel>Plaque</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage/></FormItem>
                  )} />
                  <FormField control={form.control} name="color" render={({ field }) => (
                      <FormItem><FormLabel>Couleur</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage/></FormItem>
                  )} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="purchasePrice" render={({ field }) => (
                      <FormItem><FormLabel>Prix d'achat</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage/></FormItem>
                  )} />
                  <FormField control={form.control} name="status" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Statut</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger><SelectValue placeholder="Sélectionner un statut" /></SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="available">Disponible</SelectItem>
                          <SelectItem value="assigned">Assignée</SelectItem>
                          <SelectItem value="maintenance">Maintenance</SelectItem>
                          <SelectItem value="sold">Vendue</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
                <Button type="submit" className="w-full" disabled={createMotorcycle.isPending}>Enregistrer</Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 w-5 h-5 text-muted-foreground" />
          <Input 
            placeholder="Rechercher une moto..." 
            className="pl-10" 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Statut" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous les statuts</SelectItem>
            <SelectItem value="available">Disponible</SelectItem>
            <SelectItem value="assigned">Assignée</SelectItem>
            <SelectItem value="maintenance">Maintenance</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading ? (
          [1,2,3,4,5,6].map(i => <Skeleton key={i} className="h-32 w-full" />)
        ) : filteredMotos?.map(moto => (
          <Link key={moto.id} href={`/motos/${moto.id}`}>
            <Card className="hover:border-primary/50 transition-colors cursor-pointer group h-full">
              <CardContent className="p-6 h-full flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                        <Bike className="w-6 h-6" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-lg leading-none mb-1">{moto.brand} {moto.model}</h3>
                        <p className="text-sm font-mono text-muted-foreground">{moto.plateNumber}</p>
                      </div>
                    </div>
                  </div>
                  <div className="flex justify-between items-end mt-4">
                    <div className="text-sm text-muted-foreground">
                      Achetée: {formatCurrency(moto.purchasePrice)}
                    </div>
                    {getStatusBadge(moto.status)}
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
