import { useEffect, useState } from "react";
import { X, Crown, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { formatINR } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";

export function MembershipPopup({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || !isOpen) return null;

  const handleJoin = () => {
    if (!user) {
      onClose();
      navigate("/login", { state: { from: "/membership" } });
      return;
    }
    onClose();
    navigate("/membership");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="membership-popup-title">
      <div className="w-full max-w-md rounded-xl border border-border bg-card shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="relative">
          <button
            onClick={onClose}
            className="absolute right-4 top-4 z-10 rounded-full p-1.5 text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
            aria-label="Close membership popup"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="relative py-8 px-6 text-center">
            <div className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Crown className="h-7 w-7" />
            </div>
            <h2 id="membership-popup-title" className="text-2xl font-display font-bold">Join the Pack</h2>
            <p className="mt-2 text-sm text-muted-foreground">Unlock exclusive member benefits today</p>
          </div>
        </div>
        <div className="border-t border-border p-6 space-y-4">
          <div className="rounded-lg border border-border bg-accent/50 p-5">
            <div className="flex items-baseline justify-center gap-2">
              <span className="font-display text-4xl font-bold text-primary">₹149</span>
              <span className="text-sm text-muted-foreground">/ year</span>
            </div>
            <p className="mt-1 text-center text-xs text-muted-foreground">Yearly billing · One-time payment · No auto-renewal</p>
          </div>
          <ul className="space-y-3 text-sm">
            {[
              "Exclusive member prices on every product",
              "Early access to new drops",
              "Digital membership card with QR verification",
              "Priority customer support",
            ].map((benefit) => (
              <li key={benefit} className="flex items-start gap-3">
                <Check className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                <span className="text-foreground">{benefit}</span>
              </li>
            ))}
          </ul>
          <Button className="w-full" size="lg" onClick={handleJoin}>
            Become a Member
          </Button>
          <p className="text-center text-xs text-muted-foreground">Memberships do not auto-renew. Renew manually anytime.</p>
        </div>
      </div>
    </div>
  );
}