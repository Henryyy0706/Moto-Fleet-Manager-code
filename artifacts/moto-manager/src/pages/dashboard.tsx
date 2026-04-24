import { useGetDashboardSummary, getGetDashboardSummaryQueryKey, useGetTodayCollection, getGetTodayCollectionQueryKey, useGetRevenueTrend, getGetRevenueTrendQueryKey, useGetRecentActivity, getGetRecentActivityQueryKey, useGetTopDrivers, getGetTopDriversQueryKey } from "@workspace/api-client-react";
import { formatCurrency } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Bike, KeySquare, TrendingUp, AlertCircle, CheckCircle2, ChevronRight, Activity, Wallet, Receipt, Banknote } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { Badge } from "@/components/ui/badge";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";

export default function Dashboard() {
  const { data: summary, isLoading: isLoadingSummary } = useGetDashboardSummary({ query: { queryKey: getGetDashboardSummaryQueryKey() } });
  const { data: todayCollection, isLoading: isLoadingCollection } = useGetTodayCollection({ query: { queryKey: getGetTodayCollectionQueryKey() } });
  const { data: revenueTrend, isLoading: isLoadingTrend } = useGetRevenueTrend({ query: { queryKey: getGetRevenueTrendQueryKey() } });
  const { data: recentActivity, isLoading: isLoadingActivity } = useGetRecentActivity({ query: { queryKey: getGetRecentActivityQueryKey() } });
  const { data: topDrivers, isLoading: isLoadingTopDrivers } = useGetTopDrivers({ query: { queryKey: getGetTopDriversQueryKey() } });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-display font-bold tracking-tight text-foreground" data-testid="page-title">Tableau de bord</h1>
        <p className="text-muted-foreground mt-1 font-medium">Voici la situation de votre flotte aujourd'hui.</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard 
          title="Recette Aujourd'hui" 
          value={isLoadingSummary ? null : formatCurrency(summary?.revenueToday || 0)} 
          subtitle={isLoadingSummary ? null : `${formatCurrency(summary?.expectedToday || 0)} attendus`}
          icon={Wallet} 
          trend="up"
        />
        <KpiCard 
          title="Motos Actives" 
          value={isLoadingSummary ? null : summary?.assignedMotorcycles?.toString() || "0"} 
          subtitle={isLoadingSummary ? null : `sur ${summary?.totalMotorcycles || 0} motos au total`}
          icon={Bike} 
        />
        <KpiCard 
          title="Chauffeurs Actifs" 
          value={isLoadingSummary ? null : summary?.activeDrivers?.toString() || "0"} 
          subtitle={isLoadingSummary ? null : `sur ${summary?.totalDrivers || 0} inscrits`}
          icon={Users} 
        />
        <KpiCard 
          title="Balance en retard" 
          value={isLoadingSummary ? null : formatCurrency(summary?.outstandingBalance || 0)} 
          subtitle="À recouvrer"
          icon={AlertCircle} 
          trend="down"
          alert={summary?.outstandingBalance ? summary.outstandingBalance > 0 : false}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Chart & Recent */}
        <div className="lg:col-span-2 space-y-8">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-display flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-primary" />
                Tendance des revenus (30 derniers jours)
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoadingTrend ? (
                <Skeleton className="h-[300px] w-full" />
              ) : revenueTrend && revenueTrend.length > 0 ? (
                <div className="h-[300px] w-full mt-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={revenueTrend} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                      <XAxis 
                        dataKey="date" 
                        tickFormatter={(str) => format(parseISO(str), 'd MMM', { locale: fr })}
                        stroke="hsl(var(--muted-foreground))"
                        fontSize={12}
                        tickLine={false}
                        axisLine={false}
                      />
                      <YAxis 
                        tickFormatter={(val) => `${val/1000}k`}
                        stroke="hsl(var(--muted-foreground))"
                        fontSize={12}
                        tickLine={false}
                        axisLine={false}
                        width={40}
                      />
                      <Tooltip 
                        formatter={(value: number) => [formatCurrency(value), "Revenu"]}
                        labelFormatter={(label: string) => format(parseISO(label), 'd MMMM yyyy', { locale: fr })}
                        contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))', boxShadow: 'var(--shadow-sm)' }}
                      />
                      <Area type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" strokeWidth={3} fillOpacity={1} fill="url(#colorRevenue)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                  Pas de données
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg font-display flex items-center gap-2">
                <Activity className="w-5 h-5 text-primary" />
                Activité récente
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoadingActivity ? (
                <div className="space-y-4">
                  {[1,2,3].map(i => <Skeleton key={i} className="h-16 w-full" />)}
                </div>
              ) : recentActivity && recentActivity.length > 0 ? (
                <div className="space-y-4">
                  {recentActivity.map((activity) => (
                    <div key={activity.id} className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                          activity.type === 'payment' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' :
                          activity.type === 'expense' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' :
                          'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                        }`}>
                          {activity.type === 'payment' && <Wallet className="w-5 h-5" />}
                          {activity.type === 'expense' && <Receipt className="w-5 h-5" />}
                          {(activity.type === 'assignment_start' || activity.type === 'assignment_end') && <KeySquare className="w-5 h-5" />}
                        </div>
                        <div>
                          <p className="font-medium text-sm text-foreground">{activity.title}</p>
                          <p className="text-xs text-muted-foreground">{activity.subtitle}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        {activity.amount != null && (
                          <p className={`font-bold text-sm ${activity.type === 'expense' ? 'text-destructive' : 'text-emerald-600 dark:text-emerald-400'}`}>
                            {activity.type === 'expense' ? '-' : '+'}{formatCurrency(activity.amount)}
                          </p>
                        )}
                        <p className="text-xs text-muted-foreground">
                          {format(parseISO(activity.timestamp), "HH:mm")}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6 text-muted-foreground">Aucune activité récente</div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Collections */}
        <div className="space-y-8">
          <Card className="border-primary/20 shadow-md">
            <CardHeader className="bg-primary/5 pb-4 border-b border-primary/10">
              <CardTitle className="text-lg font-display flex items-center gap-2">
                <Banknote className="w-5 h-5 text-primary" />
                Collectes du jour
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              {isLoadingCollection ? (
                <div className="space-y-4">
                  {[1,2,3,4].map(i => <Skeleton key={i} className="h-16 w-full" />)}
                </div>
              ) : todayCollection && todayCollection.length > 0 ? (
                <div className="space-y-3">
                  {todayCollection.map((row) => (
                    <div key={row.assignmentId} className="flex flex-col p-3 border rounded-lg hover:border-primary/50 transition-colors">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <Link href={`/chauffeurs/${row.driverId}`} className="font-semibold text-sm hover:underline hover:text-primary">
                            {row.driverName}
                          </Link>
                          <p className="text-xs text-muted-foreground">{row.motorcyclePlate}</p>
                        </div>
                        {row.paid ? (
                          <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-800">Payé</Badge>
                        ) : (
                          <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-800">En attente</Badge>
                        )}
                      </div>
                      <div className="flex justify-between items-end mt-1">
                        <div className="text-xs text-muted-foreground">
                          Attendu: {formatCurrency(row.expected)}
                        </div>
                        <Link href={`/chauffeurs/${row.driverId}`} className="text-xs font-medium text-primary flex items-center hover:underline">
                          Voir <ChevronRight className="w-3 h-3 ml-1" />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <CheckCircle2 className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
                  <p className="text-muted-foreground text-sm">Tout est en ordre pour aujourd'hui.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

      </div>
    </div>
  );
}

function KpiCard({ title, value, subtitle, icon: Icon, trend, alert }: { title: string, value: string | null, subtitle: string | null, icon: any, trend?: 'up'|'down', alert?: boolean }) {
  return (
    <Card className={`overflow-hidden ${alert ? 'border-destructive/50 ring-1 ring-destructive/20' : ''}`}>
      <CardContent className="p-6">
        <div className="flex justify-between items-start">
          <div className="space-y-2">
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            {value === null ? (
              <Skeleton className="h-8 w-24" />
            ) : (
              <p className={`text-3xl font-bold tracking-tight ${alert ? 'text-destructive' : 'text-foreground'}`}>{value}</p>
            )}
            {subtitle === null ? (
              <Skeleton className="h-4 w-32" />
            ) : (
              <p className="text-xs text-muted-foreground">{subtitle}</p>
            )}
          </div>
          <div className={`p-3 rounded-xl ${alert ? 'bg-destructive/10 text-destructive' : 'bg-primary/10 text-primary'}`}>
            <Icon className="w-5 h-5" />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
