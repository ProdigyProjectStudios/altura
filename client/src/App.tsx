import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Home from "@/pages/home";
import Admin from "@/pages/admin";
import AdminLogin from "@/pages/admin-login";
import Dashboard from "@/pages/dashboard";
import GuestLogin from "@/pages/guest-login";
import Loyalty from "@/pages/loyalty";
import Revenue from "@/pages/revenue";
import Staff from "@/pages/staff";
import Reviews from "@/pages/reviews";
import Checkout from "@/pages/checkout";
import BookingSuccess from "@/pages/booking-success";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/admin" component={Admin} />
      <Route path="/admin-login" component={AdminLogin} />
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/guest-login" component={GuestLogin} />
      <Route path="/loyalty" component={Loyalty} />
      <Route path="/revenue" component={Revenue} />
      <Route path="/staff" component={Staff} />
      <Route path="/reviews" component={Reviews} />
      <Route path="/checkout" component={Checkout} />
      <Route path="/booking-success" component={BookingSuccess} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
