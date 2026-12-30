import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Eye, EyeOff, ShieldCheck, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { createSTTProvider, createTTSProvider } from '../providers/registry';
import type { STTProviderId, TTSProviderId, UILocale } from '../types/domain';

export function SettingsView() {
  const { t } = useTranslation();
  const { settings, updateSettings, keys, updateKeys, wipeKeys, toggleSessionOnly } = useApp();
  const [showKeys, setShowKeys] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);

  const inputType = showKeys ? 'text' : 'password';

  const handleTest = async () => {
    setTesting(true);
    setStatusMessage(null);
    try {
      const tts = createTTSProvider(settings.ttsProvider, keys);
      const stt = createSTTProvider(settings.sttProvider, keys);
      const checks: Array<{ label: string; run: () => Promise<void> }> = [];
      if (tts.testConnection) checks.push({ label: 'TTS', run: () => tts.testConnection!() });
      if (stt.testConnection) checks.push({ label: 'STT', run: () => stt.testConnection!() });
      if (checks.length === 0) {
        setStatusMessage('Browser Native mode requires no API connection.');
        return;
      }
      const results = await Promise.allSettled(checks.map((c) => c.run()));
      if (results.every((r) => r.status === 'fulfilled')) {
        setStatusMessage(
          checks.length > 1 ? 'Connection succeeded (TTS & STT).' : 'Connection succeeded.'
        );
      } else {
        const summary = checks
          .map((c, idx) => {
            const res = results[idx];
            if (res.status === 'fulfilled') return `${c.label}: OK`;
            return `${c.label}: ${res.reason instanceof Error ? res.reason.message : 'Connection failed.'}`;
          })
          .join(' · ');
        setStatusMessage(summary);
      }
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Connection failed.');
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl font-bold text-slate-900">{t('settingsTitle')}</h1>

      <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
        <h2 className="font-semibold text-slate-800">{t('settingsLanguage')}</h2>
        <div className="flex gap-2">
          {([
            ['th', 'ไทย'],
            ['en', 'English']
          ] as Array<[UILocale, string]>).map(([locale, label]) => (
            <button
              key={locale}
              type="button"
              onClick={() => updateSettings({ uiLocale: locale })}
              className={`px-4 py-2 rounded-xl text-sm font-medium ${
                settings.uiLocale === locale
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <label className="block space-y-1 text-sm">
          <span className="font-semibold text-slate-800">{t('settingsTtsProvider')}</span>
          <select
            value={settings.ttsProvider}
            onChange={(e) => updateSettings({ ttsProvider: e.target.value as TTSProviderId })}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
          >
            <option value="browser-native">{t('providerBrowserNative')}</option>
            <option value="openai-tts">{t('providerOpenaiTts')}</option>
            <option value="azure-tts">{t('providerAzureTts')}</option>
          </select>
        </label>

        <label className="block space-y-1 text-sm">
          <span className="font-semibold text-slate-800">{t('settingsSttProvider')}</span>
          <select
            value={settings.sttProvider}
            onChange={(e) => updateSettings({ sttProvider: e.target.value as STTProviderId })}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
          >
            <option value="browser-native">{t('providerBrowserNative')}</option>
            <option value="azure-assessment">{t('providerAzureAssessment')}</option>
            <option value="openai-whisper">{t('providerOpenaiWhisper')}</option>
            <option value="gemini-audio">{t('providerGeminiAudio')}</option>
          </select>
        </label>
      </section>

      <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="font-semibold text-slate-800">{t('settingsByokTitle')}</h2>
            <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>{t('settingsByokNotice')}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowKeys((prev) => !prev)}
            className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
            aria-label="Toggle key visibility"
          >
            {showKeys ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>

        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={settings.sessionOnlyKeys}
            onChange={(e) => toggleSessionOnly(e.target.checked)}
          />
          <span>{t('settingsSessionOnly')}</span>
        </label>

        <div className="space-y-3 text-sm">
          <label className="block space-y-1">
            <span className="font-medium text-slate-700">OpenAI API Key</span>
            <input
              type={inputType}
              autoComplete="off"
              value={keys.openaiApiKey}
              onChange={(e) => updateKeys({ ...keys, openaiApiKey: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono"
            />
          </label>

          <div className="grid sm:grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="font-medium text-slate-700">Azure Speech Key</span>
              <input
                type={inputType}
                autoComplete="off"
                value={keys.azureSpeechKey}
                onChange={(e) => updateKeys({ ...keys, azureSpeechKey: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-medium text-slate-700">Azure Region</span>
              <input
                type="text"
                placeholder="eastus"
                value={keys.azureSpeechRegion}
                onChange={(e) => updateKeys({ ...keys, azureSpeechRegion: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="font-medium text-slate-700">Gemini API Key</span>
            <input
              type={inputType}
              autoComplete="off"
              value={keys.geminiApiKey}
              onChange={(e) => updateKeys({ ...keys, geminiApiKey: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono"
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-2 pt-2">
          <button
            type="button"
            disabled={testing}
            onClick={() => void handleTest()}
            className="px-4 py-2 rounded-xl bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 disabled:opacity-50"
          >
            {t('settingsTestConnection')}
          </button>
          <button
            type="button"
            onClick={() => {
              wipeKeys();
              updateSettings({ ttsProvider: 'browser-native', sttProvider: 'browser-native' });
              setStatusMessage(t('settingsKeysCleared'));
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-rose-200 text-rose-700 text-sm font-medium hover:bg-rose-50"
          >
            <Trash2 className="w-4 h-4" />
            {t('settingsClearKeys')}
          </button>
        </div>

        {statusMessage && (
          <p className="text-sm rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-slate-700">
            {statusMessage}
          </p>
        )}
      </section>
    </div>
  );
}
