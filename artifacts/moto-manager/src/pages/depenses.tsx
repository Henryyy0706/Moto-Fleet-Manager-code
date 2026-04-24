import { useListExpenses, getListExpensesQueryKey, useCreateExpense, useListMotorcycles, getListMotorcyclesQueryKey } from "@workspace/api-client-react";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Receipt, Plus, Wrench } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";

const expenseSchema = z.object({
  motorcycleId: z.coerce.number().optional().nullable(),
  category: z.enum(["maintenance", "fuel", "parts", "insurance", "registration", "repair", "other"]),
  amount: z.coerce.number().min(1, "Montant requis"),
  expenseDate: z.string(),
  description: z.string().min(1, "Description requise")
});

export default function Depenses() {
  const { data: expenses, isLoading } = useListExpenses({ query: { queryKey: getListExpensesQueryKey() } });
  const { data: motorcycles } = useListMotorcycles({ query: { queryKey: getListMotorcyclesQueryKey() } });
  
  const [isOpen, setIsOpen] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const createExpense = useCreateExpense();

  const form = useForm<z.infer<typeof expenseSchema>>({
    resolver: zodResolver(expenseSchema),
    defaultValues: {
      category: "maintenance",
      amount: 0,
      expenseDate: new Date().toISOString().split("T")[0],
      description: ""
    }
  });

  const onSubmit = (data: z.infer<typeof expenseSchema>) => {
    const payload = { ...data };
    if (!payload.motorcycleId) delete payload.motorcycleId;
    
    createExpense.mutate({ data: payload as any }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListExpensesQueryKey() });
        queryClient.invalidateQueries({ queryKey: ['/api/dashboard'] as any }); 
        setIsOpen(false);
        form.reset();
        toast({ title: "Dépense enregistrée" });
      }
    });
  };

  const getCategoryBadge = (cat: string) => {
    const labels: Record<string, string> = {
      maintenance: "Maintenance", fuel: "Carburant", parts: "Pièces", 
      insurance: "Assurance", registration: "Enregistrement", repair: "Réparation", other: "Autre"
    };
    return <Badge variant="secondary">{labels[cat] || cat}</Badge>;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold tracking-tight" data-testid="page-title">Dépenses</h1>
          <p className="text-muted-foreground mt-1">Suivi des coûts de la flotte.</p>
        </div>
        
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button data-testid="btn-new-expense" variant="destructive" className="bg-red-600 hover:bg-red-700">
              <Plus className="w-4 h-4 mr-2" /> Nouvelle dépense
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Enregistrer une dépense</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField control={form.control} name="description" render={({ field }) => (
                    <FormItem><FormLabel>Description</FormLabel><FormControl><Input placeholder="Ex: Vidange" {...field} /></FormControl><FormMessage/></FormItem>
                )} />
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="amount" render={({ field }) => (
                      <FormItem><FormLabel>Montant</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage/></FormItem>
                  )} />
                  <FormField control={form.control} name="expenseDate" render={({ field }) => (
                      <FormItem><FormLabel>Date</FormLabel><FormControl><Input type="date" {...field} /></FormControl><FormMessage/></FormItem>
                  )} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="category" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Catégorie</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger><SelectValue placeholder="Catégorie" /></SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="maintenance">Maintenance</SelectItem>
                          <SelectItem value="fuel">Carburant</SelectItem>
                          <SelectItem value="parts">Pièces</SelectItem>
                          <SelectItem value="repair">Réparation</SelectItem>
                          <SelectItem value="insurance">Assurance</SelectItem>
                          <SelectItem value="registration">Enregistrement</SelectItem>
                          <SelectItem value="other">Autre</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="motorcycleId" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Moto (Optionnel)</FormLabel>
                      <Select onValueChange={(val) => field.onChange(val === "none" ? null : Number(val))} value={field.value ? String(field.value) : "none"}>
                        <FormControl>
                          <SelectTrigger><SelectValue placeholder="Général" /></SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="none">Général (Flotte)</SelectItem>
                          {motorcycles?.map(m => (
                            <SelectItem key={m.id} value={String(m.id)}>
                              {m.plateNumber}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
                <Button type="submit" className="w-full bg-red-600 hover:bg-red-700 text-white" disabled={createExpense.isPending}>
                  Enregistrer
                </Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="rounded-md border">
            <div className="grid grid-cols-4 md:grid-cols-5 gap-4 p-4 text-sm font-medium text-muted-foreground border-b bg-muted/50">
              <div className="col-span-2 md:col-span-2">Description</div>
              <div className="hidden md:block">Catégorie & Moto</div>
              <div className="text-right">Date</div>
              <div className="text-right">Montant</div>
            </div>
            <div className="divide-y">
              {isLoading ? (
                [1,2,3,4,5].map(i => <div key={i} className="p-4"><Skeleton className="h-6 w-full" /></div>)
              ) : expenses && expenses.length > 0 ? (
                expenses.map(expense => (
                  <div key={expense.id} className="grid grid-cols-4 md:grid-cols-5 gap-4 p-4 items-center hover:bg-muted/30 transition-colors">
                    <div className="col-span-2 md:col-span-2 flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-red-100 text-red-700 flex items-center justify-center shrink-0">
                        <Wrench className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="font-semibold text-sm leading-tight truncate max-w-[200px]">{expense.description}</p>
                      </div>
                    </div>
                    <div className="hidden md:flex flex-col items-start gap-1">
                      {getCategoryBadge(expense.category)}
                      {expense.motorcyclePlate && <span className="text-xs text-muted-foreground">{expense.motorcyclePlate}</span>}
                    </div>
                    <div className="text-right text-sm text-muted-foreground">
                      {formatDateTime(expense.createdAt)}
                    </div>
                    <div className="text-right font-bold text-destructive">
                      -{formatCurrency(expense.amount)}
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-8 text-center text-muted-foreground">
                  <Receipt className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  Aucune dépense enregistrée
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
