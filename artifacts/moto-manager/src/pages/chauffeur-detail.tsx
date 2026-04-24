import { useGetDriver, getGetDriverQueryKey } from "@workspace/api-client-react";
import { formatCurrency } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useParams } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { User, Phone, Calendar, CreditCard, Bike } from "lucide-react";
import { formatDate } from "@/lib/utils";

export default function ChauffeurDetail() {
  const params = useParams();
  const id = parseInt(params.id || "0");
  const { data: driver, isLoading } = useGetDriver(id, { query: { enabled: !!id, queryKey: getGetDriverQueryKey(id) } });

  if (isLoading) {
    return <div className="space-y-4"><Skeleton className="h-12 w-64"/><Skeleton className="h-64 w-full"/></div>;
  }

  if (!driver) return <div>Chauffeur non trouvé</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center text-primary">
          <User className="w-8 h-8" />
        </div>
        <div>
          <h1 className="text-3xl font-display font-bold tracking-tight">{driver.firstName} {driver.lastName}</h1>
          <div className="flex items-center gap-2 mt-1">
            <Badge variant="outline" className={driver.status === 'active' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : ''}>
              {driver.status === 'active' ? 'Actif' : 'Inactif'}
            </Badge>
            <span className="text-sm text-muted-foreground flex items-center gap-1"><Phone className="w-3 h-3"/> {driver.phone}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg">Informations</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">CIN / NIF</p>
                <p className="font-medium">{driver.nationalId || '-'}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Embauché le</p>
                <p className="font-medium flex items-center gap-2"><Calendar className="w-4 h-4"/> {formatDate(driver.hireDate)}</p>
              </div>
            </div>
            
            {driver.currentAssignment && (
              <div className="mt-6 p-4 bg-primary/5 rounded-lg border border-primary/10">
                <h4 className="text-sm font-semibold text-primary mb-2 flex items-center gap-2"><Bike className="w-4 h-4"/> Moto Actuelle</h4>
                <p className="font-bold">{driver.currentAssignment.motorcycleLabel} ({driver.currentAssignment.motorcyclePlate})</p>
                <p className="text-sm text-muted-foreground mt-1">Taux: {formatCurrency(driver.currentAssignment.dailyRate)} / jour</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Finances</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <p className="text-sm text-muted-foreground mb-1">Balance</p>
              <p className={`text-3xl font-bold ${driver.balance > 0 ? 'text-destructive' : 'text-emerald-600'}`}>
                {formatCurrency(driver.balance)}
              </p>
              {driver.balance > 0 && <p className="text-xs text-destructive mt-1">Montant dû</p>}
            </div>
            <div>
              <p className="text-sm text-muted-foreground mb-1">Total payé (historique)</p>
              <p className="text-xl font-bold flex items-center gap-2"><CreditCard className="w-5 h-5 text-primary"/> {formatCurrency(driver.totalPaid)}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
