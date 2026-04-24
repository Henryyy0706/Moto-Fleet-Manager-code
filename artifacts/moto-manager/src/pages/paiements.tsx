import { useListPayments, getListPaymentsQueryKey, useCreatePayment, useListAssignments, getListAssignmentsQueryKey } from "@workspace/api-client-react";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Banknote, Plus, Receipt } from "lucide-react";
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

const paymentSchema = z.object({
  assignmentId: z.coerce.number().min(1, "Assignation requise"),
  amount: z.coerce.number().min(1, "Montant requis"),
  paymentDate: z.string(),
  method: z.enum(["cash", "moncash", "natcash", "bank", "other"]),
  notes: z.string().optional()
});

export default function Paiements() {
  const { data: payments, isLoading } = useListPayments(undefined, { query: { queryKey: getListPaymentsQueryKey() } });
  const { data: assignments } = useListAssignments({ query: { queryKey: getListAssignmentsQueryKey() } });
  
  const [isOpen, setIsOpen] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const createPayment = useCreatePayment();

  const form = useForm<z.infer<typeof paymentSchema>>({
    resolver: zodResolver(paymentSchema),
    defaultValues: {
      assignmentId: 0,
      amount: 1000,
      paymentDate: new Date().toISOString().split("T")[0],
      method: "cash",
      notes: ""
    }
  });

  const onSubmit = (data: z.infer<typeof paymentSchema>) => {
    createPayment.mutate({ data }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListPaymentsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListAssignmentsQueryKey() });
        // Also invalidate other queries that might depend on balances
        queryClient.invalidateQueries({ queryKey: ['/api/dashboard'] as any }); 
        setIsOpen(false);
        form.reset();
        toast({ title: "Paiement enregistré" });
      }
    });
  };

  const activeAssignments = assignments?.filter(a => a.active) || [];

  const getMethodBadge = (method: string) => {
    switch(method) {
      case 'cash': return <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200">Espèces</Badge>;
      case 'moncash': return <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">MonCash</Badge>;
      case 'natcash': return <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">NatCash</Badge>;
      default: return <Badge variant="outline" className="bg-gray-50 text-gray-700 border-gray-200">{method}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold tracking-tight" data-testid="page-title">Paiements</h1>
          <p className="text-muted-foreground mt-1">Historique des recettes journalières.</p>
        </div>
        
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button data-testid="btn-new-payment" className="bg-emerald-600 hover:bg-emerald-700 text-white">
              <Plus className="w-4 h-4 mr-2" /> Nouveau paiement
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Enregistrer un paiement</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField control={form.control} name="assignmentId" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Chauffeur / Moto</FormLabel>
                    <Select onValueChange={(val) => field.onChange(Number(val))} value={field.value ? String(field.value) : undefined}>
                      <FormControl>
                        <SelectTrigger><SelectValue placeholder="Sélectionner l'assignation active" /></SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {activeAssignments.map(a => (
                          <SelectItem key={a.id} value={String(a.id)}>
                            {a.driverName} - {a.motorcyclePlate} (Balance: {a.balance}G)
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="amount" render={({ field }) => (
                      <FormItem><FormLabel>Montant</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage/></FormItem>
                  )} />
                  <FormField control={form.control} name="paymentDate" render={({ field }) => (
                      <FormItem><FormLabel>Date</FormLabel><FormControl><Input type="date" {...field} /></FormControl><FormMessage/></FormItem>
                  )} />
                </div>
                <FormField control={form.control} name="method" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Méthode</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger><SelectValue placeholder="Méthode" /></SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="cash">Espèces</SelectItem>
                        <SelectItem value="moncash">MonCash</SelectItem>
                        <SelectItem value="natcash">NatCash</SelectItem>
                        <SelectItem value="bank">Banque</SelectItem>
                        <SelectItem value="other">Autre</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <Button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white" disabled={createPayment.isPending}>
                  Encaisser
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
              <div className="col-span-2 md:col-span-2">Chauffeur & Moto</div>
              <div className="hidden md:block">Méthode</div>
              <div className="text-right">Date</div>
              <div className="text-right">Montant</div>
            </div>
            <div className="divide-y">
              {isLoading ? (
                [1,2,3,4,5].map(i => <div key={i} className="p-4"><Skeleton className="h-6 w-full" /></div>)
              ) : payments && payments.length > 0 ? (
                payments.map(payment => (
                  <div key={payment.id} className="grid grid-cols-4 md:grid-cols-5 gap-4 p-4 items-center hover:bg-muted/30 transition-colors">
                    <div className="col-span-2 md:col-span-2 flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                        <Banknote className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="font-semibold text-sm leading-tight">{payment.driverName}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{payment.motorcyclePlate}</p>
                      </div>
                    </div>
                    <div className="hidden md:block">
                      {getMethodBadge(payment.method)}
                    </div>
                    <div className="text-right text-sm text-muted-foreground">
                      {formatDateTime(payment.createdAt)}
                    </div>
                    <div className="text-right font-bold text-emerald-600 dark:text-emerald-400">
                      +{formatCurrency(payment.amount)}
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-8 text-center text-muted-foreground">
                  <Receipt className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  Aucun paiement enregistré
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
