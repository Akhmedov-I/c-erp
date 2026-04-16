'use client';
import { useState } from 'react';
import { Link, usePathname } from '@/i18n/routing';
import { useTranslations } from 'next-intl';
import {
  LayoutDashboard, Users, FolderKanban, DollarSign, Landmark,
  FileText, UserCheck, ShoppingCart, Warehouse, Truck,
  ShieldAlert, FolderOpen, BarChart3, Bot, Settings, LogOut,
  ChevronRight, ChevronDown, Building2, HardHat, PackageSearch,
  FilePlus, FileCheck, CheckCircle2, Scale, Gavel,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { canViewModule } from '@/lib/rbac';
import { ModuleKey, UserRole } from '@/types';
import { cn, getInitials } from '@/lib/utils';
import { auth } from '@/lib/firebase';
import { signOut } from 'firebase/auth';

interface NavSubItem {
  labelKey: string;
  href:   string;
  module: ModuleKey | null;
  badge?: string;
  icon?:  React.ElementType;
}

interface NavItem {
  labelKey: string;
  href:   string;
  icon:   React.ElementType;
  module: ModuleKey | null;
  badge?: string;
  subItems?: NavSubItem[];
}

interface NavGroup {
  labelKey: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  // ─── 0. MAIN ──────────────────────────────────────────────
  {
    labelKey: 'groups.main',
    items: [
      { labelKey: 'items.dashboard',      href: '/dashboard',  icon: LayoutDashboard, module: null },
      { labelKey: 'items.ai_copilot',     href: '/ai-copilot', icon: Bot,             module: 'ai_copilot' },
    ],
  },

  // ─── 1. CONSTRUCTION ──────────────────────────────────────
  {
    labelKey: 'groups.construction',
    items: [
      { labelKey: 'items.projects',      href: '/projects',   icon: FolderKanban, module: 'projects' },
      { labelKey: 'items.equipment',     href: '/equipment',  icon: Truck,        module: 'equipment' },
      { labelKey: 'items.hse',           href: '/hse',        icon: ShieldAlert,  module: 'hse' },
    ],
  },

  // ─── 2. PROCUREMENT & LOGISTICS ───────────────────────────
  {
    labelKey: 'groups.procurement',
    items: [
      {
        labelKey: 'items.procurement',
        href: '/procurement',
        icon: ShoppingCart,
        module: 'procurement',
        subItems: [
          { labelKey: 'items.dashboard',             href: '/procurement',            module: 'procurement', icon: LayoutDashboard },
          { labelKey: 'items.pr_requests',          href: '/procurement/requests',   module: 'procurement', icon: FilePlus },
          { labelKey: 'items.rfq',                  href: '/procurement/rfq',        module: 'procurement', icon: PackageSearch },
          { labelKey: 'items.proposals',            href: '/procurement/proposals',  module: 'procurement', icon: FileText },
          { labelKey: 'items.comparison',           href: '/procurement/comparison', module: 'procurement', icon: Scale },
          { labelKey: 'items.vendors',              href: '/procurement/vendors',    module: 'procurement', icon: Users },
          { labelKey: 'items.tenders',              href: '/procurement/tenders',    module: 'procurement', icon: Gavel },
          { labelKey: 'items.orders',               href: '/procurement/orders',     module: 'procurement', icon: FileCheck },
        ],
      },
      { labelKey: 'items.logistics',     href: '/logistics',      icon: Truck,      module: 'procurement' },
      { labelKey: 'items.warehouse',     href: '/warehouse',      icon: Warehouse,  module: 'warehouse' },
      { labelKey: 'items.subcontractors', href: '/subcontractors', icon: UserCheck,  module: 'subcontractors' },
    ],
  },

  // ─── 3. FINANCE ───────────────────────────────────────────
  {
    labelKey: 'groups.finance',
    items: [
      { labelKey: 'items.finance',   href: '/finance',   icon: DollarSign, module: 'finance' },
      { labelKey: 'items.treasury',  href: '/treasury',  icon: Landmark,   module: 'treasury' },
      { labelKey: 'items.contracts', href: '/contracts', icon: FileText,   module: 'contracts' },
    ],
  },

  // ─── 4. HR ────────────────────────────────────────────────
  {
    labelKey: 'groups.hr',
    items: [
      { labelKey: 'items.hr', href: '/hr', icon: Users, module: 'hr' },
    ],
  },

  // ─── 5. DOCUMENTS ─────────────────────────────────────────
  {
    labelKey: 'groups.documents',
    items: [
      { labelKey: 'items.documents', href: '/documents', icon: FolderOpen, module: 'documents' },
      { labelKey: 'items.reporting', href: '/reporting', icon: BarChart3,  module: 'reporting' },
    ],
  },

  // ─── 6. SYSTEM ────────────────────────────────────────────
  {
    labelKey: 'groups.system',
    items: [
      { labelKey: 'items.settings', href: '/settings', icon: Settings, module: 'admin' },
    ],
  },
];

export default function Sidebar() {
  const t = useTranslations('nav');
  const pathname   = usePathname();
  const { profile } = useAuthStore();
  const role = profile?.role as UserRole | undefined;

  // By default, open the submenu if we are within its path
  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>(() => {
    const initialState: Record<string, boolean> = {};
    NAV_GROUPS.forEach(group => {
      group.items.forEach(item => {
        if (item.subItems && (pathname === item.href || pathname.startsWith(item.href + '/'))) {
          initialState[item.href] = true;
        }
      });
    });
    return initialState;
  });

  const handleLogout = async () => {
    await signOut(auth);
  };

  const toggleMenu = (e: React.MouseEvent, href: string) => {
    e.preventDefault();
    setOpenMenus((prev) => ({ ...prev, [href]: !prev[href] }));
  };

  return (
    <aside className="fixed top-0 left-0 h-screen w-[280px] bg-white border-r border-slate-200 flex flex-col z-40">
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-200">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center">
          <Building2 className="w-4 h-4 text-white" />
        </div>
        <div>
          <p className="text-sm font-bold text-slate-900">PBG ERP</p>
          <p className="text-[10px] text-slate-400 uppercase tracking-wider">{t('corporate_platform')}</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5 custom-scrollbar">
        {NAV_GROUPS.map((group, groupIndex) => {
          const visibleItems = group.items.filter(
            (item) => item.module === null || (role && canViewModule(role, item.module))
          );
          if (visibleItems.length === 0) return null;
          return (
            <div key={group.labelKey} className={groupIndex > 0 ? 'pt-2 border-t border-slate-100' : ''}>
              {group.labelKey !== 'groups.main' && (
                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-[0.12em] px-3 mb-1.5 mt-1">
                  {t(group.labelKey)}
                </p>
              )}
              <ul className="space-y-0.5">
                {visibleItems.map((item) => {
                  const Icon    = item.icon;
                  const isActive = pathname === item.href || (item.subItems ? false : pathname.startsWith(item.href + '/'));
                  const hasSubItems = !!item.subItems && item.subItems.length > 0;
                  const isOpen = openMenus[item.href];

                  return (
                    <li key={item.href}>
                      {hasSubItems ? (
                        <div
                          className={cn('nav-item cursor-pointer', (isOpen || pathname.startsWith(item.href)) && 'text-slate-800')}
                          onClick={(e) => toggleMenu(e, item.href)}
                        >
                          <Icon className={cn('w-5 h-5 shrink-0', (isOpen || pathname.startsWith(item.href)) ? 'text-brand-400' : '')} />
                          <span className="flex-1 truncate">{t(item.labelKey)}</span>
                          {item.badge && (
                            <span className="badge-red text-[10px] px-1.5 py-0">{item.badge}</span>
                          )}
                          <ChevronDown className={cn('w-3 h-3 opacity-50 transition-transform', isOpen && 'rotate-180')} />
                        </div>
                      ) : (
                        <Link
                          href={item.href as any}
                          className={cn('nav-item', isActive && 'active')}
                        >
                          <Icon className="w-5 h-5 shrink-0" />
                          <span className="flex-1 truncate">{t(item.labelKey)}</span>
                          {item.badge && (
                            <span className="badge-red text-[10px] px-1.5 py-0">{item.badge}</span>
                          )}
                          {isActive && <ChevronRight className="w-3 h-3 opacity-50" />}
                        </Link>
                      )}

                      {/* Sub-menu items */}
                      {hasSubItems && isOpen && (
                        <ul className="mt-1 mb-2 space-y-0.5 origin-top animate-fade-in ml-4 pl-3 border-l-2 border-slate-200">
                          {item.subItems!.map((subItem) => {
                            if (subItem.module && role && !canViewModule(role, subItem.module)) return null;
                            const isSubActive = pathname === subItem.href;
                            
                            return (
                              <li key={subItem.href}>
                                <Link
                                  href={subItem.href as any}
                                  className={cn(
                                    'flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-all duration-150 relative',
                                    isSubActive 
                                      ? 'bg-brand-50 text-brand-700 font-semibold'
                                      : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                                  )}
                                >
                                  {/* Active accent bar */}
                                  {isSubActive && (
                                    <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-brand-500 rounded-full -ml-[13px]" />
                                  )}
                                  {subItem.icon ? (
                                    <subItem.icon className={cn(
                                      'w-4 h-4 shrink-0',
                                      isSubActive ? 'text-brand-500' : 'text-slate-400'
                                    )} />
                                  ) : (
                                    <span className={cn(
                                      'w-1.5 h-1.5 rounded-full shrink-0',
                                      isSubActive ? 'bg-brand-500' : 'bg-slate-300'
                                    )} />
                                  )}
                                  <span className="flex-1 truncate">{t(subItem.labelKey)}</span>
                                  {subItem.badge && (
                                    <span className="badge-red text-[10px] px-1 py-0">{subItem.badge}</span>
                                  )}
                                </Link>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      {/* User profile */}
      <div className="border-t border-slate-200 p-3">
        <div className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-slate-100 transition-colors">
          <div className="w-8 h-8 rounded-full bg-brand-700 flex items-center justify-center text-xs font-bold text-white shrink-0">
            {profile?.displayName ? getInitials(profile.displayName) : '?'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-slate-800 truncate">{profile?.displayName ?? t('loading_user')}</p>
            <p className="text-[10px] text-slate-400 truncate capitalize">{profile?.role?.replace('_', ' ') ?? ''}</p>
          </div>
          <button onClick={handleLogout} className="p-1 text-slate-600 hover:text-red-400 transition-colors" title={t('logout_tooltip')}>
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
