import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { 
  LayoutDashboard, 
  Users, 
  Bike, 
  KeySquare, 
  Banknote, 
  Receipt, 
  BarChart3, 
  LogOut,
  Menu
} from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";

const NAV_ITEMS = [
  { href: "/", label: "Tableau de bord", icon: LayoutDashboard },
  { href: "/chauffeurs", label: "Chauffeurs", icon: Users },
  { href: "/motos", label: "Motos", icon: Bike },
  { href: "/attributions", label: "Attributions", icon: KeySquare },
  { href: "/paiements", label: "Paiements", icon: Banknote },
  { href: "/depenses", label: "Dépenses", icon: Receipt },
  { href: "/rapports", label: "Rapports", icon: BarChart3 },
];

export default function Layout({ children }: { children: ReactNode }) {
  const [location, setLocation] = useLocation();

  const handleLogout = () => {
    localStorage.removeItem("motogestion_authed");
    setLocation("/connexion");
  };

  const NavLinks = () => (
    <>
      <div className="px-4 py-6">
        <h2 className="text-xl font-display font-bold text-primary flex items-center gap-2">
          <Bike className="w-6 h-6 text-secondary" />
          MotoGestion
        </h2>
      </div>
      <div className="flex-1 px-3 space-y-1">
        {NAV_ITEMS.map((item) => {
          const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
          return (
            <Link key={item.href} href={item.href} className="block" data-testid={`nav-${item.label.toLowerCase()}`}>
              <div
                className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
                  isActive 
                    ? "bg-primary text-primary-foreground" 
                    : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                }`}
              >
                <item.icon className={`w-5 h-5 ${isActive ? "text-secondary" : ""}`} />
                {item.label}
              </div>
            </Link>
          );
        })}
      </div>
      <div className="p-4 border-t border-sidebar-border">
        <Button 
          variant="ghost" 
          className="w-full justify-start text-sidebar-foreground/70 hover:text-destructive hover:bg-destructive/10" 
          onClick={handleLogout}
          data-testid="nav-logout"
        >
          <LogOut className="w-5 h-5 mr-3" />
          Déconnexion
        </Button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-background flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 bg-sidebar border-r border-sidebar-border fixed inset-y-0 z-50">
        <NavLinks />
      </aside>

      {/* Mobile Header */}
      <header className="md:hidden flex items-center justify-between p-4 bg-sidebar border-b border-sidebar-border fixed top-0 inset-x-0 z-50 h-16">
        <h2 className="text-lg font-display font-bold text-primary flex items-center gap-2">
          <Bike className="w-5 h-5 text-secondary" />
          MotoGestion
        </h2>
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="text-sidebar-foreground">
              <Menu className="w-6 h-6" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-64 bg-sidebar p-0 border-r border-sidebar-border flex flex-col">
            <NavLinks />
          </SheetContent>
        </Sheet>
      </header>

      {/* Main Content */}
      <main className="flex-1 md:pl-64 pt-16 md:pt-0">
        <div className="p-4 md:p-8 max-w-7xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
