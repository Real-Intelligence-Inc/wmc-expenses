import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import wmcLogo from "@/assets/wmc-logo.png";

const Login = () => {
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email.trim()) {
      toast.error("Please enter your email address");
      return;
    }

    setIsLoading(true);
    
    const result = await login(email);
    
    setIsLoading(false);
    
    if (result.success) {
      toast.success("Welcome back!");
      navigate("/", { replace: true });
    } else {
      toast.error(result.error || "Login failed");
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 bg-background">
      {/* Logo */}
      <div className="mb-8">
        <img src={wmcLogo} alt="World Moto Clash" className="h-24 w-auto" />
      </div>

      {/* Title */}
      <h1 className="text-3xl font-bold text-foreground mb-2 tracking-wide">
        WMC EXPENSES
      </h1>
      <p className="text-muted-foreground mb-8 text-lg">
        Sign in with your WMC member email
      </p>

      {/* Login Form */}
      <div className="w-full max-w-sm">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="email" className="text-sm font-semibold uppercase tracking-wide">
              Email Address
            </Label>
            <Input
              id="email"
              type="email"
              placeholder="you@worldmotoclash.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isLoading}
              autoComplete="email"
              autoFocus
              className="bg-card border-border h-12 text-lg"
            />
          </div>
          <Button 
            type="submit" 
            className="w-full h-12 text-lg font-bold uppercase tracking-wide" 
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Verifying...
              </>
            ) : (
              "Sign In"
            )}
          </Button>
        </form>
      </div>
    </div>
  );
};

export default Login;
