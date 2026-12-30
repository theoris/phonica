import type { ReactNode } from 'react';
import { AlertCircle, BookA, BookOpen, FolderHeart, Mic, Settings } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useApp } from '../context/AppContext';
import type { ActiveTab } from '../types/domain';
import { AnimeMascot } from './AnimeMascot';

const NAV_ITEMS: Array<{ id: ActiveTab; labelKey: string; icon: typeof BookOpen }> = [
  { id: 'learn', labelKey: 'navLearn', icon: BookOpen },
  { id: 'ipa', labelKey: 'navIpa', icon: BookA },
  { id: 'tricky', labelKey: 'navTricky', icon: AlertCircle },
  { id: 'practice', labelKey: 'navPractice', icon: Mic },
  { id: 'library', labelKey: 'navLibrary', icon: FolderHeart },
  { id: 'settings', labelKey: 'navSettings', icon: Settings }
];

export function AppShell({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const { activeTab, setActiveTab } = useApp();

  return (
    <div className="min-h-screen flex flex-col md:flex-row anime-bg text-slate-900">
      <aside className="hidden md:flex md:flex-col md:w-64 md:shrink-0 bg-indigo-950 text-white p-5 gap-6 border-r-2 border-slate-900">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-white border-2 border-slate-900 shadow-[3px_3px_0_#38bdf8] flex items-center justify-center">
            <AnimeMascot mood="idle" size={40} />
          </div>
          <div>
            <div className="font-black text-xl tracking-tight leading-tight text-white">
              {t('appName')}
            </div>
            <div className="text-[11px] font-bold tracking-widest text-sky-300">
              RANK E → S
            </div>
          </div>
        </div>

        <nav className="flex flex-col gap-2" aria-label="Primary">
          {NAV_ITEMS.map(({ id, labelKey, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => setActiveTab(id)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold transition ${
                  active
                    ? 'bg-amber-300 text-slate-950 anime-btn'
                    : 'text-indigo-100 hover:bg-indigo-900 hover:text-white border-2 border-transparent'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{t(labelKey)}</span>
              </button>
            );
          })}
        </nav>

        <div className="mt-auto text-xs text-indigo-200/80 border-t border-indigo-800 pt-4">
          {t('appTagline')}
        </div>
      </aside>

      <header className="md:hidden sticky top-0 z-20 flex items-center justify-between px-4 py-2.5 bg-indigo-950 text-white border-b-2 border-slate-900">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-white border-2 border-slate-900 flex items-center justify-center">
            <AnimeMascot mood="idle" size={28} />
          </div>
          <span className="font-black tracking-tight text-base">{t('appName')}</span>
        </div>
        <span className="text-[10px] font-black tracking-wider px-2 py-0.5 rounded-full bg-amber-300 text-slate-950 border border-slate-900">
          RANK E→S
        </span>
      </header>

      <main className="flex-1 min-w-0 pb-20 md:pb-8 px-3.5 py-4 md:px-8 md:py-7 max-w-5xl w-full mx-auto">
        {children}
      </main>

      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-20 bg-white border-t-2 border-slate-900 flex justify-around py-1.5 px-1"
        aria-label="Bottom Navigation"
      >
        {NAV_ITEMS.map(({ id, labelKey, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => setActiveTab(id)}
              className={`flex flex-col items-center gap-0.5 px-1.5 py-1 rounded-xl text-[10px] font-bold transition ${
                active
                  ? 'bg-amber-300 text-slate-950 border-2 border-slate-900 shadow-[2px_2px_0_#0f172a]'
                  : 'text-slate-600 border-2 border-transparent'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t(labelKey)}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
