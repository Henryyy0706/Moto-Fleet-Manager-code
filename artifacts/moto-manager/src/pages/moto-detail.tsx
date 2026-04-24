import { useGetMotorcycle, getGetMotorcycleQueryKey } from "@workspace/api-client-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useParams } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Bike, User, Receipt, Calendar, Wrench } from "lucide-react";
import { Link } from "wouter";

export default function MotoDetail() {
  const params = useParams();
  const id = parseInt(params.id || "0");
  const { data: moto, isLoading } = useGetMotorcycle(id, { query: { enabled: !!id, queryKey: getGetMotorcycleQueryKey(id) } });

  if (isLoading) {
    return <div className="space-y-4"><Skeleton className="h-12 w-64"/><Skeleton className="h-64 w-full"/></div>;
  }

  if (!moto) return <div>Moto non trouvée</div>;

  const getStatusBadge = (status: string) => {
    switch(status) {
      case 'available': return <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200">Disponible</Badge>;
      case 'assigned': return <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">Assignée</Badge>;
      case 'maintenance': return <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">Maintenance</Badge>;
      case 'sold': return <Badge variant="outline" className="bg-gray-50 text-gray-700 border-gray-200">Vendue</Badge>;
      default: return <Badge variant="outline">{status}</Badge>;
    }
  };

  const profit = moto.totalRevenue - moto.totalExpenses - moto.purchasePrice;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center text-primary">
          <Bike className="w-8 h-8" />
        </div>
        <div>
          <h1 className="text-3xl font-display font-bold tracking-tight">{moto.brand} {moto.model}</h1>
          <div className="flex items-center gap-3 mt-1">
            {getStatusBadge(moto.status)}
            <span className="text-sm font-mono text-muted-foreground px-2 py-0.5 bg-muted rounded">{moto.plateNumber}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Informations</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Couleur</p>
                  <p className="font-medium">{moto.color || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Année</p>
                  <p className="font-medium">{moto.year || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Kilométrage</p>
                  <p className="font-medium">{moto.mileage ? `${moto.mileage} km` : '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Achetée le</p>
                  <p className="font-medium flex items-center gap-2"><Calendar className="w-4 h-4"/> {formatDate(moto.purchaseDate)}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Prix d'achat</p>
                  <p className="font-medium">{formatCurrency(moto.purchasePrice)}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">VIN</p>
                  <p className="font-medium font-mono text-sm">{moto.vin || '-'}</p>
                </div>
              </div>
              
              {moto.currentAssignment && (
                <div className="mt-6 p-4 bg-primary/5 rounded-lg border border-primary/10">
                  <h4 className="text-sm font-semibold text-primary mb-2 flex items-center gap-2"><User className="w-4 h-4"/> Assignation actuelle</h4>
                  <Link href={`/chauffeurs/${moto.currentAssignment.driverId}`} className="font-bold hover:underline text-foreground">
                    {moto.currentAssignment.driverName}
                  </Link>
                  <div className="flex gap-4 mt-2">
                    <p className="text-sm text-muted-foreground">Depuis: {formatDate(moto.currentAssignment.startDate)}</p>
                    <p className="text-sm text-muted-foreground">Taux: {formatCurrency(moto.currentAssignment.dailyRate)}/j</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Rentabilité</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <p className="text-sm text-muted-foreground mb-1 flex items-center gap-2">Revenus générés</p>
                <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                  +{formatCurrency(moto.totalRevenue)}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1 flex items-center gap-2"><Wrench className="w-4 h-4"/> Dépenses</p>
                <p className="text-xl font-bold text-destructive">
                  -{formatCurrency(moto.totalExpenses)}
                </p>
              </div>
              <div className="pt-4 border-t">
                <p className="text-sm text-muted-foreground mb-1">Profit net (après achat)</p>
                <p className={`text-2xl font-bold ${profit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-500'}`}>
                  {profit > 0 ? '+' : ''}{formatCurrency(profit)}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
