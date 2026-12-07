import { useEffect, useState, useCallback } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { ChevronDown, Heart, LockKeyhole, Menu, Search, ShoppingBag, User, X } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Logo } from "@/components/common/Logo";
import { MembershipPopup } from "@/components/common/MembershipPopup";
import { useAuth } from "@/hooks/useAuth";
import { useCart, useWishlistIds } from "@/hooks/useShop";
import { fetchCategories, fetchProducts, fetchPlans, hasProductsOnOffer } from "@/services/catalog";
import { cn, formatINR } from "@/lib/utils";
import { productImage, displayPrice } from "@/lib/pricing";
import { publicImageUrl } from "@/lib/supabase";
import { MiniCart } from "@/components/layout/MiniCart";

const categoriesKey = ["categories"];

export function PublicLayout() {
  const [open, setOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem("blackwolf.recent-searches") ?? "[]").slice(0, 5); }
    catch { return []; }
  });
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [membershipPopupOpen, setMembershipPopupOpen] = useState(false);
  const { user, isStaff } = useAuth();
  const cart = useCart();
  const wishlist = useWishlistIds();
  const categories = useQuery({ queryKey: categoriesKey, queryFn: fetchCategories });
  const offers = useQuery({ queryKey: ["offer-availability"], queryFn: hasProductsOnOffer });
  const searchResults = useQuery({ queryKey: ["search-suggestions", searchText.trim()], queryFn: () => fetchProducts({ search: searchText.trim(), limit: 6 }), enabled: searchOpen && searchText.trim().length >= 2 });
  const plans = useQuery({ queryKey: ["plans"], queryFn: fetchPlans });
  const count = cart.data?.reduce((n, i) => n + i.quantity, 0) ?? 0;
  const wishlistCount = wishlist.data?.length ?? 0;
  const loc = useLocation();
  const navigate = useNavigate();
  const checkoutMode = loc.pathname === "/checkout";
  const matchingSearchCategories = (categories.data ?? []).filter((category) => searchText.trim().length > 1 && category.name.toLowerCase().includes(searchText.trim().toLowerCase())).slice(0, 4);

  // Show membership popup on first visit to home page for non-members
  useEffect(() => {
    const hasSeenPopup = sessionStorage.getItem("membershipPopupShown");
    const isHomePage = loc.pathname === "/";
    
    if (!hasSeenPopup && isHomePage && !user && !checkoutMode) {
      const timer = setTimeout(() => {
        setMembershipPopupOpen(true);
        sessionStorage.setItem("membershipPopupShown", "true");
      }, 8000);
      return () => clearTimeout(timer);
    }
  }, [loc.pathname, user, checkoutMode]);
  const rememberSearch = (value: string) => {
    const term = value.trim();
    if (!term) return;
    const next = [term, ...recentSearches.filter((item) => item.toLowerCase() !== term.toLowerCase())].slice(0, 5);
    setRecentSearches(next);
    localStorage.setItem("blackwolf.recent-searches", JSON.stringify(next));
  };
  const submitSearch = (value = searchText) => {
    const term = value.trim();
    rememberSearch(term);
    setSearchOpen(false);
    navigate(term ? `/shop?q=${encodeURIComponent(term)}` : "/shop");
  };
  useEffect(() => { setOpen(false); setCartOpen(false); window.scrollTo(0, 0); }, [loc.pathname]);
  useEffect(() => {
    let previous = window.scrollY;
    const onScroll = () => {
      const current = window.scrollY;
      setScrolled(current > 24);
      setHidden(current > 180 && current > previous + 4);
      if (current < previous - 4 || current < 80) setHidden(false);
      previous = current;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    document.body.style.overflow = (open || drawerOpen) ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open, drawerOpen]);

  // Handle Escape key for drawer
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (drawerOpen) setDrawerOpen(false);
        if (searchOpen) setSearchOpen(false);
        if (open) setOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [drawerOpen, searchOpen, open]);

  const categoryLinks = categories.data?.map((category) => <Link key={category.id} to={`/shop?category=${encodeURIComponent(category.slug)}`} className="block px-4 py-3 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground">{category.name}</Link>);

  const isHomePage = loc.pathname === "/";

  const navItems = [
    { href: "/", label: "HOME" },
    { href: "/shop", label: "SHOP" },
    { href: "/shop", label: "CATEGORIES", isCategories: true },
    { href: "/shop?new=1", label: "NEW ARRIVALS" },
    { href: "/shop?collection=exclusive", label: "COLLECTIONS" },
    { href: "/shop?sale=1", label: "SALE", conditional: offers.data },
    { href: "/membership", label: "MEMBERSHIP", onClick: (e: React.MouseEvent) => { e.preventDefault(); setMembershipPopupOpen(true); setDrawerOpen(false); } },
    { href: "/custom", label: "CUSTOM" },
  ];

  const closeDrawer = useCallback(() => {
    setDrawerOpen(false);
  }, []);

  const handleNavClick = useCallback((href: string, onClick?: (e: React.MouseEvent) => void) => {
    if (onClick) return;
    navigate(href);
    closeDrawer();
  }, [navigate, closeDrawer]);

  return (
    <div className="flex min-h-screen flex-col">
      {/* Hamburger Menu Button - Top Left */}
      <button
        className="fixed top-4 left-4 z-50 flex h-11 w-11 items-center justify-center text-foreground transition-colors hover:text-primary"
        aria-label={drawerOpen ? "Close menu" : "Open menu"}
        aria-expanded={drawerOpen}
        onClick={() => setDrawerOpen(!drawerOpen)}
      >
        {drawerOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
      </button>

      {/* Slide-out Navigation Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-40 flex"
          onClick={(e) => { if (e.target === e.currentTarget) closeDrawer(); }}
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
          <aside className="relative w-full max-w-[320px] h-full bg-black border-r border-white/10 flex flex-col animate-in slide-in-from-left duration-300">
            {/* Drawer Header */}
            <div className="flex h-16 items-center justify-between px-6 border-b border-white/10">
              <span className="font-display text-xl text-white">MENU</span>
              <button
                onClick={closeDrawer}
                className="flex h-10 w-10 items-center justify-center text-white/70 hover:text-white transition-colors"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Navigation Links */}
            <nav className="flex-1 overflow-y-auto px-6 py-8 space-y-1" aria-label="Main navigation">
              {navItems.map((item) => {
                if (item.conditional === false) return null;
                
                if (item.isCategories) {
                  return (
                    <div key={item.label}>
                      <div className="mb-2">{categoryLinks?.map((cat) => (
                        <Link
                          key={cat.props?.to}
                          to={cat.props?.to}
                          onClick={closeDrawer}
                          className="block py-3 text-lg uppercase tracking-[0.1em] text-white/80 hover:text-white transition-colors border-b border-white/5"
                        >
                          {cat.props?.children}
                        </Link>
                      ))}</div>
                    </div>
                  );
                }
                
                return (
                  <NavLink
                    key={item.label}
                    to={item.href}
                    end={item.label === "HOME"}
                    onClick={(e) => item.onClick ? item.onClick(e) : handleNavClick(item.href, item.onClick)}
                    className={({ isActive }) => cn(
                      "block py-3 text-lg uppercase tracking-[0.1em] transition-colors border-b border-white/5",
                      isActive ? "text-primary" : "text-white/80 hover:text-white"
                    )}
                  >
                    {item.label}
                  </NavLink>
                );
              })}
            </nav>

            {/* Account & Utility Links */}
            <div className="px-6 pb-8 border-t border-white/10 space-y-3">
              <Link
                to={user ? "/account/wishlist" : "/login"}
                state={!user ? { from: `${loc.pathname}${loc.search}` } : undefined}
                onClick={closeDrawer}
                className="flex items-center gap-3 py-3 text-lg uppercase tracking-[0.1em] text-white/80 hover:text-white transition-colors"
              >
                <Heart className="h-6 w-6" />
                <span>Wishlist {wishlistCount > 0 && <span className="ml-2 text-primary">({wishlistCount})</span>}</span>
              </Link>
              <Link
                to="/cart"
                onClick={closeDrawer}
                className="flex items-center gap-3 py-3 text-lg uppercase tracking-[0.1em] text-white/80 hover:text-white transition-colors"
              >
                <ShoppingBag className="h-6 w-6" />
                <span>Bag {count > 0 && <span className="ml-2 text-primary">({count})</span>}</span>
              </Link>
              <Link
                to={user ? (isStaff ? "/admin" : "/account") : "/login"}
                onClick={closeDrawer}
                className="flex items-center gap-3 py-3 text-lg uppercase tracking-[0.1em] text-white/80 hover:text-white transition-colors"
              >
                <User className="h-6 w-6" />
                <span>{user ? (isStaff ? "Admin" : "My Account") : "Sign In"}</span>
              </Link>
              {isStaff && (
                <Link
                  to="/admin"
                  onClick={closeDrawer}
                  className="flex items-center gap-3 py-3 text-lg uppercase tracking-[0.1em] text-primary hover:text-primary/80 transition-colors"
                >
                  <span>Admin Dashboard</span>
                </Link>
              )}
            </div>
          </aside>
        </div>
      )}

      <header className={cn(
        "fixed inset-x-0 top-0 z-30 transition-all duration-500",
        isHomePage 
          ? "bg-transparent" 
          : "bg-background/95 backdrop-blur-xl border-b border-border/50",
        scrolled && !isHomePage ? "bg-background/95 backdrop-blur-xl border-b border-border/50" : "",
        hidden && !open && "-translate-y-full"
      )}>
        <div className="container relative z-10 grid h-[72px] grid-cols-[auto_1fr_auto] items-center gap-4">
          {/* Left spacer for hamburger menu position */}
          <div className="w-11" />
          
          <nav aria-label="Main navigation" className="hidden lg:flex items-center justify-center gap-1 xl:gap-2" style={{ flex: 1 }}>
            {navItems.map((item, index) => {
              if (item.conditional === false) return null;
              
              if (item.isCategories) {
                return (
                  <details key={item.label} className="group relative">
                    <summary className="nav-link flex cursor-pointer list-none items-center gap-1 text-[11px] uppercase tracking-[0.12em]">
                      {item.label} <ChevronDown className="h-3 w-3 transition-transform group-open:rotate-180" />
                    </summary>
                    <div className="absolute left-1/2 -translate-x-1/2 top-full z-50 mt-3 min-w-[200px] border border-border bg-background/95 p-2 shadow-2xl backdrop-blur-xl">
                      {categoryLinks?.length ? categoryLinks : <Link to="/shop" className="block px-4 py-3 text-sm text-muted-foreground">Browse all products</Link>}
                    </div>
                  </details>
                );
              }
              
              return (
                <NavLink
                  key={item.label}
                  to={item.href}
                  end={item.label === "HOME"}
                  onClick={item.onClick}
                  className={({ isActive }) => cn(
                    "nav-link text-[11px] uppercase tracking-[0.12em] transition-colors",
                    isActive && "text-primary"
                  )}
                >
                  {item.label}
                </NavLink>
              );
            })}
          </nav>
          
          <div className="flex items-center justify-self-end gap-1 sm:gap-2">
            {isStaff && <Link to="/admin" className="hidden text-xs uppercase tracking-widest text-primary xl:block">Admin</Link>}
            <button aria-label="Search products" aria-expanded={searchOpen} onClick={() => setSearchOpen(!searchOpen)} className="flex h-11 w-10 items-center justify-center text-foreground/80 transition-colors hover:text-primary"><Search className="h-[18px] w-[18px]" /></button>
            <button aria-label={isStaff ? "Admin dashboard" : "Account"} onClick={() => navigate(user ? (isStaff ? "/admin" : "/account") : "/login")} className="flex h-11 w-10 items-center justify-center text-foreground/80 transition-colors hover:text-primary"><User className="h-[18px] w-[18px]" /></button>
            <Link to={user ? "/account/wishlist" : "/login"} state={!user ? { from: `${loc.pathname}${loc.search}` } : undefined} aria-label={`Wishlist${wishlistCount ? `, ${wishlistCount} items` : ""}`} className="relative flex h-11 w-10 items-center justify-center text-foreground/80 transition-colors hover:text-primary"><Heart className="h-[18px] w-[18px]" />{wishlistCount > 0 && <span className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center bg-primary px-1 text-[10px] font-semibold text-primary-foreground">{wishlistCount}</span>}</Link>
            <button type="button" onClick={() => user ? setCartOpen(true) : navigate("/cart")} aria-label={`Cart${count ? `, ${count} items` : ""}`} aria-expanded={cartOpen} className="relative flex h-11 w-10 items-center justify-center text-foreground/80 transition-colors hover:text-primary"><ShoppingBag className="h-[18px] w-[18px]" />{count > 0 && <span className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center bg-primary px-1 text-[10px] font-semibold text-primary-foreground">{count}</span>}</button>
          </div>
        </div>
        {!checkoutMode && searchOpen && <div className="absolute inset-x-0 top-full z-30 max-h-[75vh] overflow-y-auto border-b border-border bg-background/98 shadow-2xl backdrop-blur-xl">
          <div className="container py-5">
            <form onSubmit={(event) => { event.preventDefault(); submitSearch(); }} className="flex gap-3">
              <input autoFocus value={searchText} onChange={(event) => setSearchText(event.target.value)} onFocus={() => setSearchFocused(true)} onKeyDown={(event) => { if (event.key === "Escape") setSearchOpen(false); }} placeholder="Search pieces, categories, details" aria-label="Search the collection" className="h-12 min-w-0 flex-1 border-b border-border bg-transparent text-lg outline-none placeholder:text-muted-foreground focus:border-primary" />
              <button type="submit" className="min-h-11 px-4 text-sm uppercase tracking-wider text-primary">Search</button>
              <button type="button" onClick={() => setSearchOpen(false)} className="min-h-11 px-3 text-muted-foreground hover:text-foreground" aria-label="Close search"><X className="h-5 w-5" /></button>
            </form>
            {!searchText.trim() && searchFocused && recentSearches.length > 0 && <div className="mt-5"><p className="eyebrow mb-2">Recent searches</p><div className="flex flex-wrap gap-2">{recentSearches.map((term) => <button key={term} onMouseDown={() => { setSearchText(term); submitSearch(term); }} className="min-h-10 border border-border px-3 text-sm text-muted-foreground hover:border-primary hover:text-foreground">{term}</button>)}</div></div>}
            {searchText.trim().length > 1 && <div className="mt-5 grid gap-6 md:grid-cols-[220px_1fr]">
              <div><p className="eyebrow mb-2">Categories</p>{matchingSearchCategories.length ? matchingSearchCategories.map((category) => <Link key={category.id} to={`/shop?category=${encodeURIComponent(category.slug)}`} onClick={() => setSearchOpen(false)} className="block border-b border-border py-3 text-sm hover:text-primary">{category.name}</Link>) : <p className="text-sm text-muted-foreground">No matching categories</p>}</div>
              <div><p className="eyebrow mb-2">Products</p>{searchResults.isLoading ? <p className="py-4 text-sm text-muted-foreground">Searching the collection…</p> : searchResults.data?.length ? <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{searchResults.data.slice(0, 6).map((product) => {
                const image = productImage(product)[0];
                return <Link key={product.id} to={`/product/${product.slug}`} onClick={() => { rememberSearch(searchText); setSearchOpen(false); }} className="flex min-h-20 items-center gap-3 border border-border p-2 transition-colors hover:border-primary/60">
                  <div className="h-16 w-14 shrink-0 bg-secondary">{image && <img src={publicImageUrl(image.storage_path)} alt={image.alt ?? product.name} className="h-full w-full object-cover" />}</div>
                  <span className="min-w-0"><span className="block truncate text-sm">{product.name}</span><span className="text-sm text-muted-foreground">{formatINR(displayPrice(product, undefined, false).price)}</span></span>
                </Link>;
              })}</div> : <div className="py-2"><p className="text-sm text-muted-foreground">No products found. Try a category or a different term.</p><div className="mt-3 flex flex-wrap gap-2">{categories.data?.slice(0, 4).map((category) => <Link key={category.id} onClick={() => setSearchOpen(false)} to={`/shop?category=${encodeURIComponent(category.slug)}`} className="min-h-10 border border-border px-3 py-2 text-sm hover:border-primary">{category.name}</Link>)}</div></div>}</div>
            </div>}
          </div>
        </div>}
        {!checkoutMode && open && <nav aria-label="Mobile navigation" className="fixed inset-0 z-0 flex flex-col justify-center overflow-y-auto bg-background px-8 pb-12 pt-24 lg:hidden">
          <p className="eyebrow mb-5">Enter the night</p>
          <div className="grid grid-cols-2 gap-x-6 gap-y-1">
            <NavLink to="/" end className="mobile-nav-link">Home</NavLink><NavLink to="/shop" className="mobile-nav-link">Shop all</NavLink>
            <NavLink to="/shop?new=1" className="mobile-nav-link">New arrivals</NavLink><NavLink to="/shop?collection=exclusive" className="mobile-nav-link">Collections</NavLink>
            {offers.data && <NavLink to="/shop?sale=1" className="mobile-nav-link text-primary">Sale</NavLink>}
            <details className="col-span-2 border-b border-border"><summary className="mobile-nav-link cursor-pointer list-none">Categories <ChevronDown className="ml-2 inline h-5 w-5" /></summary><div className="grid grid-cols-2 gap-x-5 pb-3">{categories.data?.map((category) => <NavLink key={category.id} to={`/shop?category=${encodeURIComponent(category.slug)}`} className="min-h-11 py-2 text-sm text-muted-foreground hover:text-primary">{category.name}</NavLink>)}</div></details>
            <NavLink to="/membership" className="mobile-nav-link" onClick={() => setMembershipPopupOpen(true)}>Membership</NavLink><NavLink to="/custom" className="mobile-nav-link">Custom clothing</NavLink><NavLink to={user ? "/account" : "/login"} className="mobile-nav-link">{user ? "My account" : "Sign in"}</NavLink>
            {isStaff && <Link to="/admin" className="mobile-nav-link text-primary">Admin</Link>}
          </div>
          <div className="mt-7 flex flex-wrap gap-4 text-sm text-muted-foreground"><Link to="/account/wishlist">Wishlist ({wishlistCount})</Link><Link to="/cart">Bag ({count})</Link><Link to="/about">About</Link><Link to="/contact">Contact</Link></div>
        </nav>}
      </header>
      {!checkoutMode && <MiniCart open={cartOpen} onClose={() => setCartOpen(false)} />}
      <MembershipPopup isOpen={membershipPopupOpen} onClose={() => setMembershipPopupOpen(false)} />
      <main className="flex-1"><Outlet /></main>
      {!checkoutMode && <Footer />}
    </div>
  );
}

function Footer() {
  const col = "space-y-2 text-sm text-muted-foreground [&_a]:transition-colors [&_a:hover]:text-primary";
  const categories = useQuery({ queryKey: categoriesKey, queryFn: fetchCategories });
  return (
    <footer className="relative overflow-hidden border-t border-border bg-secondary">
      <div className="container grid gap-10 py-16 md:grid-cols-4">
        <div className="space-y-4"><Logo size="footer" /><p className="max-w-xs text-sm leading-7 text-muted-foreground">Considered streetwear. Crafted for the ones who move differently.</p></div>
        <div><h4 className="mb-4 font-display text-2xl">Shop</h4><ul className={col}><li><Link to="/shop">All products</Link></li>{categories.data?.slice(0, 3).map((category) => <li key={category.id}><Link to={`/shop?category=${encodeURIComponent(category.slug)}`}>{category.name}</Link></li>)}<li><Link to="/custom">Custom clothing</Link></li></ul></div>
        <div><h4 className="mb-4 font-display text-2xl">The house</h4><ul className={col}><li><Link to="/membership">Membership</Link></li><li><Link to="/about">About us</Link></li><li><Link to="/contact">Contact</Link></li><li><Link to="/account">My account</Link></li></ul></div>
        <div><h4 className="mb-4 font-display text-2xl">Information</h4><ul className={col}><li><Link to="/privacy-policy">Privacy</Link></li><li><Link to="/terms">Terms & conditions</Link></li><li><Link to="/refund-policy">Refunds</Link></li><li><Link to="/shipping-policy">Shipping</Link></li></ul></div>
      </div>
      <div aria-hidden="true" className="pointer-events-none select-none overflow-hidden px-2 font-display text-[27vw] leading-[.72] tracking-[-.04em] text-foreground/[.035]">BLACK WOLF</div>
      <div className="border-t border-border py-5 text-center text-sm text-muted-foreground">© {new Date().getFullYear()} BLACK WOLF. All rights reserved.</div>
    </footer>
  );
}
