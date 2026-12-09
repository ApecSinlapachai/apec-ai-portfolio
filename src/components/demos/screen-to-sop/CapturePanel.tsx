"use client";

import { useEffect, useRef, useState } from "react";
import {
  Film,
  Loader2,
  Play,
  ShieldCheck,
  Square,
  Upload,
  Video,
} from "lucide-react";

import { extractKeyframesFromVideo } from "@/lib/demos/sop/keyframe-extractor";
import type {
  AutomationMode,
  ExtractedKeyframe,
  SampleWorkflowSummary,
} from "@/lib/demos/sop/types";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { translations } from "@/lib/i18n/translations";

export type CaptureTab = "samples" | "capture";

interface CapturePanelProps {
  activeTab: CaptureTab;
  samples: SampleWorkflowSummary[];
  samplesLoading: boolean;
  isRunning: boolean;
  onRunSample: (sampleId: string, targetMode: AutomationMode | null) => void;
  onRunKeyframes: (
    keyframes: ExtractedKeyframe[],
    targetMode: AutomationMode | null
  ) => void;
  onKeyframeCountChange?: (count: number) => void;
}

export function CapturePanel({
  activeTab,
  samples,
  samplesLoading,
  isRunning,
  onRunSample,
  onRunKeyframes,
  onKeyframeCountChange,
}: CapturePanelProps) {
  const { lang } = useLanguage();
  const t = translations[lang].screenToSop;

  const [selectedSampleId, setSelectedSampleId] = useState<string | null>(null);
  const [targetMode, setTargetMode] = useState<AutomationMode | "auto">("auto");

  // Capture / Upload state (preserved across tab switches)
  const [isRecording, setIsRecording] = useState(false);
  const [extractingPct, setExtractingPct] = useState<number | null>(null);
  const [keyframes, setKeyframes] = useState<ExtractedKeyframe[]>([]);
  const [clipMeta, setClipMeta] = useState<{
    durationSec: number;
    totalBytes: number;
  } | null>(null);
  const [captureError, setCaptureError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const mountedRef = useRef(true);

  // Auto-select first sample once loaded (selection only — never auto-runs)
  useEffect(() => {
    if (!selectedSampleId && samples.length > 0) {
      setSelectedSampleId(samples[0].sample_id);
    }
  }, [samples, selectedSampleId]);

  useEffect(() => {
    onKeyframeCountChange?.(keyframes.length);
  }, [keyframes.length, onKeyframeCountChange]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      const recorder = recorderRef.current;
      if (recorder) {
        recorder.ondataavailable = null;
        recorder.onstop = null;
        if (recorder.state !== "inactive") {
          try {
            recorder.stop();
          } catch {
            // Ignore teardown race when stream is already ended
          }
        }
        recorderRef.current = null;
      }
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, []);

  async function processVideoBlob(blob: Blob) {
    if (!mountedRef.current) return;
    setCaptureError(null);
    setExtractingPct(1);
    try {
      const summary = await extractKeyframesFromVideo(blob, (pct) => {
        if (mountedRef.current) setExtractingPct(pct);
      });
      if (!mountedRef.current) return;
      setKeyframes(summary.keyframes);
      setClipMeta({
        durationSec: summary.durationSec,
        totalBytes: summary.totalBytes,
      });
    } catch (err) {
      if (!mountedRef.current) return;
      setCaptureError(
        err instanceof Error ? err.message : "Failed to extract keyframes."
      );
    } finally {
      if (mountedRef.current) setExtractingPct(null);
    }
  }

  async function handleStartRecording() {
    setCaptureError(null);
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getDisplayMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      setCaptureError(t.screenCaptureUnsupported);
      return;
    }

    let stream: MediaStream | null = null;
    try {
      stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: 15 },
        audio: false,
      });
      streamRef.current = stream;
      chunksRef.current = [];

      const preferredTypes = [
        "video/webm;codecs=vp9",
        "video/webm;codecs=vp8",
        "video/webm",
        "video/mp4",
      ];
      const supportedMimeType =
        typeof MediaRecorder.isTypeSupported === "function"
          ? preferredTypes.find((type) => MediaRecorder.isTypeSupported(type))
          : undefined;

      const recorder = supportedMimeType
        ? new MediaRecorder(stream, { mimeType: supportedMimeType })
        : new MediaRecorder(stream);
      recorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        stream?.getTracks().forEach((track) => track.stop());
        if (streamRef.current === stream) {
          streamRef.current = null;
        }
        if (recorderRef.current === recorder) {
          recorderRef.current = null;
        }
        if (!mountedRef.current) return;
        setIsRecording(false);
        const blobType = supportedMimeType || recorder.mimeType || "video/webm";
        const blob = new Blob(chunksRef.current, { type: blobType });
        if (blob.size > 0) {
          void processVideoBlob(blob);
        }
      };

      stream.getVideoTracks()[0]?.addEventListener("ended", () => {
        if (recorder.state !== "inactive") recorder.stop();
      });

      recorder.start();
      if (mountedRef.current) setIsRecording(true);
    } catch (err) {
      stream?.getTracks().forEach((track) => track.stop());
      if (streamRef.current === stream) {
        streamRef.current = null;
      }
      if (!mountedRef.current) return;
      const isUnsupported =
        err instanceof DOMException && err.name === "NotSupportedError";
      setCaptureError(
        isUnsupported ? t.screenCaptureUnsupported : t.screenCaptureCancelled
      );
    }
  }

  function handleStopRecording() {
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
  }

  function handleFileChange(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    void processVideoBlob(file);
  }

  const resolvedMode: AutomationMode | null =
    targetMode === "auto" ? null : targetMode;

  const canRun =
    !isRunning &&
    extractingPct === null &&
    (activeTab === "samples"
      ? Boolean(selectedSampleId)
      : keyframes.length > 0);

  function handleRunClick() {
    if (!canRun) return;
    if (activeTab === "samples" && selectedSampleId) {
      onRunSample(selectedSampleId, resolvedMode);
    } else if (activeTab === "capture" && keyframes.length > 0) {
      onRunKeyframes(keyframes, resolvedMode);
    }
  }

  return (
    <section
      aria-label={t.captureTitle}
      className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
    >
      {/* Header Row: Section Title + Target Automation Mode */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-[var(--foreground)] sm:text-base">
            {activeTab === "samples" ? t.samplesHeading : t.captureHeading}
          </h2>
          <p className="mt-0.5 text-xs text-[var(--muted)]">
            {activeTab === "samples" ? t.samplesSubtitle : t.captureSubtitle}
          </p>
        </div>

        {/* Automation Target Selector */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[var(--muted)]">
            {t.targetModeLabel}:
          </span>
          <div
            role="group"
            aria-label={t.targetModeLabel}
            className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--background)] p-0.5 font-mono text-[11px]"
          >
            {(
              [
                { id: "auto", label: t.modeAuto },
                { id: "playwright_python", label: "Playwright Python" },
                { id: "n8n_json", label: "n8n JSON" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={targetMode === opt.id}
                onClick={() => setTargetMode(opt.id)}
                className={`cursor-pointer rounded-md px-2.5 py-1 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 ${
                  targetMode === opt.id
                    ? "bg-violet-500/15 text-[var(--accent-violet)]"
                    : "text-[var(--muted)] hover:text-[var(--foreground)]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {activeTab === "samples" ? (
        <div className="mt-4">
          {samplesLoading ? (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="h-28 animate-pulse rounded-xl border border-[var(--border)] bg-[var(--background)]"
                />
              ))}
            </div>
          ) : samples.length === 0 ? (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-4 text-xs text-[var(--muted)]">
              {t.samplesEmpty}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {samples.map((sample) => {
                const selected = sample.sample_id === selectedSampleId;
                return (
                  <button
                    key={sample.sample_id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setSelectedSampleId(sample.sample_id)}
                    className={`flex cursor-pointer flex-col justify-between rounded-xl border p-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 ${
                      selected
                        ? "border-violet-500/70 bg-violet-500/10 shadow-sm shadow-violet-500/10"
                        : "border-[var(--border)] bg-[var(--background)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded border border-[var(--border)] bg-[var(--surface)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--muted)]">
                          {sample.category}
                        </span>
                        <span className="font-mono text-[10px] text-[var(--accent-violet)] tabular-nums">
                          {sample.keyframe_count} {t.framesUnit} ·{" "}
                          {sample.duration_sec}s
                        </span>
                      </div>
                      <h3 className="mt-2 text-xs font-semibold text-[var(--foreground)] sm:text-sm">
                        {sample.title}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--muted)]">
                        {sample.description}
                      </p>
                    </div>
                    <div className="mt-2.5 flex items-center justify-between border-t border-[var(--border)]/70 pt-2 font-mono text-[10px] text-[var(--muted)]">
                      <span>{sample.recommended_automation_mode}</span>
                      {selected && (
                        <span className="font-semibold text-[var(--accent-violet)]">
                          {t.selectedBadge}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--background)] p-4">
            <div className="flex flex-wrap items-center gap-2.5">
              {!isRecording ? (
                <button
                  type="button"
                  onClick={handleStartRecording}
                  disabled={isRunning || extractingPct !== null}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-violet-500/40 bg-violet-500/10 px-3 py-2 text-xs font-semibold text-[var(--accent-violet)] transition-colors hover:bg-violet-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Video className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.recordScreenBtn}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleStopRecording}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-rose-500/50 bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
                >
                  <Square className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.stopRecordingBtn}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isRunning || extractingPct !== null || isRecording}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-xs font-medium text-[var(--foreground)] transition-colors hover:border-violet-500/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.uploadVideoBtn}</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="video/mp4,video/webm,video/quicktime"
                className="hidden"
                onChange={(e) => {
                  handleFileChange(e.target.files);
                  e.currentTarget.value = "";
                }}
              />
            </div>

            <p className="mt-2.5 text-xs text-[var(--muted)]">
              {t.captureDropHint}
            </p>
          </div>

          {extractingPct !== null && (
            <div className="flex items-center gap-2 text-xs text-[var(--accent-violet)]">
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              <span>
                {t.extractingKeyframes} ({extractingPct}%)
              </span>
            </div>
          )}

          {captureError && (
            <p role="alert" className="text-xs text-rose-400">
              {captureError}
            </p>
          )}

          {keyframes.length > 0 && clipMeta && (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-[var(--foreground)]">
                  <Film
                    className="h-3.5 w-3.5 text-[var(--accent-violet)]"
                    aria-hidden="true"
                  />
                  {keyframes.length} {t.keyframesUnit} · {clipMeta.durationSec}s
                </span>
                <span className="font-mono text-[11px] text-[var(--muted)] tabular-nums">
                  {(clipMeta.totalBytes / 1024).toFixed(0)} {t.kbTotalUnit}
                </span>
              </div>
              <div className="mt-2.5 flex gap-2 overflow-x-auto pb-1">
                {keyframes.map((kf, idx) => (
                  <div
                    key={`${kf.timestamp_sec}-${idx}`}
                    className="w-24 shrink-0 overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={kf.previewUrl}
                      alt={`Keyframe ${idx + 1} at ${kf.timestamp_sec}s`}
                      className="h-14 w-full object-cover"
                    />
                    <div className="px-1.5 py-0.5 font-mono text-[10px] text-[var(--muted)] tabular-nums">
                      {kf.timestamp_sec}s
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Explicit Run Pipeline Trigger (never auto-runs on sample click) */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
        <div className="flex items-center gap-1.5 text-xs text-[var(--muted)]">
          <ShieldCheck
            className="h-4 w-4 shrink-0 text-emerald-400"
            aria-hidden="true"
          />
          <span>{t.privacyFooter}</span>
        </div>
        <button
          type="button"
          onClick={handleRunClick}
          disabled={!canRun}
          className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-violet-600/20 transition-colors hover:bg-violet-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
        >
          {isRunning ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>{t.runningPipelineBtn}</span>
            </>
          ) : (
            <>
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>{t.runPipelineBtn}</span>
            </>
          )}
        </button>
      </div>
    </section>
  );
}
