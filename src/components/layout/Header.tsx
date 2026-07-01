import { Menu, Search, X } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from '../../i18n';

/**
 * Navbar color scheme — both variants use the same brand palette.
 *  - 'light': cream/white background with dark navy text (light navbar)
 *  - 'dark':  navy background with cream text (Scheme 5 "Tonal Gradient")
 * Flip this constant to switch the entire navbar treatment.
 */
type NavTheme = 'light' | 'dark';
const NAV_THEME: NavTheme = 'light';

const NAV_STYLES: Record<NavTheme, {
  header: string;
  scrolledShadow: string;
  logo: string;
  navActive: string;
  navIdle: string;
  toggleBorder: string;
  toggleActive: string;
  toggleIdle: string;
  menuBtn: string;
  mobilePanel: string;
  mobileLinkBorder: string;
  mobileActive: string;
  mobileIdle: string;
}> = {
  light: {
    header: 'border-b border-navy/[0.08] bg-white/[0.92] backdrop-blur',
    scrolledShadow: 'shadow-[0_10px_40px_rgb(var(--navy)_/_0.08)]',
    logo: 'text-warm-brown',
    navActive: 'text-gold',
    navIdle: 'text-muted hover:text-navy',
    toggleBorder: 'border-navy/[0.12]',
    toggleActive: 'bg-navy text-cream',
    toggleIdle: 'text-muted hover:text-navy',
    menuBtn: 'border-navy/[0.1] text-navy',
    mobilePanel: 'border-t border-navy/[0.08] bg-white',
    mobileLinkBorder: 'border-navy/[0.08]',
    mobileActive: 'text-gold',
    mobileIdle: 'text-muted',
  },
  dark: {
    header: 'border-b border-cream/[0.1] bg-navy/[0.92] backdrop-blur',
    scrolledShadow: 'shadow-[0_10px_40px_rgb(var(--deep)_/_0.45)]',
    logo: 'text-warm-brown',
    navActive: 'text-gold',
    navIdle: 'text-cream/[0.72] hover:text-cream',
    toggleBorder: 'border-cream/[0.18]',
    toggleActive: 'bg-gold text-navy',
    toggleIdle: 'text-cream/[0.72] hover:text-cream',
    menuBtn: 'border-cream/[0.18] text-cream',
    mobilePanel: 'border-t border-cream/[0.12] bg-navy',
    mobileLinkBorder: 'border-cream/[0.1]',
    mobileActive: 'text-gold',
    mobileIdle: 'text-cream/[0.72]',
  },
};

export default function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const location = useLocation();
  const navigate = useNavigate();
  const { t, lang, setLang } = useTranslation();
  const c = NAV_STYLES[NAV_THEME];

  const navigation = [
    { label: t('nav.home'), to: '/' },
    { label: t('nav.projects'), to: '/projects' },
    { label: t('nav.areas'), to: '/areas' },
    { label: t('nav.blog'), to: '/blog' },
    { label: t('nav.team'), to: '/team' },
    { label: t('nav.contact'), to: '/contact' },
  ];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next = searchQuery.trim();
    const target = next ? `/projects?q=${encodeURIComponent(next)}` : '/projects';
    navigate(target);
    setMobileOpen(false);
  };

  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-shadow duration-500 ${c.header} ${scrolled ? c.scrolledShadow : ''}`}>
      <div className="site-container gap-2">
        <div className={`flex items-center justify-between transition-all duration-500 ${scrolled ? 'h-[4.5rem]' : 'h-24'}`}>
          <Link to="/" className="flex min-w-0 flex-1 items-center gap-2 lg:flex-initial" aria-label="Scattolini Group — Real Estate">
            <img
              src="/brand/symbol.png"
              alt=""
              className={`h-10 w-auto shrink-0 transition-all duration-500 sm:h-11 ${scrolled ? 'sm:h-9' : 'sm:h-12'}`}
            />
            <span
              className={`min-w-0 truncate font-serif leading-none transition-all duration-500 ${c.logo} ${
                scrolled ? 'text-[1.2rem] sm:text-[1.6rem] lg:text-[1.75rem]' : 'text-[1.4rem] sm:text-[2rem] lg:text-[2.2rem]'
              }`}
            >
              Scattolini Group
            </span>
          </Link>

          <nav className="hidden items-center gap-8 lg:flex">
            {navigation.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `text-xs font-medium uppercase tracking-editorial transition-colors ${isActive ? c.navActive + ' nav-link-active' : c.navIdle}`
                }
              >
                {item.label}
              </NavLink>
            ))}

            <form onSubmit={submitSearch} className="relative hidden lg:block">
              <input
                type="search"
                className="h-11 w-56 border border-navy/[0.14] bg-white px-4 pr-10 text-sm text-navy placeholder:text-muted focus:border-gold focus:outline-none"
                placeholder={t('projectFilter.searchPlaceholder')}
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                aria-label={t('projectFilter.searchPlaceholder')}
              />
              <button
                type="submit"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted transition-colors hover:text-navy"
                aria-label={t('projectFilter.searchPlaceholder')}
              >
                <Search size={16} />
              </button>
            </form>

            {/* Language toggle */}
            <div className={`flex items-center gap-1 border ${c.toggleBorder} px-1 py-1`}>
              <button
                type="button"
                onClick={() => setLang('es')}
                className={`px-2 py-1 text-xs font-semibold uppercase tracking-editorial transition-colors ${
                  lang === 'es' ? c.toggleActive : c.toggleIdle
                }`}
              >
                ES
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2 py-1 text-xs font-semibold uppercase tracking-editorial transition-colors ${
                  lang === 'en' ? c.toggleActive : c.toggleIdle
                }`}
              >
                EN
              </button>
            </div>
          </nav>

          <button
            type="button"
            className={`inline-flex h-12 w-12 items-center justify-center border ${c.menuBtn} lg:hidden`}
            onClick={() => setMobileOpen((current) => !current)}
            aria-label="Toggle navigation"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {mobileOpen ? (
        <div className={`${c.mobilePanel} lg:hidden`}>
          <div className="site-container flex flex-col py-6">
            <form onSubmit={submitSearch} className="relative mb-4">
              <input
                type="search"
                className="h-11 w-full border border-navy/[0.14] bg-white px-4 pr-10 text-sm text-navy placeholder:text-muted focus:border-gold focus:outline-none"
                placeholder={t('projectFilter.searchPlaceholder')}
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                aria-label={t('projectFilter.searchPlaceholder')}
              />
              <button
                type="submit"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted transition-colors hover:text-navy"
                aria-label={t('projectFilter.searchPlaceholder')}
              >
                <Search size={16} />
              </button>
            </form>
            {navigation.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `border-b ${c.mobileLinkBorder} py-4 text-xs font-medium uppercase tracking-editorial ${
                    isActive ? c.mobileActive : c.mobileIdle
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            {/* Mobile language toggle is now a persistent floating pill (FloatingLangToggle). */}
          </div>
        </div>
      ) : null}
    </header>
  );
}
