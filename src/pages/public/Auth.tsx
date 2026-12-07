import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Logo } from "@/components/common/Logo";
import { supabase, isConfigured } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import { errorMessage } from "@/lib/utils";
import { ArrowRight, Mail, Lock, User, Eye, EyeOff } from "lucide-react";

const loginSchema = z.object({ email: z.string().trim().email("Enter a valid email"), password: z.string().min(1, "Enter your password") });
const registerSchema = z.object({
  full_name: z.string().trim().min(2, "Enter your name").max(100),
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(8, "At least 8 characters").max(72),
  confirm: z.string(),
}).refine((v) => v.password === v.confirm, { message: "Passwords do not match", path: ["confirm"] });

function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-white flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-[420px]">
        <div className="mb-10 flex justify-center">
          <Logo size="auth" className="w-36" />
        </div>
        <div className="bg-white">
          {children}
        </div>
        <p className="mt-8 text-center text-sm text-black/50">
          By continuing, you agree to our{' '}
          <Link to="/terms" className="underline hover:text-black">Terms of Service</Link>{' '}
          and{' '}
          <Link to="/privacy-policy" className="underline hover:text-black">Privacy Policy</Link>
        </p>
      </div>
    </div>
  );
}

function InputWithIcon({ 
  label, 
  error, 
  icon: Icon, 
  type = "text", 
  showPasswordToggle = false,
  ...props 
}: { 
  label: string; 
  error?: string; 
  icon: React.ComponentType<{ className?: string }>;
  type?: string;
  showPasswordToggle?: boolean;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  const [showPassword, setShowPassword] = useState(false);
  const inputType = showPasswordToggle && showPassword ? "text" : type;
  const ToggleIcon = showPasswordToggle ? (showPassword ? EyeOff : Eye) : null;

  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-medium text-black/70">{label}</label>
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-black/30">
          <Icon className="h-5 w-5" />
        </div>
        <input
          type={inputType}
          className={`w-full pl-10 pr-10 py-3 border border-black/20 rounded-lg text-black placeholder-black/30 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-black/30 transition-colors ${
            error ? "border-red-300 focus:ring-red-200 focus:border-red-300" : ""
          }`}
          aria-invalid={error ? "true" : "false"}
          aria-describedby={error ? `${props.id}-error` : undefined}
          {...props}
        />
        {ToggleIcon && (
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute inset-y-0 right-0 pr-3 flex items-center text-black/30 hover:text-black/60"
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            <ToggleIcon className="h-5 w-5" />
          </button>
        )}
      </div>
      {error && <p id={`${props.id}-error`} className="text-sm text-red-500" role="alert">{error}</p>}
    </div>
  );
}

function Divider({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative my-6">
      <div className="absolute inset-0 flex items-center">
        <div className="w-full border-t border-black/10" />
      </div>
      <div className="relative flex justify-center text-sm">
        <span className="bg-white px-4 text-black/40">{children}</span>
      </div>
    </div>
  );
}

export function Login() {
  const { user, loading, isStaff } = useAuth();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;
  const destination = from ?? (isStaff ? "/admin" : "/account");
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof loginSchema>>({ resolver: zodResolver(loginSchema) });
  
  if (user) return loading ? (
    <div className="min-h-screen bg-white flex items-center justify-center px-4">
      <Logo size="auth" className="w-36 mx-auto" />
    </div>
  ) : <Navigate to={destination} replace />;

  const onSubmit = async (data: z.infer<typeof loginSchema>) => {
    const { error } = await supabase.auth.signInWithPassword(data);
    if (error) {
      toast.error(error.message);
    } else {
      navigate(destination, { replace: true });
    }
  };

  return (
    <AuthLayout>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        <div className="text-center mb-8">
          <h1 className="text-3xl font-display font-normal tracking-tight text-black">Sign in</h1>
          <p className="mt-2 text-sm text-black/50">Sign in or create an account.</p>
        </div>

        <InputWithIcon
          id="email"
          label="Email"
          error={errors.email?.message}
          icon={Mail}
          type="email"
          autoComplete="email"
          {...register("email")}
        />

        <InputWithIcon
          id="password"
          label="Password"
          error={errors.password?.message}
          icon={Lock}
          type="password"
          autoComplete="current-password"
          showPasswordToggle
          {...register("password")}
        />

        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 text-sm text-black/70 cursor-pointer">
            <input
              type="checkbox"
              className="w-4 h-4 rounded border-black/20 text-black focus:ring-black/20"
              defaultChecked
            />
            Receive email updates and offers
          </label>
          <Link to="/forgot-password" className="text-sm text-black/60 hover:text-black underline">
            Forgot password?
          </Link>
        </div>

        <Button type="submit" className="w-full h-12 text-sm uppercase tracking-[0.1em] bg-black text-white hover:bg-black/90" loading={isSubmitting}>
          Continue
          <ArrowRight className="h-4 w-4 ml-2" />
        </Button>

        <Divider>or</Divider>

        <Button 
          type="button" 
          variant="outline" 
          className="w-full h-12 text-sm uppercase tracking-[0.1em] border-black/20 text-black hover:bg-black/5"
        >
          <svg className="h-5 w-5 mr-2" viewBox="0 0 24 24">
            <path fill="currentColor" d="M12.545,10.239v3.821h5.445c-0.712,2.315-2.647,3.972-5.445,3.972c-3.327,0-6.033-2.706-6.033-6.033s2.706-6.033,6.033-6.033c1.498,0,2.866,0.548,3.921,1.453l2.814-2.814C17.548,1.629,15.175,0,12.545,0C7.047,0,2.562,4.485,2.562,9.983c0,2.271,0.77,4.359,2.064,5.939H2.555v3.821h5.977c0.325-0.782,0.54-1.617,0.54-2.491C8.532,11.903,8.358,11.099,8.358,10.239z"/>
            <path fill="currentColor" d="M20.044,20.044l-2.814,2.814c1.219,1.219,2.762,1.919,4.444,1.919c4.978,0,9.017-4.039,9.017-9.017c0-1.681-0.7-3.223-1.919-4.444l-2.814,2.814c0.782,1.023,1.251,2.258,1.251,3.564C24,17.776,22.034,19.742,20.044,20.044z"/>
          </svg>
          Continue with Google
        </Button>

        <p className="mt-6 text-center text-sm text-black/50">
          New here?{' '}
          <Link to="/register" state={{ from }} className="text-black font-medium hover:underline">
            Create an account
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}

export function Register() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from ?? "/account";
  const [sent, setSent] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof registerSchema>>({ resolver: zodResolver(registerSchema) });
  
  if (user) return <Navigate to={from} replace />;
  
  if (sent) return (
    <AuthLayout>
      <div className="text-center">
        <div className="mb-6 flex justify-center">
          <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center">
            <svg className="h-8 w-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
        </div>
        <h1 className="text-2xl font-display font-normal tracking-tight text-black mb-2">Check your email</h1>
        <p className="text-sm text-black/50 mb-8">We sent a confirmation link. Click it to activate your account.</p>
        <Link to="/login" className="text-sm text-black font-medium hover:underline">Back to sign in</Link>
      </div>
    </AuthLayout>
  );

  const onSubmit = async (data: z.infer<typeof registerSchema>) => {
    try {
      const { data: authData, error } = await supabase.auth.signUp({ 
        email: data.email, 
        password: data.password, 
        options: { data: { full_name: data.full_name }, emailRedirectTo: window.location.origin } 
      });
      if (error) throw error;
      if (authData.session) navigate(from, { replace: true }); else setSent(true);
    } catch (e) { toast.error(errorMessage(e)); }
  };

  return (
    <AuthLayout>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        <div className="text-center mb-8">
          <h1 className="text-3xl font-display font-normal tracking-tight text-black">Create account</h1>
          <p className="mt-2 text-sm text-black/50">Sign in or create an account.</p>
        </div>

        <InputWithIcon
          id="full_name"
          label="Full name"
          error={errors.full_name?.message}
          icon={User}
          autoComplete="name"
          {...register("full_name")}
        />

        <InputWithIcon
          id="email"
          label="Email"
          error={errors.email?.message}
          icon={Mail}
          type="email"
          autoComplete="email"
          {...register("email")}
        />

        <InputWithIcon
          id="password"
          label="Password"
          error={errors.password?.message}
          icon={Lock}
          type="password"
          autoComplete="new-password"
          showPasswordToggle
          {...register("password")}
        />

        <InputWithIcon
          id="confirm"
          label="Confirm password"
          error={errors.confirm?.message}
          icon={Lock}
          type="password"
          autoComplete="new-password"
          showPasswordToggle
          {...register("confirm")}
        />

        <div className="flex items-start gap-2">
          <input
            type="checkbox"
            id="marketing"
            className="mt-1 w-4 h-4 rounded border-black/20 text-black focus:ring-black/20"
            defaultChecked
          />
          <label htmlFor="marketing" className="text-sm text-black/70">
            Receive email updates and offers
          </label>
        </div>

        <Button type="submit" className="w-full h-12 text-sm uppercase tracking-[0.1em] bg-black text-white hover:bg-black/90" loading={isSubmitting}>
          Create account
          <ArrowRight className="h-4 w-4 ml-2" />
        </Button>

        <Divider>or</Divider>

        <Button 
          type="button" 
          variant="outline" 
          className="w-full h-12 text-sm uppercase tracking-[0.1em] border-black/20 text-black hover:bg-black/5"
        >
          <svg className="h-5 w-5 mr-2" viewBox="0 0 24 24">
            <path fill="currentColor" d="M12.545,10.239v3.821h5.445c-0.712,2.315-2.647,3.972-5.445,3.972c-3.327,0-6.033-2.706-6.033-6.033s2.706-6.033,6.033-6.033c1.498,0,2.866,0.548,3.921,1.453l2.814-2.814C17.548,1.629,15.175,0,12.545,0C7.047,0,2.562,4.485,2.562,9.983c0,2.271,0.77,4.359,2.064,5.939H2.555v3.821h5.977c0.325-0.782,0.54-1.617,0.54-2.491C8.532,11.903,8.358,11.099,8.358,10.239z"/>
            <path fill="currentColor" d="M20.044,20.044l-2.814,2.814c1.219,1.219,2.762,1.919,4.444,1.919c4.978,0,9.017-4.039,9.017-9.017c0-1.681-0.7-3.223-1.919-4.444l-2.814,2.814c0.782,1.023,1.251,2.258,1.251,3.564C24,17.776,22.034,19.742,20.044,20.044z"/>
          </svg>
          Continue with Google
        </Button>

        <p className="mt-6 text-center text-sm text-black/50">
          Already registered?{' '}
          <Link to="/login" className="text-black font-medium hover:underline">
            Sign in
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}