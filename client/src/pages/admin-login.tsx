import { useState } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Shield, ArrowLeft } from "lucide-react";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";

export default function AdminLogin() {
  const [, setLocation] = useLocation();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isDemoLoading, setIsDemoLoading] = useState(false);
  const { toast } = useToast();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const response = await fetch("/api/admin/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload.message || "Unable to sign in.");
      }
      toast({
        title: "Login Successful",
        description: "Welcome to the admin dashboard!",
      });
      setLocation("/admin");
    } catch (error) {
      toast({
        title: "Login Failed",
        description: error instanceof Error ? error.message : "Please check your staff credentials.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoAccess = async () => {
    setIsDemoLoading(true);
    try {
      const response = await fetch("/api/admin/demo-session", { method: "POST" });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.message || "Unable to start demo access.");
      toast({
        title: "Demo workspace ready",
        description: "You are signed in as a reviewer. No credentials are required.",
      });
      setLocation("/admin");
    } catch (error) {
      toast({
        title: "Demo access unavailable",
        description: error instanceof Error ? error.message : "Please use staff credentials instead.",
        variant: "destructive",
      });
    } finally {
      setIsDemoLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-md bg-card border-border">
        <CardHeader className="text-center space-y-4">
          <div className="mx-auto w-12 h-12 bg-luxury-gold rounded-full flex items-center justify-center">
            <Shield className="w-6 h-6 text-black" />
          </div>
          <div>
            <CardTitle className="text-2xl text-foreground">Admin Access</CardTitle>
            <p className="text-muted-foreground mt-2">
              Sign in to access the hotel management dashboard
            </p>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="username" className="text-foreground">Username</Label>
              <Input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter admin username"
                className="bg-background border-border"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-foreground">Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                className="bg-background border-border"
                required
              />
            </div>
            <Button 
              type="submit" 
              className="w-full bg-luxury-gold text-black hover:bg-luxury-gold/90"
              disabled={isLoading}
            >
              {isLoading ? "Signing In..." : "Sign In"}
            </Button>
          </form>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-card px-3 text-muted-foreground">Portfolio review</span>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            className="w-full border-luxury-gold/60 text-luxury-gold hover:bg-luxury-gold/10"
            onClick={handleDemoAccess}
            disabled={isLoading || isDemoLoading}
            data-testid="button-enter-demo"
          >
            {isDemoLoading ? "Opening Demo Workspace..." : "Enter Demo Workspace"}
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            One click for reviewers · server-side session · no password required
          </p>

          <div className="bg-muted/50 rounded-lg p-4 border border-border">
            <h4 className="font-medium text-foreground mb-2">Staff-only workspace</h4>
            <p className="text-sm text-muted-foreground">
              Operations data and approvals are protected by a signed server session. Use the staff credentials configured for this environment.
            </p>
          </div>

          <div className="text-center">
            <Link href="/">
              <Button variant="ghost" className="text-muted-foreground hover:text-foreground">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Hotel
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}