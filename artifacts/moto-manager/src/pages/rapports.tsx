import { useGetDashboardSummary, getGetDashboardSummaryQueryKey, useGetTopDrivers, getGetTopDriversQueryKey } from "@workspace/api-client-react";
import { formatCurrency } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart3, TrendingUp, TrendingDown, Users } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";

export default function Rapports() {
  const { data: summary, isLoading: isLoadingSummary } = useGetDashboardSummary({ query: { queryKey: getGetDashboardSummaryQueryKey() } });
  const { data: topDrivers, isLoading: isLoadingTopDrivers } = useGetTopDrivers({ query: { queryKey: getGetTopDriversQueryKey() } });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-display font-bold tracking-tight" data-testid="page-title">Rapports</h1>
        <p className="text-muted-foreground mt-1">Analyse de performance de votre flotte.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="bg-primary text-primary-foreground">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg font-medium opacity-90">Bénéfice Net Global</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoadingSummary ? <Skeleton className="h-10 w-32 bg-primary-foreground/20"/> : (
              <p className="text-4xl font-bold">{formatCurrency(summary?.netProfit || 0)}</p>
            )}
            <p className="text-sm mt-2 opacity-80">Revenus totaux - Dépenses totales</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-lg font-medium text-muted-foreground">Ce Mois</CardTitle>
            <TrendingUp className="w-5 h-5 text-emerald-600" />
          </CardHeader>
          <CardContent>
            {isLoadingSummary ? <Skeleton className="h-10 w-32"/> : (
              <div className="space-y-2">
                <p className="text-3xl font-bold text-emerald-600">+{formatCurrency(summary?.revenueThisMonth || 0)}</p>
                <div className="flex justify-between text-sm text-muted-foreground border-t pt-2">
                  <span>Dépenses:</span>
                  <span className="text-destructive font-medium">-{formatCurrency(summary?.expensesThisMonth || 0)}</span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-lg font-medium text-muted-foreground">Investissement</CardTitle>
            <BarChart3 className="w-5 h-5 text-primary" />
          </CardHeader>
          <CardContent>
            {isLoadingSummary ? <Skeleton className="h-10 w-32"/> : (
              <div className="space-y-2">
                <p className="text-3xl font-bold">{formatCurrency(summary?.fleetInvestment || 0)}</p>
                <p className="text-sm text-muted-foreground mt-2 border-t pt-2">Valeur d'achat de la flotte ({summary?.totalMotorcycles} motos)</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-display flex items-center gap-2">
              <Users className="w-5 h-5 text-primary" />
              Meilleurs chauffeurs
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {isLoadingTopDrivers ? (
                [1,2,3,4].map(i => <Skeleton key={i} className="h-14 w-full" />)
              ) : topDrivers && topDrivers.length > 0 ? (
                topDrivers.map((driver, index) => (
                  <div key={driver.driverId} className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/30">
                    <div className="flex items-center gap-4">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm
                        ${index === 0 ? 'bg-amber-100 text-amber-700' : 
                          index === 1 ? 'bg-gray-200 text-gray-700' : 
                          index === 2 ? 'bg-orange-100 text-orange-800' : 'bg-muted text-muted-foreground'}`}>
                        {index + 1}
                      </div>
                      <div>
                        <Link href={`/chauffeurs/${driver.driverId}`} className="font-semibold hover:underline">{driver.driverName}</Link>
                        <p className="text-xs text-muted-foreground">{driver.paymentCount} paiements</p>
                      </div>
                    </div>
                    <div className="font-bold text-emerald-600">
                      {formatCurrency(driver.totalPaid)}
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-6 text-muted-foreground">Pas assez de données</div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
