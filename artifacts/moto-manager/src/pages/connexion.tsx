import { useState } from "react";
import { useLocation } from "wouter";
import { Bike, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function Connexion() {
  const [, setLocation] = useLocation();
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    // Simulate network delay for polish
    setTimeout(() => {
      localStorage.setItem("motogestion_authed", "true");
      setLocation("/");
    }, 600);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col justify-center items-center p-4 relative overflow-hidden">
      {/* Decorative background elements */}
      <div className="absolute top-[-10%] right-[-5%] w-[40rem] h-[40rem] bg-primary/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-[-10%] left-[-5%] w-[30rem] h-[30rem] bg-secondary/5 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md bg-card border border-card-border rounded-2xl shadow-xl p-8 relative z-10">
        <div className="flex flex-col items-center mb-8 text-center">
          <div className="w-16 h-16 bg-primary rounded-xl flex items-center justify-center mb-4 shadow-lg">
            <Bike className="w-8 h-8 text-secondary" />
          </div>
          <h1 className="text-3xl font-display font-bold text-foreground">MotoGestion</h1>
          <p className="text-muted-foreground mt-2 font-medium">L'outil de gestion pour votre flotte.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="pin" className="text-sm font-semibold text-foreground">Code d'accès</Label>
            <Input 
              id="pin" 
              type="password" 
              placeholder="••••" 
              className="text-center text-2xl tracking-[0.5em] py-6 font-mono"
              required 
              data-testid="input-pin"
            />
          </div>
          
          <Button 
            type="submit" 
            className="w-full py-6 text-lg font-semibold group" 
            disabled={isLoading}
            data-testid="button-login"
          >
            {isLoading ? "Connexion..." : "Se connecter"}
            {!isLoading && <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />}
          </Button>
        </form>
      </div>

      <p className="mt-8 text-muted-foreground text-sm font-medium">
        Un espace sûr et clair pour votre argent.
      </p>
    </div>
  );
}
