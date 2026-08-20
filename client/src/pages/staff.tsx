import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import StaffManagement from "@/components/staff-management";
import { PageLoad } from "@/components/animated";

export default function Staff() {
  const [, setLocation] = useLocation();

  return (
    <PageLoad className="min-h-screen bg-background text-foreground">
      {/* Navigation Header */}
      <div className="sticky top-0 z-10 bg-background border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Button 
              variant="ghost" 
              onClick={() => setLocation('/admin')}
              className="flex items-center gap-2 text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Admin Dashboard
            </Button>
            
            <div className="hidden sm:flex items-center gap-4">
              <Button 
                variant="outline"
                onClick={() => setLocation('/reviews')}
                className="border-border hover:bg-muted"
              >
                View Reviews
              </Button>
              <Button 
                variant="outline"
                onClick={() => setLocation('/loyalty')}
                className="border-border hover:bg-muted"
              >
                Loyalty Program
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <StaffManagement />
    </PageLoad>
  );
}