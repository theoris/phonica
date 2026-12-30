import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Mic,
  Play,
  Square,
  Volume2
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getBuiltInLessonsByLevel, resolveLocalizedText } from '../content';
import { db, recordAttempt } from '../db/database';
import { AudioRecorderService } from '../providers/audioRecorder';
import { isSpeechRecognitionSupported } from '../providers/browserNativeStt';
import { createSTTProvider, createTTSProvider } from '../providers/registry';
import { ProviderError } from '../providers/errors';
import type {
  AssessmentResult,
  ListeningSubMode,
  PracticeMode,
  PronunciationSubMode
} from '../types/domain';
import { ControlBar } from './ControlBar';
import { ListeningPanel } from './ListeningPanel';
import { PronunciationFeedback } from './PronunciationFeedback';
import { WaveformCanvas } from './WaveformCanvas';

export function PracticeRoom() {
  const { t } = useTranslation();
  const {
    settings,
    updateSettings,
    updateScaffolds,
    keys,
    sessionItems,
    sessionMode,
    sessionIndex,
    setSessionIndex,
    bumpDbRevision
  } = useApp();

  const items = sessionItems.length > 0 ? sessionItems : getBuiltInLessonsByLevel(settings.activeLevel);
  const current = items[Math.min(sessionIndex, Math.max(0, items.length - 1))];

  const [mode, setMode] = useState<PracticeMode>(sessionMode);
  const [listenSubMode, setListenSubMode] = useState<ListeningSubMode>('dictation');
  const [pronSubMode, setPronSubMode] = useState<PronunciationSubMode>('drill');
  const [isPlaying, setIsPlaying] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isLooping, setIsLooping] = useState(false);
  const [userAudioUrl, setUserAudioUrl] = useState<string | null>(null);
  const [userPeaks, setUserPeaks] = useState<number[]>([]);
  const [assessment, setAssessment] = useState<AssessmentResult | null>(null);
  const [errorBanner, setErrorBanner] = useState<{ message: string; isByok: boolean } | null>(null);
  const [micError, setMicError] = useState(false);

  const recorderRef = useRef(new AudioRecorderService());
  const loopTimerRef = useRef<number | null>(null);

  const ttsProvider = useMemo(
    () => createTTSProvider(settings.ttsProvider, keys),
    [settings.ttsProvider, keys]
  );
  const sttProvider = useMemo(
    () => createSTTProvider(settings.sttProvider, keys),
    [settings.sttProvider, keys]
  );

  const browserSttMissing =
    settings.sttProvider === 'browser-native' && !isSpeechRecognitionSupported();
  const useSelfAssessment =
    browserSttMissing || !sttProvider.isAvailable();

  const currentText = current?.text ?? '';
  const refPeaks = useMemo(
    () => Array.from({ length: 40 }, (_, i) => 0.18 + Math.abs(Math.sin((i + currentText.length) * 0.42)) * 0.72),
    [currentText]
  );

  useEffect(() => {
    setMode(sessionMode);
  }, [sessionMode]);

  useEffect(() => {
    setAssessment(null);
    setUserPeaks([]);
    if (userAudioUrl) {
      URL.revokeObjectURL(userAudioUrl);
      setUserAudioUrl(null);
    }
    setIsLooping(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current?.id]);

  const handlePlayOriginal = useCallback(async () => {
    if (!current) return;
    setErrorBanner(null);
    setIsPlaying(true);
    try {
      const asset = current.mediaAssetId ? await db.mediaAssets.get(current.mediaAssetId) : undefined;
      await ttsProvider.speak({
        text: current.text,
        accent: settings.scaffolds.accent,
        speed: settings.scaffolds.speed,
        audioBlob: asset?.blob,
        startTimeSec: current.startTimeSec,
        endTimeSec: current.endTimeSec
      });
    } catch (err) {
      const isByok = settings.ttsProvider !== 'browser-native';
      setErrorBanner({
        message: err instanceof Error ? err.message : 'Playback failed',
        isByok
      });
    } finally {
      setIsPlaying(false);
    }
  }, [current, ttsProvider, settings.scaffolds.accent, settings.scaffolds.speed, settings.ttsProvider]);

  useEffect(() => {
    if (!isLooping) {
      if (loopTimerRef.current !== null) window.clearTimeout(loopTimerRef.current);
      return;
    }
    let cancelled = false;
    const run = async () => {
      await handlePlayOriginal();
      if (!cancelled) {
        loopTimerRef.current = window.setTimeout(() => {
          setSessionIndex((sessionIndex + 1) % items.length);
        }, 900);
      }
    };
    void run();
    return () => {
      cancelled = true;
      if (loopTimerRef.current !== null) window.clearTimeout(loopTimerRef.current);
    };
  }, [isLooping, current?.id, handlePlayOriginal, items.length, sessionIndex, setSessionIndex]);

  const handleToggleRecord = useCallback(async () => {
    if (!current) return;
    setErrorBanner(null);
    setMicError(false);

    if (isRecording) {
      setIsRecording(false);
      try {
        const rec = await recorderRef.current.stop();
        if (userAudioUrl) URL.revokeObjectURL(userAudioUrl);
        setUserAudioUrl(URL.createObjectURL(rec.blob));
        setUserPeaks(rec.peaks);

        await db.mediaAssets.add({
          id: `rec-${Date.now()}`,
          kind: 'user-recording',
          mimeType: rec.blob.type || 'audio/webm',
          blob: rec.blob,
          byteSize: rec.blob.size,
          relatedItemId: current.id,
          createdAt: Date.now()
        });

        if (!useSelfAssessment && settings.sttProvider !== 'browser-native') {
          const result = await sttProvider.assess({
            targetText: current.text,
            accent: settings.scaffolds.accent,
            locale: settings.uiLocale,
            audioBlob: rec.blob
          });
          setAssessment(result);
          await recordAttempt({
            itemId: current.id,
            deckId: current.deckId,
            level: current.level,
            mode,
            providerId: result.providerId,
            score: result.overallScore,
            wordStatuses: result.wordStatuses,
            timestamp: Date.now()
          });
          bumpDbRevision();
        }
      } catch (err) {
        const isByok = settings.sttProvider !== 'browser-native';
        setErrorBanner({
          message: err instanceof Error ? err.message : 'Recording/assessment failed',
          isByok
        });
      }
      return;
    }

    try {
      await recorderRef.current.start();
      setIsRecording(true);
      if (settings.sttProvider === 'browser-native' && isSpeechRecognitionSupported()) {
        void sttProvider
          .assess({
            targetText: current.text,
            accent: settings.scaffolds.accent,
            locale: settings.uiLocale
          })
          .then(async (result) => {
            setAssessment(result);
            await recordAttempt({
              itemId: current.id,
              deckId: current.deckId,
              level: current.level,
              mode,
              providerId: result.providerId,
              score: result.overallScore,
              wordStatuses: result.wordStatuses,
              timestamp: Date.now()
            });
            bumpDbRevision();
          })
          .catch(() => {
            // Fall back smoothly to self-assessment via recorded blob
          });
      }
    } catch (err) {
      if (err instanceof ProviderError && err.code === 'mic-denied') {
        setMicError(true);
      } else {
        setErrorBanner({ message: err instanceof Error ? err.message : 'Microphone unavailable', isByok: false });
      }
    }
  }, [
    current,
    isRecording,
    userAudioUrl,
    useSelfAssessment,
    settings,
    sttProvider,
    mode,
    bumpDbRevision
  ]);

  const handlePlayMyVoice = useCallback(() => {
    if (!userAudioUrl) return;
    const audio = new Audio(userAudioUrl);
    void audio.play();
  }, [userAudioUrl]);

  const handleSelfAssess = async (score: number) => {
    if (!current) return;
    await recordAttempt({
      itemId: current.id,
      deckId: current.deckId,
      level: current.level,
      mode,
      providerId: 'self-assessment',
      score,
      timestamp: Date.now()
    });
    bumpDbRevision();
    if (sessionIndex < items.length - 1) setSessionIndex(sessionIndex + 1);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (e.code === 'Space') {
        e.preventDefault();
        void handlePlayOriginal();
      } else if (e.key.toLowerCase() === 'r') {
        void handleToggleRecord();
      } else if (e.key.toLowerCase() === 'p') {
        handlePlayMyVoice();
      } else if (e.key.toLowerCase() === 'h') {
        updateScaffolds({
          translationMode: settings.scaffolds.translationMode === 'off' ? 'th' : 'off'
        });
      } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'n') {
        setSessionIndex(Math.min(items.length - 1, sessionIndex + 1));
      } else if (e.key === 'ArrowLeft') {
        setSessionIndex(Math.max(0, sessionIndex - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handlePlayOriginal,
    handleToggleRecord,
    handlePlayMyVoice,
    updateScaffolds,
    settings.scaffolds.translationMode,
    items.length,
    sessionIndex,
    setSessionIndex
  ]);

  if (!current) return null;

  const translationText = resolveLocalizedText(current.translations, settings.scaffolds.translationMode);
  const tipText = resolveLocalizedText(current.tips, settings.uiLocale);

  return (
    <div className="space-y-4">
      <ControlBar mode={mode} onModeChange={setMode} />

      {browserSttMissing && mode !== 'listening' && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 flex gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{t('selfAssessmentBanner')}</span>
        </div>
      )}

      {micError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-900">
          {t('micDeniedBanner')}
        </div>
      )}

      {errorBanner && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-900 flex flex-wrap items-center justify-between gap-2">
          <span>{errorBanner.message}</span>
          {errorBanner.isByok && (
            <button
              type="button"
              onClick={() => {
                updateSettings({ ttsProvider: 'browser-native', sttProvider: 'browser-native' });
                setErrorBanner(null);
              }}
              className="px-3 py-1 rounded-lg bg-white border border-rose-300 font-semibold hover:bg-rose-100"
            >
              {t('switchToNative')}
            </button>
          )}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 p-5 md:p-7 space-y-5 shadow-sm">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span className="font-semibold text-sky-700">
            {current.level} · {current.category}
          </span>
          <span>
            {sessionIndex + 1} / {items.length}
          </span>
        </div>

        {mode === 'combined' && (
          <div className="flex flex-wrap gap-2 text-[11px] font-medium text-slate-500">
            <span className="px-2 py-0.5 rounded-full bg-slate-100">{t('stepListen')}</span>
            <span className="px-2 py-0.5 rounded-full bg-slate-100">{t('stepNotice')}</span>
            <span className="px-2 py-0.5 rounded-full bg-slate-100">{t('stepSpeak')}</span>
            <span className="px-2 py-0.5 rounded-full bg-slate-100">{t('stepReview')}</span>
          </div>
        )}

        {mode === 'pronunciation' && (
          <div className="flex gap-1.5">
            {(['drill', 'shadowing'] as PronunciationSubMode[]).map((sm) => (
              <button
                key={sm}
                type="button"
                onClick={() => setPronSubMode(sm)}
                className={`px-3 py-1 rounded-lg text-xs font-medium ${
                  pronSubMode === sm ? 'bg-sky-600 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {sm === 'drill' ? t('subDrill') : t('subShadowing')}
              </button>
            ))}
          </div>
        )}

        <div className="text-center space-y-2 py-2">
          {settings.scaffolds.showText ? (
            <h2 className="text-xl md:text-2xl font-bold text-slate-900 leading-snug">
              {current.text}
            </h2>
          ) : (
            <div className="text-xl tracking-widest text-slate-300 font-semibold py-2">
              • • • • •
            </div>
          )}

          {settings.scaffolds.showIpa && (
            <div className="space-y-1">
              <p className="font-mono text-sm text-sky-700">{current.ipa}</p>
              {current.linkedText && (
                <p className="text-xs text-slate-500 italic">{current.linkedText}</p>
              )}
            </div>
          )}

          {translationText && (
            <p className="text-sm text-emerald-800 bg-emerald-50 inline-block px-3 py-1.5 rounded-xl mt-1">
              {translationText}
            </p>
          )}
        </div>

        {settings.scaffolds.showTips && tipText && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-900">
            {tipText}
          </div>
        )}

        {mode === 'listening' && (
          <ListeningPanel
            item={current}
            subMode={listenSubMode}
            locale={settings.uiLocale}
            onSubModeChange={setListenSubMode}
            isLooping={isLooping}
            onToggleLoop={() => setIsLooping((prev) => !prev)}
            onChecked={async (accuracy, wordStatuses) => {
              await recordAttempt({
                itemId: current.id,
                deckId: current.deckId,
                level: current.level,
                mode: 'listening',
                providerId: 'listening',
                score: accuracy,
                dictationAccuracy: accuracy,
                wordStatuses,
                timestamp: Date.now()
              });
              bumpDbRevision();
            }}
          />
        )}

        {mode !== 'listening' && (
          <div className="space-y-4">
            <div className={`grid gap-3 ${pronSubMode === 'shadowing' || userPeaks.length > 0 ? 'sm:grid-cols-2' : ''}`}>
              <WaveformCanvas peaks={refPeaks} label={t('originalWaveform')} tone="sky" />
              {(pronSubMode === 'shadowing' || userPeaks.length > 0) && (
                <WaveformCanvas peaks={userPeaks} label={t('userWaveform')} tone="emerald" />
              )}
            </div>

            <PronunciationFeedback
              result={assessment}
              isSelfAssessment={useSelfAssessment}
              onSelfAssess={handleSelfAssess}
            />
          </div>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-3 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setSessionIndex(Math.max(0, sessionIndex - 1))}
          disabled={sessionIndex === 0}
          className="p-2.5 rounded-xl border border-slate-200 text-slate-600 disabled:opacity-40"
          aria-label={t('prevItem')}
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => void handlePlayOriginal()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-sky-100 text-sky-800 text-sm font-semibold hover:bg-sky-200"
          >
            {isPlaying ? <Square className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            <span className="hidden sm:inline">{t('playOriginal')}</span>
          </button>

          {mode !== 'listening' && (
            <button
              type="button"
              onClick={() => void handleToggleRecord()}
              aria-label={isRecording ? t('stopRecord') : t('record')}
              className={`w-14 h-14 rounded-full flex items-center justify-center text-white shadow-md transition ${
                isRecording ? 'bg-rose-600 animate-pulse' : 'bg-slate-900 hover:bg-slate-800'
              }`}
            >
              {isRecording ? <Square className="w-5 h-5" /> : <Mic className="w-6 h-6" />}
            </button>
          )}

          {mode !== 'listening' && (
            <button
              type="button"
              onClick={handlePlayMyVoice}
              disabled={!userAudioUrl}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-100 text-emerald-800 text-sm font-semibold disabled:opacity-40"
            >
              <Play className="w-4 h-4" />
              <span className="hidden sm:inline">{t('playMyVoice')}</span>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setSessionIndex(Math.min(items.length - 1, sessionIndex + 1))}
          disabled={sessionIndex >= items.length - 1}
          className="p-2.5 rounded-xl border border-slate-200 text-slate-600 disabled:opacity-40"
          aria-label={t('nextItem')}
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      <p className="hidden md:block text-center text-xs text-slate-400">{t('keyboardHints')}</p>
    </div>
  );
}
