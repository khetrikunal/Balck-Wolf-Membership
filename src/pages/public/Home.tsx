import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowRight, Crown, MoveUpRight, Palette, ShoppingBag, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ProductGrid } from "@/components/product/ProductCard";
import { QueryBoundary } from "@/components/common/States";
import { fetchBestSellers, fetchCategories, fetchProducts, fetchSetting, fetchTestimonials, subscribeNewsletter } from "@/services/catalog";
import { errorMessage } from "@/lib/utils";
import { publicImageUrl } from "@/lib/supabase";

function Section({ eyebrow, title, to, children }: { eyebrow: string; title: string; to?: string; children: React.ReactNode }) {
  return (
    <section className="section container">
      <div className="mb-9 flex items-end justify-between md:mb-12">
        <div><p className="eyebrow mb-3">{eyebrow}</p><h2 className="text-5xl leading-none md:text-7xl">{title}</h2></div>
        {to && <Link to={to} className="hidden items-center gap-2 border-b border-primary/50 pb-2 text-[10px] uppercase tracking-[0.18em] text-foreground transition-colors hover:text-primary md:flex">View collection <ArrowRight className="h-3.5 w-3.5" /></Link>}
      </div>
      {children}
    </section>
  );
}

const ProductRail = ({ query, emptyTitle }: { query: ReturnType<typeof useQuery<any>>; emptyTitle: string }) => (
  <QueryBoundary query={query} empty={{ title: emptyTitle, hint: "Check back soon." }}>{(d) => <ProductGrid products={d} />}</QueryBoundary>
);

interface Hotspot {
  id: string;
  top: string;
  left: string;
  productId: string;
  productName: string;
  price: number;
  image: string;
  sizes: string[];
}

export default function Home() {
  const hero = useQuery({ queryKey: ["setting", "hero"], queryFn: () => fetchSetting<{ headline: string; subheadline: string }>("hero") });
  const featured = useQuery({ queryKey: ["products", "featured"], queryFn: () => fetchProducts({ featured: true, limit: 4 }) });
  const fresh = useQuery({ queryKey: ["products", "new"], queryFn: () => fetchProducts({ newArrival: true, limit: 4 }) });
  const best = useQuery({ queryKey: ["products", "best"], queryFn: () => fetchBestSellers(4) });
  const exclusive = useQuery({ queryKey: ["products", "exclusive"], queryFn: () => fetchProducts({ exclusive: true, limit: 4 }) });
  const testimonials = useQuery({ queryKey: ["testimonials"], queryFn: fetchTestimonials });
  const categories = useQuery({ queryKey: ["categories"], queryFn: fetchCategories });
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [videoEnabled, setVideoEnabled] = useState(false);
  const [activeHotspot, setActiveHotspot] = useState<Hotspot | null>(null);
  const heroVideoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const viewport = window.matchMedia("(min-width: 768px)");
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setVideoEnabled(viewport.matches && !motion.matches);
    update();
    viewport.addEventListener("change", update);
    motion.addEventListener("change", update);
    return () => { viewport.removeEventListener("change", update); motion.removeEventListener("change", update); };
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Element | null;
      if (activeHotspot && target && !target.closest('[data-hotspot-popup]') && !target.closest('[data-hotspot-trigger]')) {
        setActiveHotspot(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [activeHotspot]);

  async function subscribe(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    try { await subscribeNewsletter(email.trim()); toast.success("You're on the list."); setEmail(""); }
    catch (err) { toast.error(errorMessage(err)); } finally { setBusy(false); }
  }

  const allProducts = useQuery({ queryKey: ["products", "all"], queryFn: () => fetchProducts({ limit: 50 }) });
  
  const hotspots: Hotspot[] = [
    {
      id: "hoodie",
      top: "35%",
      left: "50%",
      productId: "",
      productName: "Black Wolf Hoodie",
      price: 2499,
      image: "/download%20(1).jpg",
      sizes: ["S", "M", "L", "XL", "XXL"]
    },
    {
      id: "trackpants",
      top: "68%",
      left: "50%",
      productId: "",
      productName: "Track Pants",
      price: 1899,
      image: "/download.jpg",
      sizes: ["S", "M", "L", "XL", "XXL"]
    }
  ];

  const handleHotspotClick = (hotspot: Hotspot, e: React.MouseEvent) => {
    e.stopPropagation();
    setActiveHotspot(activeHotspot?.id === hotspot.id ? null : hotspot);
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(price);
  };

  return (
    <>
      <section className="relative isolate min-h-screen overflow-hidden" aria-label="Hero">
        <div className="absolute inset-0 -z-20">
          {(!videoEnabled || videoFailed) && (
            <img 
              src="/download.jpg" 
              alt="Black Wolf Campaign" 
              fetchPriority="high" 
              className="absolute inset-0 h-full w-full object-cover object-center" 
            />
          )}
          {videoEnabled && !videoFailed && (
            <video 
              ref={heroVideoRef}
              className="absolute inset-0 h-full w-full object-cover object-center" 
              autoPlay 
              muted 
              loop 
              playsInline 
              preload="metadata" 
              poster="/download.jpg" 
              aria-hidden="true" 
              tabIndex={-1} 
              onError={() => setVideoFailed(true)}
            >
              <source src="/Landing%20Page.mp4" type="video/mp4" />
            </video>
          )}
        </div>
        
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-transparent via-black/10 to-black/40" />
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_70%_45%,rgb(225_6_0/0.12),transparent_60%)]" />

        {hotspots.map((hotspot) => (
          <button
            key={hotspot.id}
            data-hotspot-trigger
            onClick={(e) => handleHotspotClick(hotspot, e)}
            className="absolute z-20 transition-all duration-300"
            style={{ top: hotspot.top, left: hotspot.left, transform: "translate(-50%, -50%)" }}
            aria-label={`View ${hotspot.productName}`}
          >
            <div className="relative">
              <div className="w-10 h-10 rounded-full border-2 border-white/80 bg-white/10 backdrop-blur-sm flex items-center justify-center animate-pulse">
                <div className="w-3 h-3 rounded-full bg-white/80" />
              </div>
              <div className="absolute inset-0 w-10 h-10 rounded-full border-2 border-white/40 animate-[ping_2s_ease-out_infinite]" />
            </div>
          </button>
        ))}

        {activeHotspot && (
          <div 
            data-hotspot-popup
            className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
            onClick={() => setActiveHotspot(null)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="hotspot-title"
          >
            <div className="relative w-full max-w-md bg-white rounded-xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
              <button
                onClick={(e) => { e.stopPropagation(); setActiveHotspot(null); }}
                className="absolute right-4 top-4 z-10 w-8 h-8 rounded-full bg-white/10 backdrop-blur-sm flex items-center justify-center text-black/60 hover:text-black hover:bg-white/20 transition-colors"
                aria-label="Close product popup"
              >
                <X className="h-5 w-5" />
              </button>
              <div className="aspect-[3/4] relative overflow-hidden">
                <img 
                  src={activeHotspot.image} 
                  alt={activeHotspot.productName} 
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
              </div>
              <div className="p-6">
                <h3 id="hotspot-title" className="font-display text-2xl font-normal tracking-tight">{activeHotspot.productName}</h3>
                <p className="mt-2 text-xl font-medium text-black">{formatPrice(activeHotspot.price)}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {activeHotspot.sizes.map((size) => (
                    <button
                      key={size}
                      className="min-w-[40px] h-10 border border-black/20 text-sm font-medium text-black/80 hover:border-black hover:bg-black/5 transition-colors"
                    >
                      {size}
                    </button>
                  ))}
                </div>
                <Button 
                  className="mt-6 w-full" 
                  size="lg" 
                  onClick={(e) => { e.stopPropagation(); setActiveHotspot(null); }}
                  asChild
                >
                  <Link to="/shop">View Product <ArrowRight className="h-4 w-4 ml-2" /></Link>
                </Button>
              </div>
            </div>
          </div>
        )}

        <div className="absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-3 z-20">
          <div className="flex items-center gap-2">
            <Button 
              variant="outline" 
              className="min-w-[140px] h-10 text-xs uppercase tracking-[0.15em] border-white/30 text-white hover:bg-white/10 hover:border-white/50 backdrop-blur-sm"
              asChild
            >
              <Link to="/shop?category=winter">SHOP WINTER</Link>
            </Button>
            <Button 
              variant="outline" 
              className="min-w-[140px] h-10 text-xs uppercase tracking-[0.15em] border-white/30 text-white hover:bg-white/10 hover:border-white/50 backdrop-blur-sm"
              asChild
            >
              <Link to="/shop?new=1">NEW IN</Link>
            </Button>
          </div>
          <div className="flex items-center gap-2 text-white/60 text-[11px] uppercase tracking-[0.2em]">
            <span className="w-12 h-px bg-white/20" />
            <span>SCROLL</span>
            <span className="w-12 h-px bg-white/20" />
          </div>
        </div>
      </section>

      <section className="section container" aria-labelledby="categories-heading">
        <div className="mb-12 text-center">
          <h2 id="categories-heading" className="font-display text-5xl md:text-7xl leading-none tracking-tight">Shop by Category</h2>
          <p className="mt-4 text-lg text-muted-foreground max-w-2xl mx-auto">Explore our curated collections of premium streetwear and activewear</p>
        </div>
        
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {categories.data?.map((category) => {
            const categoryImages: Record<string, string> = {
              't-shirts': '/M-Armor%20Drop%20Shoulder%20T-Shirts_Sizes_%20S,%20M,%20L,%20XL,%20XXL_Buy%20Now_%20+92%20326%200069694.jpg',
              'track-pants': '/download.jpg',
              'hoodies': '/download%20(1).jpg',
              'oversized-t-shirts': '/Jujutsu%20Kaisen%20Manga%20Gojo%20Satoru%20Graphic%20T-shirt%20Vintage%20Washed%20T%20Shirt%20Men%20Women%20Clothing%20Oversized.jpg',
            };
            const imageSrc = categoryImages[category.slug] ?? '/download.jpg';
            return (
              <Link
                key={category.id}
                to={`/shop?category=${encodeURIComponent(category.slug)}`}
                className="group relative aspect-[3/4] overflow-hidden transition-all duration-500 hover:shadow-[0_0_40px_rgba(225,6,0,0.15)]"
              >
                <img
                  src={imageSrc}
                  alt={`${category.name} collection`}
                  loading="lazy"
                  className="absolute inset-0 h-full w-full object-cover transition-all duration-700 group-hover:scale-105 group-hover:brightness-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent z-10 transition-opacity duration-500 group-hover:from-black/90" />
                <div className="relative z-20 p-6 flex flex-col justify-end h-full">
                  <span className="text-xs uppercase tracking-[0.18em] text-primary mb-2">Shop {category.name}</span>
                  <h3 className="font-display text-2xl md:text-3xl leading-none text-white">{category.name}</h3>
                  <p className="mt-2 text-sm text-white/75">Explore collection →</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <Section eyebrow="The edit · 01" title="Selected pieces" to="/shop"><ProductRail query={featured} emptyTitle="No featured products yet" /></Section>
      
      <section className="border-y border-border bg-secondary/75">
        <div className="container grid gap-10 py-16 md:grid-cols-[.75fr_1.25fr] md:items-end md:py-24">
          <div><p className="eyebrow mb-3">A study in form · 02</p><h2 className="max-w-sm text-5xl leading-[.9] md:text-7xl">The everyday, considered.</h2></div>
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <p className="max-w-md text-sm leading-7 text-muted-foreground">Quiet confidence in every detail. Discover new-season essentials, designed to move with you and made to hold their place in your wardrobe.</p>
            <Link to="/shop?category=track-pants" className="inline-flex shrink-0 items-center gap-2 border-b border-primary/60 pb-2 text-[10px] uppercase tracking-[0.18em] transition-colors hover:text-primary">Discover track pants <ArrowRight className="h-3.5 w-3.5" /></Link>
          </div>
        </div>
      </section>
      
      <Section eyebrow="Just arrived · 03" title="New season" to="/shop"><ProductRail query={fresh} emptyTitle="No new arrivals yet" /></Section>
      <Section eyebrow="The signature edit" title="Best sellers" to="/shop"><ProductRail query={best} emptyTitle="No best sellers yet" /></Section>

      <section className="border-y border-border bg-[#151515]">
        <div className="container section grid items-center gap-12 md:grid-cols-2">
          <div>
            <Crown className="mb-5 h-6 w-6 text-primary" strokeWidth={1.2} />
            <p className="eyebrow mb-3">The inner circle</p>
            <h2 className="max-w-xl text-5xl leading-[.92] md:text-7xl">A closer view of Black Wolf.</h2>
            <p className="mt-5 max-w-md text-sm leading-7 text-muted-foreground">Member pricing across the collection, first access to new releases and a digital membership card.</p>
            <Button className="mt-8" size="lg" asChild><Link to="/membership">Discover membership <ArrowRight className="h-4 w-4" /></Link></Button>
          </div>
          <ul className="divide-y divide-border border-y border-border text-sm text-muted-foreground">
            {["Member pricing across the collection", "Early access to limited releases", "A digital card with QR verification", "One-time membership, renewed on your terms"].map((t, i) => (
              <li key={t} className="flex items-center gap-5 py-5"><span className="font-display text-2xl text-primary/70">0{i + 1}</span><span>{t}</span></li>))}
          </ul>
        </div>
      </section>

      <div id="collections"><Section eyebrow="Members only" title="Exclusive collection" to="/shop?category=exclusive-collections"><ProductRail query={exclusive} emptyTitle="Exclusive collection coming soon" /></Section></div>

      <section className="border-y border-border bg-bone text-background">
        <div className="container section flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
          <div><Palette className="mb-5 h-7 w-7 text-primary" strokeWidth={1.2} /><p className="mb-3 text-sm font-medium uppercase tracking-[0.22em] text-primary">Made personal</p><h2 className="text-5xl leading-[.9] md:text-7xl">Your idea.<br/>Our craft.</h2>
            <p className="mt-4 max-w-lg text-base leading-7 text-background/75">Bring your artwork to life on premium tees and track pants, made with care and attention to detail.</p></div>
          <Button size="lg" asChild><Link to="/custom">Start a custom order <ArrowRight className="h-4 w-4" /></Link></Button>
        </div>
      </section>

      <Section eyebrow="Pack talk" title="What customers say">
        <QueryBoundary query={testimonials} empty={{ title: "No reviews yet", hint: "Be the first to wear it." }}>
          {(d) => (<div className="grid gap-4 md:grid-cols-3">{d.map((t) => (
            <blockquote key={t.id} className="border-t border-primary/40 bg-card/40 p-6 md:p-8"><p className="font-display text-2xl leading-snug md:text-3xl">“{t.quote}”</p><footer className="mt-6 text-[9px] uppercase tracking-[0.2em] text-primary">{t.author}</footer></blockquote>))}</div>)}
        </QueryBoundary>
      </Section>

      <section className="border-t border-border">
        <div className="container section text-center">
          <p className="eyebrow mb-3">Letters from the house</p><h2 className="text-5xl md:text-7xl">Stay in the know.</h2>
          <p className="mt-3 text-sm text-muted-foreground">A considered note on new releases and private offers.</p>
          <form onSubmit={subscribe} className="mx-auto mt-8 flex max-w-lg gap-2">
            <Input type="email" required placeholder="you@email.com" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Email" />
            <Button loading={busy}>Subscribe</Button>
          </form>
        </div>
      </section>
    </>
  );
}