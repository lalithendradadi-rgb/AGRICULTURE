import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { ClerkProvider, SignIn, SignUp, useAuth } from '@clerk/react';
import { shadcn } from '@clerk/themes';
import { publishableKeyFromHost } from '@clerk/react/internal';
import {
  getGetDashboardQueryKey,
  getListAdvisoriesQueryKey,
  getListFarmsQueryKey,
  useCreateFarm,
  useDeleteFarm,
  useDiagnoseCrop,
  useGenerateAdvisory,
  useGetDashboard,
  useListAdvisories,
  useListFarms,
  useSendAssistantMessage,
} from '@workspace/api-client-react';
import type { Advisory } from '@workspace/api-client-react';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  Check,
  ChevronRight,
  CircleAlert,
  CircleHelp,
  Droplets,
  FileImage,
  FlaskConical,
  Home,
  Leaf,
  Loader2,
  MapPin,
  Menu,
  MessageCircle,
  Minus,
  Paperclip,
  Plus,
  RefreshCw,
  ScanLine,
  Send,
  ShieldCheck,
  Sprout,
  Trash2,
  Upload,
  X,
  Zap,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { Link, Redirect, Route, Switch, Router as WouterRouter, useLocation } from 'wouter';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';

const queryClient = new QueryClient();

const navItems = [
  { href: '/dashboard', label: 'Overview', icon: Home },
  { href: '/farms', label: 'My farms', icon: MapPin },
  { href: '/advisory/new', label: 'Crop advisory', icon: Leaf },
  { href: '/diagnose', label: 'Diagnose a crop', icon: ScanLine },
  { href: '/assistant', label: 'Ask agronomy', icon: MessageCircle },
];

function cn(...classes: Array<string | false | undefined>) {
  return classes.filter(Boolean).join(' ');
}

function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5 focus-ring" data-testid="link-brand">
      <span className={cn('flex h-9 w-9 items-center justify-center rounded-xl', light ? 'bg-[#d7a557] text-[#1d372d]' : 'bg-primary text-primary-foreground')}>
        <Sprout size={20} strokeWidth={2.4} />
      </span>
      <span className={cn('font-display text-[22px] font-semibold tracking-[-.03em]', light ? 'text-[#f4ecd7]' : 'text-foreground')}>
        AgriWise
      </span>
    </Link>
  );
}

function Button({
  children,
  variant = 'primary',
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger' }) {
  return (
    <button
      className={cn(
        'focus-ring inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-55',
        variant === 'primary' && 'bg-primary text-primary-foreground shadow-[0_5px_14px_hsl(155_42%_29%/.14)] hover:-translate-y-0.5 hover:shadow-[0_8px_18px_hsl(155_42%_29%/.18)] active:translate-y-0',
        variant === 'secondary' && 'border border-border bg-card text-foreground hover:-translate-y-0.5 hover:border-primary/40 hover:bg-secondary',
        variant === 'ghost' && 'text-muted-foreground hover:bg-secondary hover:text-foreground',
        variant === 'danger' && 'border border-destructive/25 bg-destructive/5 text-destructive hover:bg-destructive/10',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

function Field({
  label,
  hint,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  return (
    <label className="block space-y-1.5">
      <span className="flex items-center justify-between text-xs font-semibold uppercase tracking-[.1em] text-muted-foreground">
        {label}
        {hint && <span className="font-normal normal-case tracking-normal text-muted-foreground/75">{hint}</span>}
      </span>
      <input
        className="focus-ring h-11 w-full rounded-lg border border-input bg-background/80 px-3.5 text-sm text-foreground shadow-sm outline-none transition-colors placeholder:text-muted-foreground/55 focus:border-primary"
        {...props}
      />
    </label>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<string | { value: string; label: string }>;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-semibold uppercase tracking-[.1em] text-muted-foreground">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="focus-ring h-11 w-full rounded-lg border border-input bg-background/80 px-3.5 text-sm text-foreground outline-none transition-colors focus:border-primary"
        data-testid={`select-${label.toLowerCase().replaceAll(' ', '-')}`}
      >
        <option value="">Choose one</option>
        {options.map((option) => {
          const item = typeof option === 'string' ? { value: option, label: option } : option;
          return <option value={item.value} key={item.value}>{item.label}</option>;
        })}
      </select>
    </label>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const isHome = location === '/';
  const isAuth = location.startsWith('/sign-in') || location.startsWith('/sign-up') || location === '/auth';
  const { isLoaded, isSignedIn } = useAuth();
  if (isHome || isAuth) return <>{children}</>;
  if (!isLoaded) return <div className="flex min-h-[100dvh] items-center justify-center bg-background"><Loader2 className="animate-spin text-primary" size={24} /></div>;
  if (!isSignedIn) return <Redirect to="/sign-in" />;
  return (
    <div className="grain min-h-[100dvh] bg-background">
      <aside className={cn(
        'fixed inset-y-0 left-0 z-40 flex w-[264px] flex-col bg-sidebar px-5 py-6 text-sidebar-foreground transition-transform duration-300 lg:translate-x-0',
        mobileOpen ? 'translate-x-0' : '-translate-x-full',
      )}>
        <div className="flex items-center justify-between">
          <Logo light />
          <button className="focus-ring rounded-md p-1 text-sidebar-foreground/70 lg:hidden" onClick={() => setMobileOpen(false)} data-testid="button-close-navigation" aria-label="Close navigation"><X size={18} /></button>
        </div>
        <div className="mt-10 px-2 text-[10px] font-bold uppercase tracking-[.16em] text-sidebar-foreground/45">Field desk</div>
        <nav className="mt-3 space-y-1" aria-label="Primary navigation">
          {navItems.map((item) => {
            const active = location === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn('focus-ring flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors', active ? 'bg-sidebar-accent text-sidebar-accent-foreground' : 'text-sidebar-foreground/68 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground')}
                data-testid={`link-nav-${item.label.toLowerCase().replaceAll(' ', '-')}`}
              >
                <Icon size={17} strokeWidth={active ? 2.2 : 1.8} /><span>{item.label}</span>
                {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-sidebar-primary" />}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto rounded-xl border border-sidebar-border bg-sidebar-accent/40 p-4">
          <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-lg bg-sidebar-primary/15 text-sidebar-primary"><CircleHelp size={17} /></div>
          <p className="text-sm font-semibold">Need a second set of eyes?</p>
          <p className="mt-1.5 text-xs leading-5 text-sidebar-foreground/55">Ask the agronomy assistant about a field decision.</p>
          <Link href="/assistant" className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-sidebar-primary hover:underline" data-testid="link-sidebar-assistant">Open assistant <ArrowRight size={13} /></Link>
        </div>
        <div className="mt-4 flex items-center gap-3 border-t border-sidebar-border pt-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#d7a557] text-xs font-bold text-[#1d372d]">GF</div>
          <div><p className="text-xs font-semibold">Greenfield grower</p><p className="mt-0.5 text-[11px] text-sidebar-foreground/45">Field account</p></div>
        </div>
      </aside>
      {mobileOpen && <button className="fixed inset-0 z-30 bg-[#15271e]/45 lg:hidden" onClick={() => setMobileOpen(false)} aria-label="Close navigation overlay" data-testid="button-navigation-overlay" />}
      <main className="min-h-[100dvh] lg:pl-[264px]">
        <header className="sticky top-0 z-20 flex h-[70px] items-center justify-between border-b border-border/70 bg-background/90 px-5 backdrop-blur-md sm:px-8">
          <button className="focus-ring rounded-lg p-2 text-muted-foreground hover:bg-secondary lg:hidden" onClick={() => setMobileOpen(true)} data-testid="button-open-navigation" aria-label="Open navigation"><Menu size={20} /></button>
          <div className="hidden text-xs font-medium text-muted-foreground sm:block"><span className="text-primary">Field desk</span><span className="mx-2 text-border">/</span>{navItems.find((item) => item.href === location)?.label ?? 'Account'}</div>
          <div className="ml-auto flex items-center gap-3">
            <button className="focus-ring relative rounded-lg p-2 text-muted-foreground hover:bg-secondary hover:text-foreground" aria-label="View alerts" data-testid="button-view-alerts"><Bell size={18} /><span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-accent" /></button>
            <Link href="/auth" className="focus-ring flex items-center gap-2 rounded-lg p-1.5 pr-2 hover:bg-secondary" data-testid="link-account">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">GF</span><span className="hidden text-xs font-semibold sm:block">My account</span>
            </Link>
          </div>
        </header>
        <div className="mx-auto max-w-[1380px] px-5 py-7 sm:px-8 lg:px-10">{children}</div>
      </main>
    </div>
  );
}

function LoadingCard({ lines = 3 }: { lines?: number }) {
  return <div className="animate-pulse rounded-xl border border-border bg-card p-5"><div className="h-3 w-24 rounded bg-secondary" />{Array.from({ length: lines }).map((_, i) => <div className={cn('mt-4 h-7 rounded bg-secondary/80', i === lines - 1 && 'w-2/3')} key={i} />)}</div>;
}

function ErrorState({ onRetry, message = 'We could not reach the field desk.' }: { onRetry: () => void; message?: string }) {
  return <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-8 text-center"><CircleAlert className="mx-auto text-destructive" size={25} /><p className="mt-3 text-sm font-semibold">{message}</p><p className="mt-1 text-xs text-muted-foreground">Check your connection and try again.</p><Button variant="secondary" className="mt-4" onClick={onRetry} data-testid="button-retry"><RefreshCw size={14} /> Try again</Button></div>;
}

function Landing() {
  return (
    <div className="grain min-h-[100dvh] overflow-hidden bg-[#f2efdf]">
      <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-5 py-6 sm:px-8 lg:px-12">
        <Logo />
        <div className="flex items-center gap-3"><Link href="/sign-in" className="focus-ring hidden px-3 py-2 text-sm font-semibold text-muted-foreground hover:text-foreground sm:block" data-testid="link-landing-signin">Sign in</Link><Link href="/dashboard" className="focus-ring inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition-transform hover:-translate-y-0.5" data-testid="link-enter-field-desk">Enter field desk <ArrowRight size={15} /></Link></div>
      </header>
      <section className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 pb-20 pt-16 sm:px-8 lg:grid-cols-[1.04fr_.96fr] lg:px-12 lg:pb-32 lg:pt-24">
        <div className="relative z-10 max-w-2xl page-enter">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/15 bg-primary/5 px-3 py-1.5 text-xs font-bold uppercase tracking-[.14em] text-primary"><span className="h-1.5 w-1.5 rounded-full bg-accent" /> Agronomy, made practical</div>
          <h1 className="font-display text-[clamp(3.5rem,8vw,7.6rem)] font-semibold leading-[.9] tracking-[-.065em] text-primary">Better calls<br /><span className="text-[#d19a4f]">start in the soil.</span></h1>
          <p className="mt-8 max-w-lg text-lg leading-8 text-foreground/70">AgriWise turns the signals from your farm into calm, useful next steps. Less dashboard noise. More confidence in what to do next.</p>
          <div className="mt-9 flex flex-wrap gap-3"><Link href="/dashboard" className="focus-ring inline-flex h-12 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-bold text-primary-foreground shadow-[0_8px_20px_hsl(155_42%_29%/.18)] transition-transform hover:-translate-y-0.5" data-testid="link-landing-start">Open your field desk <ArrowRight size={16} /></Link><Link href="/advisory/new" className="focus-ring inline-flex h-12 items-center gap-2 rounded-lg border border-primary/20 bg-card/60 px-5 text-sm font-bold text-primary hover:bg-card" data-testid="link-landing-advisory">Generate an advisory</Link></div>
          <div className="mt-12 flex items-center gap-8 border-t border-primary/10 pt-5 text-xs text-muted-foreground"><span className="flex items-center gap-2"><ShieldCheck size={15} className="text-primary" /> Decisions grounded in your fields</span><span className="hidden items-center gap-2 sm:flex"><Zap size={14} className="text-[#c68d3c]" /> Built for the growing season</span></div>
        </div>
        <div className="relative min-h-[440px] page-enter stagger-2 lg:min-h-[580px]">
          <div className="absolute right-[-13%] top-[-8%] h-[95%] w-[95%] rounded-[48%_52%_45%_55%/48%_42%_58%_52%] bg-[#dbe4c8]" />
          <div className="field-lines absolute right-[-4%] top-[7%] h-[78%] w-[92%] rotate-[-12deg] rounded-[48%_52%_45%_55%/48%_42%_58%_52%] opacity-80" />
          <div className="absolute bottom-[5%] left-[8%] w-[255px] rotate-[-5deg] rounded-2xl border border-[#f6f0db] bg-[#1d3a2e] p-5 text-[#f3eedc] shadow-[0_24px_40px_hsl(150_23%_18%/.2)] sm:w-[290px]">
            <div className="flex items-center justify-between"><span className="text-[10px] font-bold uppercase tracking-[.16em] text-[#a9c08d]">Field pulse</span><span className="font-mono text-[10px] text-[#d7a557]">07:42</span></div><p className="mt-6 font-display text-[25px] leading-tight">North 40 is ready for a lighter touch.</p><div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4 text-xs"><span className="text-[#c0cdb6]">Soil moisture</span><span className="font-mono text-[#d7a557]">42.8%</span></div>
          </div>
          <div className="absolute right-[1%] top-[16%] rounded-xl border border-[#e5d6b5] bg-[#f9f4e5] px-4 py-3 shadow-[0_12px_24px_hsl(150_23%_18%/.1)]"><div className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-[#6f9e63]" /><span className="text-xs font-bold text-primary">Health score</span></div><p className="mt-1 font-mono text-xl font-bold text-primary">84<span className="text-xs font-normal text-muted-foreground"> / 100</span></p></div>
          <div className="absolute bottom-[18%] right-[3%] h-20 w-20 rounded-full border border-[#bbce9d] bg-[#dbe4c8]/70" /><div className="absolute left-[19%] top-[10%] h-3 w-3 rounded-full bg-[#d7a557]" />
        </div>
      </section>
      <section className="border-t border-primary/10 bg-[#e8ead4] px-5 py-16 sm:px-8 lg:px-12 lg:py-20">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[.7fr_1.3fr]"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-primary">One clear read</p><h2 className="mt-4 max-w-sm font-display text-4xl leading-[.98] tracking-[-.04em] text-primary sm:text-5xl">The right signal, when it matters.</h2></div><div className="grid gap-4 sm:grid-cols-3"><Feature icon={BarChart3} index="01" title="See the season" body="A grounded overview of farm health, alerts, and what deserves attention next." /><Feature icon={FlaskConical} index="02" title="Read the crop" body="Turn soil data and crop symptoms into an actionable advisory in minutes." /><Feature icon={Bot} index="03" title="Ask plainly" body="Get useful agronomy guidance without needing to speak in technical shorthand." /></div></div>
      </section>
    </div>
  );
}

function Feature({ icon: Icon, index, title, body }: { icon: typeof BarChart3; index: string; title: string; body: string }) {
  return <div className="rounded-xl border border-primary/10 bg-[#f2efdf]/65 p-5 transition-transform hover:-translate-y-1"><div className="flex items-center justify-between text-primary/50"><Icon size={22} strokeWidth={1.6} /><span className="font-mono text-[10px]">{index}</span></div><h3 className="mt-8 font-display text-2xl text-primary">{title}</h3><p className="mt-2 text-sm leading-6 text-foreground/65">{body}</p></div>;
}

function PageHeading({ eyebrow, title, detail, action }: { eyebrow: string; title: string; detail?: string; action?: React.ReactNode }) {
  return <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><p className="text-[11px] font-bold uppercase tracking-[.17em] text-primary">{eyebrow}</p><h1 className="mt-2 font-display text-4xl font-semibold leading-none tracking-[-.04em] text-foreground sm:text-5xl">{title}</h1>{detail && <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground">{detail}</p>}</div>{action}</div>;
}

function StatCard({ label, value, suffix, icon: Icon, tone = 'green' }: { label: string; value: string | number; suffix?: string; icon: typeof Leaf; tone?: 'green' | 'gold' | 'clay' }) {
  return <div className="rounded-xl border border-card-border bg-card p-5 shadow-[var(--shadow-sm)]"><div className="flex items-start justify-between"><span className="text-xs font-semibold uppercase tracking-[.12em] text-muted-foreground">{label}</span><span className={cn('rounded-lg p-2', tone === 'green' ? 'bg-primary/8 text-primary' : tone === 'gold' ? 'bg-accent/15 text-[#a56d24]' : 'bg-destructive/8 text-destructive')}><Icon size={17} /></span></div><div className="mt-6 flex items-baseline gap-1"><span className="font-display text-4xl font-semibold tracking-[-.04em]">{value}</span>{suffix && <span className="font-mono text-xs text-muted-foreground">{suffix}</span>}</div></div>;
}

function TrendChart({ points }: { points: Array<{ label: string; score: number }> }) {
  const max = Math.max(...points.map((point) => point.score), 100);
  const min = Math.min(...points.map((point) => point.score), 60);
  const coords = points.map((point, index) => `${(index / Math.max(points.length - 1, 1)) * 100},${100 - ((point.score - min) / Math.max(max - min, 1)) * 76 - 10}`).join(' ');
  return <div className="relative mt-7 h-[180px]"><div className="absolute inset-0 flex flex-col justify-between text-[10px] text-muted-foreground/60"><span>100</span><span>80</span><span>60</span></div><svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-x-7 top-2 h-[140px] w-[calc(100%-2rem)] overflow-visible"><defs><linearGradient id="trend-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="hsl(155 42% 29%)" stopOpacity=".2" /><stop offset="1" stopColor="hsl(155 42% 29%)" stopOpacity="0" /></linearGradient></defs><polygon points={`0,100 ${coords} 100,100`} fill="url(#trend-fill)" /><polyline points={coords} fill="none" stroke="hsl(155 42% 29%)" strokeWidth=".9" vectorEffect="non-scaling-stroke" /></svg><div className="absolute bottom-0 left-7 right-0 flex justify-between text-[10px] text-muted-foreground">{points.map((point) => <span key={point.label}>{point.label}</span>)}</div></div>;
}

function DashboardPage() {
  const dashboardQuery = useGetDashboard({ query: { queryKey: getGetDashboardQueryKey() } });
  const farmsQuery = useListFarms({ query: { queryKey: getListFarmsQueryKey() } });
  const advisoriesQuery = useListAdvisories({ query: { queryKey: getListAdvisoriesQueryKey() } });
  const dashboard = dashboardQuery.data;
  return <div className="page-enter"><PageHeading eyebrow="Tuesday, 18 June" title="Good morning, grower." detail="Here is the short version of what your farms are telling you today." action={<Link href="/advisory/new" className="focus-ring inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground shadow-sm transition-transform hover:-translate-y-0.5" data-testid="link-dashboard-new-advisory"><Plus size={16} /> New advisory</Link>} />
    {dashboardQuery.isLoading ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><LoadingCard /> <LoadingCard /> <LoadingCard /> <LoadingCard /></div> : dashboardQuery.isError ? <ErrorState onRetry={() => dashboardQuery.refetch()} /> : dashboard ? <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><StatCard label="Managed farms" value={dashboard.farmsCount} icon={MapPin} /><StatCard label="Total acreage" value={dashboard.totalAcres} suffix="acres" icon={BarChart3} tone="gold" /><StatCard label="Average crop health" value={dashboard.averageHealth} suffix="/ 100" icon={Leaf} /><StatCard label="Active alerts" value={dashboard.activeAlerts} icon={Bell} tone={dashboard.activeAlerts > 0 ? 'clay' : 'green'} /></div>
      <div className="mt-5 grid gap-5 xl:grid-cols-[1.4fr_.8fr]">
        <section className="rounded-xl border border-card-border bg-card p-5 shadow-[var(--shadow-sm)] sm:p-6"><div className="flex items-start justify-between"><div><p className="text-xs font-bold uppercase tracking-[.12em] text-muted-foreground">Crop health trend</p><h2 className="mt-2 font-display text-2xl text-foreground">Holding steady, with room to grow.</h2></div><div className="flex items-center gap-1.5 rounded-full bg-primary/8 px-2.5 py-1 text-xs font-semibold text-primary"><span className="h-1.5 w-1.5 rounded-full bg-primary" /> Last 6 weeks</div></div>{dashboard.healthTrend?.length ? <TrendChart points={dashboard.healthTrend} /> : <EmptyState icon={BarChart3} title="No trend yet" detail="Health scores will appear as your field data builds." compact />}</section>
        <section className="rounded-xl border border-primary/15 bg-primary p-5 text-primary-foreground shadow-[var(--shadow-md)] sm:p-6"><div className="flex items-center justify-between"><p className="text-xs font-bold uppercase tracking-[.13em] text-primary-foreground/60">Next best action</p><span className="rounded-lg bg-primary-foreground/10 p-2"><Zap size={17} className="text-[#e6b763]" /></span></div><h2 className="mt-12 max-w-xs font-display text-3xl leading-[1.05]">{dashboard.nextAction.title}</h2><p className="mt-3 text-sm leading-6 text-primary-foreground/68">{dashboard.nextAction.detail}</p><div className="mt-7 flex items-center justify-between border-t border-primary-foreground/15 pt-4"><span className="font-mono text-[11px] text-[#e6b763]">{dashboard.nextAction.dueInDays === 0 ? 'DUE TODAY' : `DUE IN ${dashboard.nextAction.dueInDays} DAYS`}</span><Link href="/assistant" className="focus-ring inline-flex items-center gap-1 text-xs font-bold hover:text-[#e6b763]" data-testid="link-next-action-help">Talk it through <ArrowRight size={13} /></Link></div></section>
      </div>
      <div className="mt-5 grid gap-5 xl:grid-cols-[.95fr_1.05fr]">
        <section className="rounded-xl border border-card-border bg-card p-5 shadow-[var(--shadow-sm)] sm:p-6"><div className="flex items-center justify-between"><div><p className="text-xs font-bold uppercase tracking-[.12em] text-muted-foreground">Your farms</p><h2 className="mt-2 font-display text-2xl">Field snapshot</h2></div><Link href="/farms" className="focus-ring text-xs font-bold text-primary hover:underline" data-testid="link-dashboard-farms">View all</Link></div>{farmsQuery.isLoading ? <div className="mt-5 space-y-3"><LoadingCard lines={1} /><LoadingCard lines={1} /></div> : farmsQuery.isError ? <div className="mt-5"><ErrorState onRetry={() => farmsQuery.refetch()} /></div> : farmsQuery.data?.length ? <div className="mt-5 space-y-2">{farmsQuery.data.slice(0, 3).map((farm) => <div key={farm.id} className="flex items-center gap-3 rounded-lg border border-border/70 p-3 transition-colors hover:bg-secondary/50" data-testid={`row-dashboard-farm-${farm.id}`}><div className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary text-primary"><Leaf size={17} /></div><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{farm.name}</p><p className="mt-0.5 text-xs text-muted-foreground">{farm.crop} · {farm.sizeAcres} acres</p></div><div className="text-right"><p className={cn('font-mono text-sm font-bold', farm.healthScore >= 75 ? 'text-primary' : 'text-[#b67932]')}>{farm.healthScore}</p><p className="text-[10px] text-muted-foreground">health</p></div></div>)}</div> : <EmptyState icon={MapPin} title="No farms added" detail="Add your first field to start reading the season." action={<Link href="/farms" className="text-xs font-bold text-primary hover:underline" data-testid="link-dashboard-add-farm">Add a farm</Link>} compact />}</section>
        <RecentAdvisories query={advisoriesQuery} />
      </div>
    </> : null}
  </div>;
}

function RecentAdvisories({ query }: { query: { data?: Advisory[]; isLoading: boolean; isError: boolean; refetch: () => unknown } }) {
  return <section className="rounded-xl border border-card-border bg-card p-5 shadow-[var(--shadow-sm)] sm:p-6"><div className="flex items-center justify-between"><div><p className="text-xs font-bold uppercase tracking-[.12em] text-muted-foreground">Recent advisories</p><h2 className="mt-2 font-display text-2xl">Decisions in motion</h2></div><Link href="/advisory/new" className="focus-ring text-xs font-bold text-primary hover:underline" data-testid="link-dashboard-advisory">New request</Link></div>{query.isLoading ? <div className="mt-5"><LoadingCard lines={2} /></div> : query.isError ? <div className="mt-5"><ErrorState onRetry={() => query.refetch()} /></div> : query.data?.length ? <div className="mt-5 divide-y divide-border">{query.data.slice(0, 4).map((advisory) => <div key={advisory.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0" data-testid={`row-advisory-${advisory.id}`}><div className={cn('flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold', advisory.riskLevel === 'HIGH' || advisory.riskLevel === 'CRITICAL' ? 'bg-destructive/10 text-destructive' : 'bg-primary/10 text-primary')}><Leaf size={15} /></div><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{advisory.cropName}</p><p className="mt-0.5 truncate text-xs text-muted-foreground">{advisory.primaryDiagnosis}</p></div><span className="rounded-full bg-secondary px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">{advisory.riskLevel}</span></div>)}</div> : <EmptyState icon={BookOpen} title="Your advisory log is clear" detail="Generate a crop read when something needs a closer look." action={<Link href="/advisory/new" className="text-xs font-bold text-primary hover:underline" data-testid="link-dashboard-first-advisory">Start an advisory</Link>} compact />}</section>;
}

function EmptyState({ icon: Icon, title, detail, action, compact = false }: { icon: typeof Leaf; title: string; detail: string; action?: React.ReactNode; compact?: boolean }) {
  return <div className={cn('text-center', compact ? 'py-8' : 'py-16')}><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary text-primary"><Icon size={21} /></div><p className="mt-4 text-sm font-bold">{title}</p><p className="mx-auto mt-1 max-w-xs text-xs leading-5 text-muted-foreground">{detail}</p>{action && <div className="mt-4">{action}</div>}</div>;
}

function FarmsPage() {
  const farmsQuery = useListFarms({ query: { queryKey: getListFarmsQueryKey() } });
  const createFarm = useCreateFarm();
  const deleteFarm = useDeleteFarm();
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', sizeAcres: '', soilType: '', irrigationType: '', crop: '', location: '' });
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const update = (key: keyof typeof form, value: string) => setForm((current) => ({ ...current, [key]: value }));
  const submit = (event: React.FormEvent) => { event.preventDefault(); createFarm.mutate({ data: { ...form, sizeAcres: Number(form.sizeAcres) } }, { onSuccess: () => { qc.invalidateQueries({ queryKey: getListFarmsQueryKey() }); setForm({ name: '', sizeAcres: '', soilType: '', irrigationType: '', crop: '', location: '' }); setShowForm(false); } }); };
  const remove = (id: string) => deleteFarm.mutate({ id }, { onSuccess: () => { qc.invalidateQueries({ queryKey: getListFarmsQueryKey() }); setDeleteId(null); } });
  return <div className="page-enter"><PageHeading eyebrow="Field profiles" title="Your farms." detail="Keep the essentials of each field close. AgriWise uses these profiles to make every recommendation more specific." action={<Button onClick={() => setShowForm((value) => !value)} data-testid="button-toggle-farm-form">{showForm ? <X size={16} /> : <Plus size={16} />}{showForm ? 'Close form' : 'Add a farm'}</Button>} />
    {showForm && <form onSubmit={submit} className="mb-6 rounded-xl border border-primary/20 bg-primary/[.035] p-5 shadow-[var(--shadow-sm)] sm:p-6"><div className="mb-5 flex items-center gap-3"><div className="rounded-lg bg-primary/10 p-2 text-primary"><Plus size={17} /></div><div><h2 className="font-display text-2xl">Add a field profile</h2><p className="text-xs text-muted-foreground">A few grounded details go a long way.</p></div></div><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"><Field required label="Farm name" placeholder="North 40" value={form.name} onChange={(e) => update('name', e.target.value)} data-testid="input-farm-name" /><Field required type="number" min="0.1" step="0.1" label="Size" hint="acres" placeholder="40" value={form.sizeAcres} onChange={(e) => update('sizeAcres', e.target.value)} data-testid="input-farm-size" /><Field required label="Location" placeholder="Salinas, CA" value={form.location} onChange={(e) => update('location', e.target.value)} data-testid="input-farm-location" /><SelectField label="Primary crop" value={form.crop} onChange={(value) => update('crop', value)} options={['Tomatoes', 'Lettuce', 'Wheat', 'Corn', 'Soybeans', 'Almonds', 'Grapes']} /><SelectField label="Soil type" value={form.soilType} onChange={(value) => update('soilType', value)} options={['Loam', 'Sandy loam', 'Clay loam', 'Silt loam', 'Sandy', 'Clay']} /><SelectField label="Irrigation" value={form.irrigationType} onChange={(value) => update('irrigationType', value)} options={['Drip', 'Sprinkler', 'Pivot', 'Flood', 'Rainfed']} /></div>{createFarm.isError && <p className="mt-4 text-xs font-semibold text-destructive">We could not save this farm. Check the details and try again.</p>}<div className="mt-5 flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setShowForm(false)} data-testid="button-cancel-farm">Cancel</Button><Button type="submit" disabled={createFarm.isPending} data-testid="button-save-farm">{createFarm.isPending ? <Loader2 className="animate-spin" size={15} /> : <Check size={15} />} Save farm</Button></div></form>}
    {farmsQuery.isLoading ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"><LoadingCard /><LoadingCard /><LoadingCard /></div> : farmsQuery.isError ? <ErrorState onRetry={() => farmsQuery.refetch()} /> : farmsQuery.data?.length ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{farmsQuery.data.map((farm) => <article key={farm.id} className="group rounded-xl border border-card-border bg-card p-5 shadow-[var(--shadow-sm)] transition-all duration-200 hover:-translate-y-1 hover:shadow-[var(--shadow-md)]" data-testid={`card-farm-${farm.id}`}><div className="flex items-start justify-between"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/9 text-primary"><Leaf size={21} /></div><button onClick={() => setDeleteId(farm.id)} className="focus-ring rounded-md p-2 text-muted-foreground/50 opacity-60 transition-opacity hover:bg-destructive/8 hover:text-destructive group-hover:opacity-100" aria-label={`Remove ${farm.name}`} data-testid={`button-delete-farm-${farm.id}`}><Trash2 size={16} /></button></div><h2 className="mt-5 font-display text-2xl">{farm.name}</h2><p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground"><MapPin size={12} /> {farm.location}</p><div className="mt-6 grid grid-cols-2 gap-2 border-y border-border py-4"><div><p className="text-[10px] font-bold uppercase tracking-[.1em] text-muted-foreground">Crop</p><p className="mt-1 text-sm font-semibold">{farm.crop}</p></div><div><p className="text-[10px] font-bold uppercase tracking-[.1em] text-muted-foreground">Acreage</p><p className="mt-1 font-mono text-sm">{farm.sizeAcres}</p></div></div><div className="mt-4 flex items-center justify-between"><span className="text-xs text-muted-foreground">Health score</span><span className={cn('font-mono text-lg font-bold', farm.healthScore >= 75 ? 'text-primary' : 'text-[#b67932]')}>{farm.healthScore}<span className="ml-1 text-[10px] font-normal text-muted-foreground">/100</span></span></div><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary"><div className={cn('h-full rounded-full', farm.healthScore >= 75 ? 'bg-primary' : 'bg-[#c89146]')} style={{ width: `${farm.healthScore}%` }} /></div><p className="mt-4 text-[11px] text-muted-foreground">{farm.soilType} soil · {farm.irrigationType} irrigation</p></article>)}</div> : <div className="rounded-xl border border-dashed border-primary/25 bg-primary/[.025]"><EmptyState icon={MapPin} title="Your field desk is empty" detail="Add a farm profile to see health trends, alerts, and crop-specific guidance here." action={<Button onClick={() => setShowForm(true)} data-testid="button-empty-add-farm"><Plus size={15} /> Add your first farm</Button>} /></div>}
    {deleteId && <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#15271e]/40 p-5"><div className="w-full max-w-sm rounded-xl border border-border bg-card p-6 shadow-[var(--shadow-md)]"><div className="flex items-center justify-between"><h2 className="font-display text-2xl">Remove this farm?</h2><button className="focus-ring rounded-md p-1 text-muted-foreground" onClick={() => setDeleteId(null)} data-testid="button-close-delete"><X size={18} /></button></div><p className="mt-3 text-sm leading-6 text-muted-foreground">This removes the profile from your field desk. Existing advisories will remain in your log.</p><div className="mt-6 flex justify-end gap-2"><Button variant="ghost" onClick={() => setDeleteId(null)} data-testid="button-cancel-delete">Keep farm</Button><Button variant="danger" onClick={() => remove(deleteId)} disabled={deleteFarm.isPending} data-testid="button-confirm-delete">{deleteFarm.isPending ? <Loader2 className="animate-spin" size={15} /> : <Trash2 size={15} />} Remove</Button></div></div></div>}
  </div>;
}

function AdvisoryPage() {
  const farmsQuery = useListFarms({ query: { queryKey: getListFarmsQueryKey() } });
  const generate = useGenerateAdvisory();
  const qc = useQueryClient();
  const [step, setStep] = useState(0);
  const [result, setResult] = useState<Awaited<ReturnType<ReturnType<typeof useGenerateAdvisory>['mutateAsync']>> | null>(null);
  const [form, setForm] = useState({ farmId: '', cropName: '', growthStage: '', soilPh: '6.5', nitrogenLevel: '32', phosphorusLevel: '18', potassiumLevel: '24', symptoms: '' });
  const update = (key: keyof typeof form, value: string) => setForm((current) => ({ ...current, [key]: key === 'farmId' ? (farmsQuery.data?.find((farm) => farm.name === value)?.id ?? value) : value }));
  const chosenFarm = farmsQuery.data?.find((farm) => farm.id === form.farmId);
  const submit = () => generate.mutate({ data: { ...form, soilPh: Number(form.soilPh), nitrogenLevel: Number(form.nitrogenLevel), phosphorusLevel: Number(form.phosphorusLevel), potassiumLevel: Number(form.potassiumLevel) } }, { onSuccess: (advisory) => { setResult(advisory); qc.invalidateQueries({ queryKey: getListAdvisoriesQueryKey() }); setStep(2); } });
  if (result) return <div className="page-enter"><PageHeading eyebrow="Fresh from your field data" title="Your crop read." detail="A practical starting point for the next pass through the field." action={<Button variant="secondary" onClick={() => { setResult(null); setStep(0); }} data-testid="button-new-advisory"><Plus size={15} /> New advisory</Button>} /><AdvisoryResult result={result} farmName={chosenFarm?.name ?? 'Selected farm'} /></div>;
  return <div className="page-enter"><PageHeading eyebrow="Crop advisory" title="Let's read the field." detail="Tell us what you are seeing. We will turn the basics into a focused plan, not a wall of data." /><div className="mx-auto max-w-4xl"><div className="mb-8 flex items-center">{['Field', 'Conditions', 'Review'].map((label, index) => <div className="flex flex-1 items-center last:flex-none" key={label}><div className={cn('flex items-center gap-2 text-xs font-bold', step >= index ? 'text-primary' : 'text-muted-foreground/55')}><span className={cn('flex h-8 w-8 items-center justify-center rounded-full border font-mono text-xs', step > index ? 'border-primary bg-primary text-primary-foreground' : step === index ? 'border-primary bg-primary/8 text-primary' : 'border-border')}>{step > index ? <Check size={14} /> : `0${index + 1}`}</span><span className="hidden sm:inline">{label}</span></div>{index < 2 && <div className={cn('mx-3 h-px flex-1', step > index ? 'bg-primary' : 'bg-border')} />}</div>)}</div>{farmsQuery.isLoading ? <LoadingCard lines={4} /> : farmsQuery.isError ? <ErrorState onRetry={() => farmsQuery.refetch()} /> : !farmsQuery.data?.length ? <div className="rounded-xl border border-dashed border-primary/25 bg-primary/[.025]"><EmptyState icon={MapPin} title="Add a farm before requesting advice" detail="Your crop read is more useful when it knows the field it belongs to." action={<Link href="/farms" className="focus-ring inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground" data-testid="link-advisory-add-farm">Go to farms <ArrowRight size={15} /></Link>} /></div> : <div className="rounded-xl border border-card-border bg-card p-5 shadow-[var(--shadow-sm)] sm:p-8">{step === 0 && <div><div className="mb-6"><h2 className="font-display text-3xl">Which field are we reading?</h2><p className="mt-2 text-sm text-muted-foreground">Start with the field and crop in question.</p></div><div className="grid gap-5 sm:grid-cols-2"><SelectField label="Farm profile" value={form.farmId} onChange={(value) => { update('farmId', value); const farm = farmsQuery.data?.find((item) => item.id === value); if (farm) update('cropName', farm.crop); }} options={farmsQuery.data.map((farm) => farm.name)} /><Field label="Crop name" placeholder="Tomatoes" value={form.cropName} onChange={(e) => update('cropName', e.target.value)} data-testid="input-advisory-crop" /><SelectField label="Growth stage" value={form.growthStage} onChange={(value) => update('growthStage', value)} options={['Seedling', 'Vegetative', 'Flowering', 'Fruit set', 'Maturity']} /></div><StepActions onNext={() => setStep(1)} disabled={!form.farmId || !form.cropName || !form.growthStage} nextLabel="Add conditions" /></div>}{step === 1 && <div><div className="mb-6"><h2 className="font-display text-3xl">What are the conditions?</h2><p className="mt-2 text-sm text-muted-foreground">Use your latest soil test. Estimates are okay when that is all you have.</p></div><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4"><Field type="number" step="0.1" label="Soil pH" value={form.soilPh} onChange={(e) => update('soilPh', e.target.value)} data-testid="input-advisory-ph" /><Field type="number" label="Nitrogen" hint="ppm" value={form.nitrogenLevel} onChange={(e) => update('nitrogenLevel', e.target.value)} data-testid="input-advisory-nitrogen" /><Field type="number" label="Phosphorus" hint="ppm" value={form.phosphorusLevel} onChange={(e) => update('phosphorusLevel', e.target.value)} data-testid="input-advisory-phosphorus" /><Field type="number" label="Potassium" hint="ppm" value={form.potassiumLevel} onChange={(e) => update('potassiumLevel', e.target.value)} data-testid="input-advisory-potassium" /></div><label className="mt-5 block space-y-1.5"><span className="text-xs font-semibold uppercase tracking-[.1em] text-muted-foreground">What are you noticing? <span className="font-normal normal-case tracking-normal">(optional)</span></span><textarea value={form.symptoms} onChange={(e) => update('symptoms', e.target.value)} placeholder="Leaf color, pest pressure, uneven growth, recent weather..." className="focus-ring min-h-28 w-full resize-y rounded-lg border border-input bg-background/80 p-3.5 text-sm outline-none placeholder:text-muted-foreground/55 focus:border-primary" data-testid="textarea-advisory-symptoms" /></label><StepActions onBack={() => setStep(0)} onNext={() => setStep(2)} nextLabel="Review request" /></div>}{step === 2 && <div><div className="mb-6"><h2 className="font-display text-3xl">Ready to run the read?</h2><p className="mt-2 text-sm text-muted-foreground">Check the details before AgriWise builds your field plan.</p></div><div className="divide-y divide-border rounded-lg border border-border">{[['Farm', chosenFarm?.name], ['Crop', form.cropName], ['Growth stage', form.growthStage], ['Soil profile', `pH ${form.soilPh} · N ${form.nitrogenLevel} · P ${form.phosphorusLevel} · K ${form.potassiumLevel}`], ['Field notes', form.symptoms || 'No additional symptoms noted']].map(([label, value]) => <div className="grid gap-1 px-4 py-3 sm:grid-cols-[150px_1fr] sm:gap-4" key={label}><span className="text-xs font-semibold uppercase tracking-[.1em] text-muted-foreground">{label}</span><span className="text-sm">{value}</span></div>)}</div>{generate.isError && <p className="mt-4 text-sm font-semibold text-destructive">The advisory could not be generated. Please try again.</p>}<StepActions onBack={() => setStep(1)} onNext={submit} nextLabel={generate.isPending ? 'Reading your field...' : 'Generate advisory'} disabled={generate.isPending} loading={generate.isPending} /></div>}</div>}</div></div>;
}

function StepActions({ onBack, onNext, disabled, nextLabel = 'Continue', loading = false }: { onBack?: () => void; onNext: () => void; disabled?: boolean; nextLabel?: string; loading?: boolean }) {
  return <div className="mt-8 flex items-center justify-between border-t border-border pt-5"><Button variant="ghost" onClick={onBack} disabled={!onBack} data-testid="button-advisory-back"><ArrowLeft size={15} /> Back</Button><Button onClick={onNext} disabled={disabled} data-testid="button-advisory-next">{loading ? <Loader2 className="animate-spin" size={15} /> : null}{nextLabel}{!loading && <ArrowRight size={15} />}</Button></div>;
}

function AdvisoryResult({ result, farmName }: { result: any; farmName: string }) {
  return <div className="grid gap-5 lg:grid-cols-[1.05fr_.95fr]"><section className="rounded-xl border border-card-border bg-card p-5 shadow-[var(--shadow-sm)] sm:p-7"><div className="flex flex-wrap items-start justify-between gap-4"><div><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.12em] text-primary"><Leaf size={14} /> {result.cropName} · {farmName}</div><h2 className="mt-4 max-w-lg font-display text-4xl leading-[1.02]">{result.primaryDiagnosis}</h2></div><div className="text-right"><span className={cn('rounded-full px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.12em]', result.riskLevel === 'HIGH' || result.riskLevel === 'CRITICAL' ? 'bg-destructive/10 text-destructive' : result.riskLevel === 'MEDIUM' ? 'bg-accent/20 text-[#93621f]' : 'bg-primary/10 text-primary')}>{result.riskLevel} risk</span><p className="mt-3 font-mono text-3xl font-bold text-primary">{result.healthScore}<span className="text-xs font-normal text-muted-foreground"> / 100</span></p></div></div><div className="mt-10 border-t border-border pt-6"><p className="text-xs font-bold uppercase tracking-[.12em] text-muted-foreground">Recommended next steps</p><div className="mt-4 space-y-3">{result.actionSummary?.map((action: string, index: number) => <div className="flex gap-3" key={action}><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">{index + 1}</span><p className="text-sm leading-6">{action}</p></div>)}</div></div></section><div className="space-y-5"><section className="rounded-xl border border-card-border bg-card p-5 shadow-[var(--shadow-sm)]"><div className="flex items-center gap-2"><Droplets size={18} className="text-primary" /><h2 className="font-display text-2xl">Water plan</h2></div><div className="mt-6 flex items-end gap-2"><span className="font-display text-4xl text-primary">{result.irrigationPlan?.waterVolumeLitersPerAcre}</span><span className="mb-1 text-xs text-muted-foreground">L / acre</span><span className="mb-1 ml-auto font-mono text-xs text-muted-foreground">every {result.irrigationPlan?.frequencyDays} days</span></div><p className="mt-4 text-xs leading-5 text-muted-foreground">{result.irrigationPlan?.notes}</p></section><section className="rounded-xl border border-card-border bg-card p-5 shadow-[var(--shadow-sm)]"><div className="flex items-center gap-2"><FlaskConical size={18} className="text-[#b2762f]" /><h2 className="font-display text-2xl">Nutrition schedule</h2></div><div className="mt-4 space-y-3">{result.fertilizerSchedule?.map((item: any) => <div className="rounded-lg bg-secondary/60 p-3" key={`${item.daysFromNow}-${item.fertilizerName}`}><div className="flex items-center justify-between"><span className="text-sm font-semibold">{item.fertilizerName}</span><span className="font-mono text-[10px] text-primary">{item.daysFromNow === 0 ? 'TODAY' : `DAY ${item.daysFromNow}`}</span></div><p className="mt-1 text-xs text-muted-foreground">{item.dosagePerAcre} · {item.applicationMethod}</p></div>)}</div></section></div></div>;
}

function DiagnosePage() {
  const diagnose = useDiagnoseCrop();
  const [cropName, setCropName] = useState('');
  const [context, setContext] = useState('');
  const [imageData, setImageData] = useState('');
  const [preview, setPreview] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const onFile = (file?: File) => { if (!file) return; const reader = new FileReader(); reader.onload = () => { const value = String(reader.result); setPreview(value); setImageData(value); }; reader.readAsDataURL(file); };
  const submit = () => diagnose.mutate({ data: { imageData, cropName, context } });
  return <div className="page-enter"><PageHeading eyebrow="Crop diagnosis" title="Look closer." detail="Upload a clear crop image and add a little context. AgriWise will help narrow down what may be happening." /><div className="grid gap-5 xl:grid-cols-[.9fr_1.1fr]"><section className="rounded-xl border border-card-border bg-card p-5 shadow-[var(--shadow-sm)] sm:p-7"><div className="mb-6 flex items-start gap-3"><div className="rounded-lg bg-primary/9 p-2.5 text-primary"><ScanLine size={20} /></div><div><h2 className="font-display text-2xl">Field image</h2><p className="mt-1 text-xs leading-5 text-muted-foreground">The more focused the photo, the better the read.</p></div></div><button type="button" onClick={() => fileRef.current?.click()} className={cn('focus-ring relative flex min-h-[250px] w-full flex-col items-center justify-center overflow-hidden rounded-xl border border-dashed transition-colors', preview ? 'border-primary/30 bg-primary/5' : 'border-primary/25 bg-primary/[.025] hover:bg-primary/5')} data-testid="button-upload-crop-image">{preview ? <img src={preview} alt="Selected crop preview" className="absolute inset-0 h-full w-full object-cover opacity-80" data-testid="img-crop-preview" /> : <><div className="rounded-full bg-secondary p-4 text-primary"><Upload size={22} /></div><p className="mt-4 text-sm font-semibold">Choose a crop image</p><p className="mt-1 text-xs text-muted-foreground">JPG, PNG or WEBP · up to 10 MB</p></>}{preview && <span className="relative z-10 rounded-lg bg-card/90 px-3 py-2 text-xs font-bold text-primary shadow-sm">Change image</span>}</button><input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} data-testid="input-crop-image" /><div className="mt-5 space-y-4"><Field label="Crop name" placeholder="Tomatoes" value={cropName} onChange={(e) => setCropName(e.target.value)} data-testid="input-diagnosis-crop" /><label className="block space-y-1.5"><span className="text-xs font-semibold uppercase tracking-[.1em] text-muted-foreground">Field context <span className="font-normal normal-case tracking-normal">(optional)</span></span><textarea value={context} onChange={(e) => setContext(e.target.value)} placeholder="When did you first notice it? Any recent spray, rain or heat?" className="focus-ring min-h-24 w-full resize-y rounded-lg border border-input bg-background/80 p-3.5 text-sm outline-none placeholder:text-muted-foreground/55 focus:border-primary" data-testid="textarea-diagnosis-context" /></label></div>{diagnose.isError && <p className="mt-4 text-xs font-semibold text-destructive">We could not complete the diagnosis. Try a clearer image.</p>}<Button className="mt-5 w-full" onClick={submit} disabled={!imageData || !cropName || diagnose.isPending} data-testid="button-run-diagnosis">{diagnose.isPending ? <Loader2 className="animate-spin" size={16} /> : <ScanLine size={16} />} {diagnose.isPending ? 'Reading image...' : 'Run crop diagnosis'}</Button></section><DiagnosisPanel diagnosis={diagnose.data} loading={diagnose.isPending} /></div></div>;
}

function DiagnosisPanel({ diagnosis, loading }: { diagnosis: any; loading: boolean }) {
  if (loading) return <div className="rounded-xl border border-card-border bg-card p-6 shadow-[var(--shadow-sm)]"><div className="flex items-center gap-3"><div className="h-10 w-10 animate-pulse rounded-full bg-secondary" /><div className="space-y-2"><div className="h-3 w-28 animate-pulse rounded bg-secondary" /><div className="h-3 w-40 animate-pulse rounded bg-secondary" /></div></div><div className="mt-8 space-y-3">{[1, 2, 3, 4].map((item) => <div className="h-4 animate-pulse rounded bg-secondary" key={item} />)}</div></div>;
  if (!diagnosis) return <div className="rounded-xl border border-dashed border-primary/25 bg-primary/[.025]"><EmptyState icon={FileImage} title="Your diagnosis will land here" detail="Upload a crop image to get a focused read, suggested actions, and prevention notes." /></div>;
  return <section className="rounded-xl border border-card-border bg-card p-6 shadow-[var(--shadow-sm)] sm:p-7" data-testid="panel-diagnosis-result"><div className="flex items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.13em] text-primary">Diagnosis for {diagnosis.cropName}</p><h2 className="mt-3 font-display text-4xl leading-none">{diagnosis.condition}</h2></div><span className={cn('shrink-0 rounded-full px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.1em]', diagnosis.severity === 'HIGH' ? 'bg-destructive/10 text-destructive' : diagnosis.severity === 'MEDIUM' ? 'bg-accent/20 text-[#93621f]' : 'bg-primary/10 text-primary')}>{diagnosis.severity} severity</span></div><div className="mt-6 flex items-center gap-3 rounded-lg bg-secondary/60 p-3"><div className="h-2 flex-1 overflow-hidden rounded-full bg-border"><div className="h-full rounded-full bg-primary" style={{ width: `${diagnosis.confidence}%` }} /></div><span className="font-mono text-xs font-bold text-primary">{diagnosis.confidence}% confidence</span></div><p className="mt-6 text-sm leading-7 text-muted-foreground">{diagnosis.explanation}</p><ListSection title="What to do now" items={diagnosis.actions} icon={Check} /><ListSection title="Keep it from returning" items={diagnosis.prevention} icon={ShieldCheck} /></section>;
}

function ListSection({ title, items = [], icon: Icon }: { title: string; items?: string[]; icon: typeof Check }) {
  return <div className="mt-7 border-t border-border pt-5"><p className="text-xs font-bold uppercase tracking-[.12em] text-muted-foreground">{title}</p><div className="mt-3 space-y-3">{items.map((item) => <div className="flex gap-3 text-sm leading-6" key={item}><Icon size={16} className="mt-1 shrink-0 text-primary" />{item}</div>)}</div></div>;
}

function AssistantPage() {
  const send = useSendAssistantMessage();
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'assistant'; content: string }>>([{ role: 'assistant', content: 'Tell me what is happening in the field. I can help you think through crop symptoms, soil readings, irrigation timing, or the next practical step.' }]);
  const quickPrompts = ['How should I read yellowing leaves?', 'When should I irrigate after rain?', 'Help me prepare for a soil test'];
  const submit = (event?: React.FormEvent, content = input) => { event?.preventDefault(); const clean = content.trim(); if (!clean || send.isPending) return; const history = messages; setMessages((current) => [...current, { role: 'user', content: clean }]); setInput(''); send.mutate({ data: { message: clean, history } }, { onSuccess: (response) => setMessages((current) => [...current, { role: 'assistant', content: response.content }]), onError: () => setMessages((current) => [...current, { role: 'assistant', content: 'I could not reach the field desk just now. Try sending that again in a moment.' }]) }); };
  return <div className="page-enter"><PageHeading eyebrow="Agronomy assistant" title="Ask it plainly." detail="A practical conversation for the questions that come up between field walks." /><div className="mx-auto grid max-w-5xl gap-5 lg:grid-cols-[1fr_270px]"><section className="flex min-h-[590px] flex-col rounded-xl border border-card-border bg-card shadow-[var(--shadow-sm)]"><div className="flex items-center gap-3 border-b border-border p-5"><div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground"><Bot size={20} /><span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-card bg-[#8caf71]" /></div><div><h2 className="text-sm font-bold">AgriWise agronomy</h2><p className="mt-0.5 text-xs text-muted-foreground">Grounded in practical field decisions</p></div></div><div className="flex-1 space-y-4 overflow-y-auto p-5 sm:p-7">{messages.map((message, index) => <div key={`${message.role}-${index}`} className={cn('flex max-w-[88%] gap-2.5', message.role === 'user' ? 'ml-auto flex-row-reverse' : '')} data-testid={`message-${message.role}-${index}`}><div className={cn('flex h-7 w-7 shrink-0 items-center justify-center rounded-full', message.role === 'assistant' ? 'bg-primary/10 text-primary' : 'bg-accent/25 text-[#896022]')}>{message.role === 'assistant' ? <Sprout size={14} /> : <span className="text-[10px] font-bold">GF</span>}</div><div className={cn('rounded-2xl px-4 py-3 text-sm leading-6', message.role === 'assistant' ? 'rounded-tl-sm bg-secondary/70 text-foreground' : 'rounded-tr-sm bg-primary text-primary-foreground')}><p>{message.content}</p></div></div>)}{send.isPending && <div className="flex items-center gap-2 text-xs text-muted-foreground"><span className="flex gap-1 rounded-full bg-secondary px-3 py-2"><i className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" /><i className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary [animation-delay:150ms]" /><i className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary [animation-delay:300ms]" /></span> Reading the field notes...</div>}</div><form onSubmit={(e) => submit(e)} className="border-t border-border p-4 sm:p-5"><div className="flex items-end gap-2 rounded-xl border border-input bg-background p-2 focus-within:border-primary"><button type="button" className="focus-ring rounded-lg p-2 text-muted-foreground hover:bg-secondary hover:text-foreground" aria-label="Add context" data-testid="button-add-context"><Paperclip size={17} /></button><textarea value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(undefined); } }} placeholder="Ask about a field decision..." rows={1} className="max-h-28 min-h-9 flex-1 resize-none bg-transparent px-1 py-2 text-sm outline-none placeholder:text-muted-foreground/60" data-testid="textarea-assistant-message" /><button type="submit" disabled={!input.trim() || send.isPending} className="focus-ring flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground transition-all hover:bg-primary/90 disabled:opacity-40" aria-label="Send message" data-testid="button-send-assistant"><Send size={16} /></button></div><p className="mt-2 text-center text-[10px] text-muted-foreground/70">AgriWise gives practical guidance, not a substitute for an on-site agronomist.</p></form></section><aside className="space-y-4"><div className="rounded-xl border border-card-border bg-card p-5 shadow-[var(--shadow-sm)]"><p className="text-xs font-bold uppercase tracking-[.12em] text-muted-foreground">Good starting points</p><div className="mt-3 space-y-2">{quickPrompts.map((prompt) => <button key={prompt} onClick={() => submit(undefined, prompt)} className="focus-ring flex w-full items-center justify-between rounded-lg border border-border p-3 text-left text-xs font-semibold transition-colors hover:border-primary/35 hover:bg-primary/5" data-testid={`button-prompt-${prompt.slice(0, 10).replaceAll(' ', '-')}`}>{prompt}<ChevronRight size={14} className="shrink-0 text-primary" /></button>)}</div></div><div className="rounded-xl border border-primary/15 bg-primary p-5 text-primary-foreground"><MessageCircle size={19} className="text-[#e6b763]" /><h3 className="mt-5 font-display text-2xl">Bring the details.</h3><p className="mt-2 text-xs leading-5 text-primary-foreground/65">Mention crop stage, recent weather, symptoms, and what you have already tried.</p></div></aside></div></div>;
}

function AuthPage() {
  return <Redirect to="/sign-in" />;
}

const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;
const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');

function SignInPage() {
  return <div className="flex min-h-[100dvh] items-center justify-center bg-[#f2efdf] px-5 py-10"><div className="page-enter"><div className="mb-7 flex justify-center"><Logo /></div><SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} appearance={clerkAppearance} /></div></div>;
}

function SignUpPage() {
  return <div className="flex min-h-[100dvh] items-center justify-center bg-[#f2efdf] px-5 py-10"><div className="page-enter"><div className="mb-7 flex justify-center"><Logo /></div><SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} appearance={clerkAppearance} /></div></div>;
}

const clerkAppearance = {
  theme: shadcn,
  cssLayerName: 'clerk',
  options: {
    logoPlacement: 'inside' as const,
    logoLinkUrl: basePath || '/',
  },
  variables: {
    colorPrimary: '#28694f',
    colorForeground: '#26382f',
    colorMutedForeground: '#6e7d73',
    colorBackground: '#fffefa',
    colorInput: '#fbfaf2',
    colorInputForeground: '#26382f',
    colorNeutral: '#ddd9c9',
    colorDanger: '#b65340',
    fontFamily: 'DM Sans, sans-serif',
    borderRadius: '0.75rem',
  },
  elements: {
    rootBox: 'w-full flex justify-center',
    cardBox: 'bg-[#fffefa] rounded-2xl w-[440px] max-w-full overflow-hidden shadow-[0_10px_28px_rgba(35,54,43,.08)] border border-[#e1dece]',
    card: '!shadow-none !border-0 !bg-transparent !rounded-none',
    footer: '!shadow-none !border-0 !bg-transparent !rounded-none',
    headerTitle: 'font-display text-[#26382f]',
    headerSubtitle: 'text-[#6e7d73]',
    socialButtonsBlockButtonText: 'text-[#26382f]',
    formFieldLabel: 'text-[#26382f]',
    formFieldInput: 'bg-[#fbfaf2] border-[#ddd9c9]',
    formButtonPrimary: 'bg-[#28694f] hover:bg-[#20563f]',
    footerActionLink: 'text-[#28694f]',
    footerActionText: 'text-[#6e7d73]',
    dividerText: 'text-[#6e7d73]',
  },
};

const clerkLocalization = {
  signIn: {
    start: {
      title: 'Sign in to AgriWise',
      subtitle: 'Welcome back. Continue to your field desk.',
    },
  },
  signUp: {
    start: {
      title: 'Create your AgriWise account',
      subtitle: 'Set up your field desk and start making better crop decisions.',
    },
  },
};

function NotFound() {
  return <div className="flex min-h-[100dvh] items-center justify-center bg-background px-5 text-center"><div><p className="font-mono text-xs font-bold uppercase tracking-[.18em] text-primary">404 / field not found</p><h1 className="mt-4 font-display text-5xl">That path is overgrown.</h1><p className="mt-3 text-sm text-muted-foreground">The page you are looking for does not exist in this field desk.</p><Link href="/dashboard" className="focus-ring mt-6 inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground" data-testid="link-not-found-dashboard">Return to overview <ArrowRight size={15} /></Link></div></div>;
}

function Router() {
  return <Switch><Route path="/" component={Landing} /><Route path="/sign-in/*?" component={SignInPage} /><Route path="/sign-up/*?" component={SignUpPage} /><Route path="/dashboard" component={DashboardPage} /><Route path="/farms" component={FarmsPage} /><Route path="/advisory/new" component={AdvisoryPage} /><Route path="/diagnose" component={DiagnosePage} /><Route path="/assistant" component={AssistantPage} /><Route path="/auth" component={AuthPage} /><Route component={NotFound} /></Switch>;
}

function App() {
  if (!clerkPubKey) throw new Error('Missing VITE_CLERK_PUBLISHABLE_KEY');
  return <ClerkProvider publishableKey={clerkPubKey} proxyUrl={clerkProxyUrl} appearance={clerkAppearance} localization={clerkLocalization} signInUrl={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`}><QueryClientProvider client={queryClient}><TooltipProvider><WouterRouter base={basePath}><Shell><Router /></Shell></WouterRouter><Toaster /></TooltipProvider></QueryClientProvider></ClerkProvider>;
}

export default App;