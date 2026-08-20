import { useState } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { User, ArrowLeft, Mail } from "lucide-react";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";

export default function GuestLogin() {
  const [, setLocation] = useLocation();
  const [email, setEmail] = useState("");
  const [confirmationCode, setConfirmationCode] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [loginMethod, setLoginMethod] = useState<"email" | "demo">("demo");
  const { toast } = useToast();

  // Demo guest credentials
  const DEMO_GUEST_EMAIL = "guest@demo.com";
  const DEMO_GUEST_CODE = "DEMO123";

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    // Simulate authentication delay
    await new Promise(resolve => setTimeout(resolve, 800));

    if (loginMethod === "demo" && email === DEMO_GUEST_EMAIL && confirmationCode === DEMO_GUEST_CODE) {
      // Set auth status in localStorage for demo
      localStorage.setItem("guestAuth", "true");
      localStorage.setItem("guestUser", JSON.stringify({
        email: DEMO_GUEST_EMAIL,
        name: "Demo Guest",
        loginTime: Date.now()
      }));
      
      toast({
        title: "Login Successful",
        description: "Welcome to your guest dashboard!",
      });

      setLocation("/dashboard");
    } else if (loginMethod === "email") {
      // For email lookup, just store the email and redirect
      localStorage.setItem("guestAuth", "true");
      localStorage.setItem("guestUser", JSON.stringify({
        email: email,
        name: "Guest User",
        loginTime: Date.now()
      }));
      
      toast({
        title: "Access Granted",
        description: "Viewing bookings for your email address.",
      });

      setLocation(`/dashboard?email=${encodeURIComponent(email)}`);
    } else {
      toast({
        title: "Login Failed",
        description: "Invalid credentials. Use demo credentials or enter any email for lookup.",
        variant: "destructive",
      });
    }

    setIsLoading(false);
  };

  const handleDemoLogin = () => {
    localStorage.setItem("guestAuth", "true");
    localStorage.setItem("guestUser", JSON.stringify({
      email: DEMO_GUEST_EMAIL,
      firstName: "Demo",
      lastName: "Guest",
      name: "Demo Guest",
      phone: "+1-555-123-4567",
      loginTime: Date.now(),
      isDemo: true,
    }));
    toast({
      title: "Demo dashboard unlocked",
      description: "Welcome to your guest booking workspace.",
    });
    setLocation("/dashboard");
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-md bg-card border-border">
        <CardHeader className="text-center space-y-4">
          <div className="mx-auto w-12 h-12 bg-luxury-gold rounded-full flex items-center justify-center">
            <User className="w-6 h-6 text-black" />
          </div>
          <div>
            <CardTitle className="text-2xl text-foreground">Guest Access</CardTitle>
            <p className="text-muted-foreground mt-2">
              Access your bookings and reservation details
            </p>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Login Method Selection */}
          <div className="flex gap-2 p-1 bg-muted rounded-lg">
            <Button
              type="button"
              variant={loginMethod === "demo" ? "default" : "ghost"}
              className={`flex-1 ${loginMethod === "demo" ? "bg-luxury-gold text-black" : ""}`}
              onClick={() => setLoginMethod("demo")}
              data-testid="button-demo-login"
            >
              Demo Login
            </Button>
            <Button
              type="button"
              variant={loginMethod === "email" ? "default" : "ghost"}
              className={`flex-1 ${loginMethod === "email" ? "bg-luxury-gold text-black" : ""}`}
              onClick={() => setLoginMethod("email")}
            >
              Email Lookup
            </Button>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-foreground flex items-center gap-2">
                <Mail className="w-4 h-4" />
                Email Address
              </Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={loginMethod === "demo" ? "guest@demo.com" : "Enter your email"}
                className="bg-background border-border"
                required
                data-testid="input-email"
              />
            </div>
            
            {loginMethod === "demo" && (
              <div className="space-y-2">
                <Label htmlFor="confirmationCode" className="text-foreground">Confirmation Code</Label>
                <Input
                  id="confirmationCode"
                  type="text"
                  value={confirmationCode}
                  onChange={(e) => setConfirmationCode(e.target.value)}
                  placeholder="DEMO123"
                  className="bg-background border-border"
                  required
                  data-testid="input-password"
                />
              </div>
            )}

            <Button 
              type="submit" 
              className="w-full bg-luxury-gold text-black hover:bg-luxury-gold/90"
              disabled={isLoading}
              data-testid="button-login"
            >
              {isLoading ? "Accessing..." : loginMethod === "demo" ? "Sign In" : "Find My Bookings"}
            </Button>
          </form>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-card px-3 text-muted-foreground">or use the demo</span>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={handleDemoLogin}
            className="w-full border-luxury-gold/60 text-luxury-gold hover:bg-luxury-gold/10 hover:border-luxury-gold"
            data-testid="button-guest-demo-login"
          >
            <User className="w-4 h-4 mr-2" />
            Enter Guest Demo
          </Button>

          {loginMethod === "demo" ? (
            <div className="bg-muted/50 rounded-lg p-4 border border-border">
              <h4 className="font-medium text-foreground mb-2">Demo Credentials</h4>
              <div className="text-sm text-muted-foreground space-y-1">
                <p><strong>Email:</strong> guest@demo.com</p>
                <p><strong>Code:</strong> DEMO123</p>
              </div>
              <p className="text-xs text-muted-foreground mt-3">
                Use these credentials to access demo booking data and test the guest dashboard features.
              </p>
            </div>
          ) : (
            <div className="bg-muted/50 rounded-lg p-4 border border-border">
              <h4 className="font-medium text-foreground mb-2">Email Lookup</h4>
              <p className="text-sm text-muted-foreground">
                Enter any email address to search for associated bookings. In a production system, 
                this would be secured with proper authentication.
              </p>
            </div>
          )}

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