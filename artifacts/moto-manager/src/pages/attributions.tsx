import { useListAssignments, getListAssignmentsQueryKey, useCreateAssignment, useListDrivers, getListDriversQueryKey, useListMotorcycles, getListMotorcyclesQueryKey, useEndAssignment } from "@workspace/api-client-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { KeySquare, Plus, CheckCircle, Clock } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { Badge } from "@/components/ui/badge";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const assignmentSchema = z.object({
  driverId: z.coerce.number().min(1, "Chauffeur requis"),
  motorcycleId: z.coerce.number().min(1, "Moto requise"),
  startDate: z.string(),
  dailyRate: z.coerce.number().min(1, "Taux requis"),
});

export default function Attributions() {
  const { data: assignments, isLoading } = useListAssignments({ query: { queryKey: getListAssignmentsQueryKey() } });
  const { data: drivers } = useListDrivers({ query: { queryKey: getListDriversQueryKey() } });
  const { data: motorcycles } = useListMotorcycles({ query: { queryKey: getListMotorcyclesQueryKey() } });
  
  const [isOpen, setIsOpen] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const createAssignment = useCreateAssignment();
  const endAssignment = useEndAssignment();

  const form = useForm<z.infer<typeof assignmentSchema>>({
    resolver: zodResolver(assignmentSchema),
    defaultValues: {
      driverId: 0,
      motorcycleId: 0,
      startDate: new Date().toISOString().split("T")[0],
      dailyRate: 1000,
    }
  });

  const onSubmit = (data: z.infer<typeof assignmentSchema>) => {
    createAssignment.mutate({ data }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListAssignmentsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListMotorcyclesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListDriversQueryKey() });
        setIsOpen(false);
        form.reset();
        toast({ title: "Assignation créée avec succès" });
      }
    });
  };

  const handleEndAssignment = (id: number) => {
    endAssignment.mutate({ id, data: { endDate: new Date().toISOString().split("T")[0] } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListAssignmentsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListMotorcyclesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListDriversQueryKey() });
        toast({ title: "Assignation terminée" });
      }
    });
  };

  const activeAssignments = assignments?.filter(a => a.active) || [];
  const pastAssignments = assignments?.filter(a => !a.active) || [];

  const availableMotos = motorcycles?.filter(m => m.status === 'available') || [];
  const availableDrivers = drivers?.filter(d => d.status === 'active') || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold tracking-tight" data-testid="page-title">Attributions</h1>
          <p className="text-muted-foreground mt-1">Gérez qui conduit quelle moto.</p>
        </div>
        
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button data-testid="btn-new-attribution">
              <Plus className="w-4 h-4 mr-2" /> Nouvelle attribution
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Associer un chauffeur et une moto</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField control={form.control} name="driverId" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Chauffeur</FormLabel>
                    <Select onValueChange={(val) => field.onChange(Number(val))} value={field.value ? String(field.value) : undefined}>
                      <FormControl>
                        <SelectTrigger><SelectValue placeholder="Sélectionner un chauffeur" /></SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {availableDrivers.map(d => (
                          <SelectItem key={d.id} value={String(d.id)}>{d.firstName} {d.lastName}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="motorcycleId" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Moto</FormLabel>
                    <Select onValueChange={(val) => field.onChange(Number(val))} value={field.value ? String(field.value) : undefined}>
                      <FormControl>
                        <SelectTrigger><SelectValue placeholder="Sélectionner une moto" /></SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {availableMotos.map(m => (
                          <SelectItem key={m.id} value={String(m.id)}>{m.brand} {m.model} - {m.plateNumber}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="dailyRate" render={({ field }) => (
                      <FormItem><FormLabel>Taux journalier</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage/></FormItem>
                  )} />
                  <FormField control={form.control} name="startDate" render={({ field }) => (
                      <FormItem><FormLabel>Date de début</FormLabel><FormControl><Input type="date" {...field} /></FormControl><FormMessage/></FormItem>
                  )} />
                </div>
                <Button type="submit" className="w-full" disabled={createAssignment.isPending}>Assigner</Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs defaultValue="active" className="w-full">
        <TabsList>
          <TabsTrigger value="active">Actives ({activeAssignments.length})</TabsTrigger>
          <TabsTrigger value="past">Historique</TabsTrigger>
        </TabsList>
        
        <TabsContent value="active" className="mt-6 space-y-4">
          {isLoading ? (
            [1,2].map(i => <Skeleton key={i} className="h-24 w-full" />)
          ) : activeAssignments.length > 0 ? (
            activeAssignments.map(assignment => (
              <Card key={assignment.id}>
                <CardContent className="p-0">
                  <div className="flex flex-col sm:flex-row items-center justify-between p-4 sm:p-6 gap-4">
                    <div className="flex items-center gap-4 w-full sm:w-auto">
                      <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center text-primary shrink-0">
                        <KeySquare className="w-6 h-6" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <Link href={`/chauffeurs/${assignment.driverId}`} className="font-semibold text-lg hover:underline text-foreground">
                            {assignment.driverName}
                          </Link>
                          <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                            Actif
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground flex items-center gap-2">
                          <Link href={`/motos/${assignment.motorcycleId}`} className="hover:underline hover:text-primary">
                            {assignment.motorcycleLabel} ({assignment.motorcyclePlate})
                          </Link>
                          <span>•</span>
                          <span>Depuis le {formatDate(assignment.startDate)}</span>
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto gap-6 sm:gap-8">
                      <div className="text-left sm:text-right">
                        <p className="text-xs text-muted-foreground">Taux</p>
                        <p className="font-semibold">{formatCurrency(assignment.dailyRate)}/j</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-muted-foreground">Balance</p>
                        <p className={`font-bold ${assignment.balance > 0 ? 'text-destructive' : 'text-emerald-600'}`}>
                          {formatCurrency(assignment.balance)}
                        </p>
                      </div>
                      <Button variant="outline" className="text-destructive hover:bg-destructive hover:text-destructive-foreground" onClick={() => handleEndAssignment(assignment.id)} disabled={endAssignment.isPending}>
                        Terminer
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <div className="text-center py-12 border rounded-lg bg-card/50">
              <CheckCircle className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-muted-foreground">Aucune attribution active.</p>
            </div>
          )}
        </TabsContent>

        <TabsContent value="past" className="mt-6 space-y-4">
          {pastAssignments.length > 0 ? (
            pastAssignments.map(assignment => (
              <Card key={assignment.id} className="opacity-75 hover:opacity-100 transition-opacity">
                <CardContent className="p-4 sm:p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-muted rounded-xl flex items-center justify-center text-muted-foreground shrink-0">
                      <Clock className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-semibold text-foreground">{assignment.driverName}</span>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {assignment.motorcycleLabel} ({assignment.motorcyclePlate})
                      </p>
                    </div>
                  </div>
                  
                  <div className="text-right text-sm text-muted-foreground">
                    <p>{formatDate(assignment.startDate)} - {formatDate(assignment.endDate)}</p>
                    <p className="font-medium mt-1 text-foreground">Total payé: {formatCurrency(assignment.totalPaid)}</p>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <div className="text-center py-12 border rounded-lg bg-card/50">
              <p className="text-muted-foreground">Aucun historique d'attribution.</p>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
