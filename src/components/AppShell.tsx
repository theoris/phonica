import type { ReactNode } from 'react';
import { BookOpen, FolderHeart, Mic, Settings, AudioWaveform } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useApp } from '../context/AppContext';
import type { ActiveTab } from '../types/domain';

const NAV_ITEMS: Array<{ id: ActiveTab; labelKey: string; icon: typeof BookOpen }> = [
  { id: 'learn', labelKey: 'navLearn', icon: BookOpen },
  { id: 'practice', labelKey: 'navPractice', icon: Mic },
  { id: 'library', labelKey: 'navLibrary', icon: FolderHeart },
  { id: 'settings', labelKey: 'navSettings', icon: Settings }
];

export function AppShell({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const { activeTab, setActiveTab } = useApp();

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50 text-slate-900">
      <aside className="hidden md:flex md:flex-col md:w-64 md:shrink-0 bg-slate-900 text-white p-5 gap-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-500/20 text-sky-400 flex items-center justify-center">
            <AudioWaveform className="w-6 h-6" />
          </div>
          <div>
            <div className="font-bold text-lg leading-tight">{t('appName')}</div>
            <div className="text-xs text-slate-400">CEFR A1–C1</div>
          </div>
        </div>

        <nav className="flex flex-col gap-1.5" aria-label="Primary">
          {NAV_ITEMS.map(({ id, labelKey, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                  active ? 'bg-sky-500 text-white shadow-sm' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{t(labelKey)}</span>
              </button>
            );
          })}
        </nav>

        <div className="mt-auto text-xs text-slate-400 border-t border-slate-800 pt-4">
          {t('appTagline')}
        </div>
      </aside>

      <header className="md:hidden sticky top-0 z-20 flex items-center justify-between px-4 py-3 bg-slate-900 text-white shadow-sm">
        <div className="flex items-center gap-2">
          <AudioWaveform className="w-5 h-5 text-sky-400" />
          <span className="font-bold tracking-tight">{t('appName')}</span>
        </div>
        <span className="text-xs text-slate-400">Local-First PWA</span>
      </header>

      <main className="flex-1 min-w-0 pb-20 md:pb-8 px-4 py-5 md:px-8 md:py-7 max-w-5xl w-full mx-auto">
        {children}
      </main>

      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-20 bg-white border-t border-slate-200 flex justify-around py-2 px-1"
        aria-label="Bottom Navigation"
      >
        {NAV_ITEMS.map(({ id, labelKey, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`flex flex-col items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium ${
                active ? 'text-sky-600' : 'text-slate-500'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{t(labelKey)}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
