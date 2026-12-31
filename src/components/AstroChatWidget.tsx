import { useConversation, ConversationProvider, useScribe, CommitStrategy } from "@elevenlabs/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import {MessageCircle,Mic,MicOff,X,Send,Sparkles,Maximize2,Minimize2,MapPin,Phone,Video,Volume2,VolumeX,Captions,CaptionsOff,CalendarHeart,ArrowLeft} from "lucide-react";
import { useSimliAvatar } from "@/hooks/use-simli-avatar";
import { LIVE_AVATAR_ENABLED } from "@/lib/avatar-access";
import { MaggieAvatar } from "./MaggieAvatar";
import { CAPTION_MAX_HOLD_MS, avatarWarningDelayMs, maggieStatus, shouldHoldCaption } from "@/lib/avatar-audio";
import { useMaggieImages } from "@/lib/maggie-images";
import { buildAgentKnowledge, FIRST_MESSAGE_TEXT, FIRST_MESSAGE_VOICE } from "@/agents/knowledge";

/** How long the browser's microphone question may go unanswered before we explain it. */
const MIC_PROMPT_NOTICE_MS = 6_000;

const AGENT_ID = "agent_0001kygbk76rfwxrf6bef7z6xf1t";

/** Keeps the ElevenLabs agent in sync with the app's live pricing & offerings. */
function sessionOverrides(firstMessage: string) {
  return {
    agent: {
      prompt: { prompt: buildAgentKnowledge() },
      firstMessage,
    },
  };
}

type ChatMsg = { role: "agent" | "user"; text: string; id: string };

/** One-tap questions that get a visitor to a price or a booking quickly. */
const QUICK_REPLIES = [
  { label: "Get my price", text: "I'd like a price for cleaning my home." },
  { label: "Airbnb turnovers", text: "Tell me about your Airbnb turnover cleaning and pricing." },
  { label: "Founding offer", text: "What is the founding offer?" },
  { label: "Book a visit", text: "I'd like to book a visit." },
] as const;

type WidgetProps = {
  initialOpen?: boolean;
  /** Open straight into the full window (phones). */
  initialExpanded?: boolean;
  /** "page" is the dedicated /talk page: always full window, no bubble, no close. */
  variant?: "floating" | "page";
};

export function AstroChatWidget({ initialOpen = false, initialExpanded = false, variant = "floating" }: WidgetProps) {
  return (
    <ConversationProvider>
      <AstroChatWidgetInner initialOpen={initialOpen || variant === "page"} initialExpanded={initialExpanded || variant === "page"} variant={variant} />
    </ConversationProvider>
  );
}

function AstroChatWidgetInner({ initialOpen, initialExpanded, variant }: Required<WidgetProps>) {
  const maggie = useMaggieImages();
  const isPage = variant === "page";
  const [open, setOpen] = useState(initialOpen);
  const [expanded, setExpanded] = useState(initialExpanded);
  /** The part of the screen actually visible, so controls stay above a phone keyboard. */
  const [viewport, setViewport] = useState<{ height: number; top: number } | null>(null);
  const [showNudge, setShowNudge] = useState(false);
  const [nudgeDismissed, setNudgeDismissed] = useState(initialOpen);
  const [messages, setMessages] = useState<ChatMsg[]>(
    initialOpen
      ? [
          {
            role: "agent",
            text: FIRST_MESSAGE_TEXT,
            id: "welcome",
          },
        ]
      : [],
  );
  const [input, setInput] = useState("");
  const [mode, setMode] = useState<"idle" | "voice" | "text">("idle");
  const [switching, setSwitching] = useState(false);
  const [avatarLoading, setAvatarLoading] = useState(false);
  /** The browser has not answered the microphone request yet. */
  const [micWaiting, setMicWaiting] = useState(false);
  /** Video could not start; the conversation carries on by voice. */
  const [videoNotice, setVideoNotice] = useState(false);
  /** Bumped on every start and cancel so an abandoned start can tell it is stale. */
  const startAttemptRef = useRef(0);
  const startingRef = useRef(false);
  const micTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const messagesRef = useRef<ChatMsg[]>([]);
  const [liveHeard, setLiveHeard] = useState("");
  /** Messages typed before the session finished connecting; flushed on connect. */
  const pendingRef = useRef<string[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  /** What Miya is saying on video right now, shown over her picture. */
  const [caption, setCaption] = useState("");
  const [captionsOn, setCaptionsOn] = useState(true);
  /** Captions waiting for the avatar to start saying them. */
  const heldCaptionsRef = useRef<{ text: string; timer: ReturnType<typeof setTimeout> }[]>([]);
  const [videoEndingSoon, setVideoEndingSoon] = useState(false);
  /** Video was on earlier in this conversation and dropped. */
  const [hadVideo, setHadVideo] = useState(false);
  /** The last attempt to turn video on failed; stop offering it. */
  const [videoUnavailable, setVideoUnavailable] = useState(false);
  /** A restarted session still owes the agent the conversation so far. */
  const resumePendingRef = useRef(false);

  const releaseCaption = (text: string) => {
    pushAgent(text);
    setCaption(text);
  };
  const releaseHeldCaptions = () => {
    const held = heldCaptionsRef.current;
    heldCaptionsRef.current = [];
    for (const h of held) {
      clearTimeout(h.timer);
      releaseCaption(h.text);
    }
  };
  const dropHeldCaptions = () => {
    for (const h of heldCaptionsRef.current) clearTimeout(h.timer);
    heldCaptionsRef.current = [];
  };

  const avatar = useSimliAvatar({
    onEnded: () => {
      // Avatar session ended on its own (time limit, network): keep talking by voice.
      releaseHeldCaptions();
      applyVoiceVolume();
    },
    onSpeakingChange: (speaking) => {
      if (speaking) releaseHeldCaptions();
    },
  });

  const conversation = useConversation({
    onAudio: (base64Audio: string) => {
      avatar.sendAudio(base64Audio);
    },
    onInterruption: () => {
      avatar.clear();
    },
    onConnect: () => {
      applyVoiceVolume();
      if (resumePendingRef.current) {
        resumePendingRef.current = false;
        sendTranscriptContext();
      }
    },
    onDisconnect: () => {},
    onMessage: (msg: any) => {
      if (!msg) return;
      const text =
        msg.message ??
        msg?.agent_response_event?.agent_response ??
        msg?.user_transcription_event?.user_transcript ??
        (typeof msg === "string" ? msg : "");
      if (!text) return;
      const source = msg.source ?? (msg.type === "user_transcript" ? "user" : "ai");
      if (source === "user") {
        setLiveHeard("");
        pushUser(text);
      } else if (shouldHoldCaption({ avatarRoutesVoice: avatar.routesVoice(), avatarSpeaking: avatar.isSpeaking(), heldMs: 0 })) {
        // Show the words when the avatar says them, not before.
        const held = {
          text,
          timer: setTimeout(() => {
            heldCaptionsRef.current = heldCaptionsRef.current.filter((h) => h !== held);
            releaseCaption(text);
          }, CAPTION_MAX_HOLD_MS),
        };
        heldCaptionsRef.current.push(held);
      } else if (avatar.routesVoice()) releaseCaption(text);
      else pushAgent(text);
    },
    onError: (e: any) => {
      console.error("Astro Maids chat error", e);
      pushAgent("Sorry — I had trouble connecting. Please try again or call (214) 978-6445.");
    },
  });

  /** Live "what Miya is hearing" partials, streamed from ElevenLabs Scribe. */
  const scribe = useScribe({
    modelId: "scribe_v2_realtime",
    commitStrategy: CommitStrategy.VAD,
    microphone: { echoCancellation: true, noiseSuppression: true },
    onPartialTranscript: (d) => setLiveHeard(d.text ?? ""),
    onCommittedTranscript: () => setLiveHeard(""),
    onError: (e) => console.error("Live transcription error", e),
  });

  const startLiveTranscription = useCallback(async () => {
    try {
      const res = await fetch("/api/public/elevenlabs/scribe-token", { method: "POST" });
      if (!res.ok) return; // live captions are a nice-to-have; voice still works
      const { token } = (await res.json()) as { token?: string };
      if (!token) return;
      await scribe.connect({ token });
    } catch (e) {
      console.error("Live transcription unavailable", e);
    }
  }, [scribe]);

  const stopLiveTranscription = useCallback(() => {
    setLiveHeard("");
    try {
      scribe.disconnect();
    } catch (e) {
      console.error(e);
    }
  }, [scribe]);

  const pushAgent = (text: string) =>
    setMessages((m) =>
      // Skip a repeat of the welcome line the agent replays when a session opens.
      m.some((existing) => existing.role === "agent" && existing.text === text)
        ? m
        : [...m, { role: "agent", text, id: crypto.randomUUID() }],
    );
  const pushUser = (text: string) =>
    setMessages((m) => [...m, { role: "user", text, id: crypto.randomUUID() }]);

  // Proactive nudge after 6s if not opened
  useEffect(() => {
    if (open || nudgeDismissed) return;
    const t = setTimeout(() => setShowNudge(true), 6000);
    return () => clearTimeout(t);
  }, [open, nudgeDismissed]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  // Fullscreen: lock page scroll, Escape to exit, move focus into the dialog
  useEffect(() => {
    if (!expanded) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isPage) setExpanded(false);
    };
    const vv = window.visualViewport;
    const onViewport = () => {
      if (vv) setViewport({ height: vv.height, top: vv.offsetTop });
    };
    onViewport();
    vv?.addEventListener("resize", onViewport);
    vv?.addEventListener("scroll", onViewport);
    document.addEventListener("keydown", onKey);
    overlayRef.current?.focus();
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
      vv?.removeEventListener("resize", onViewport);
      vv?.removeEventListener("scroll", onViewport);
      setViewport(null);
    };
  }, [expanded, isPage]);

  const closeWidget = () => {
    // Closing the chat ends a live video conversation so it doesn't keep running unseen.
    if (avatar.phase !== "off") void stopVoice();
    setExpanded(false);
    setOpen(false);
    requestAnimationFrame(() => launcherRef.current?.focus());
  };

  const openWidget = () => {
    setOpen(true);
    setShowNudge(false);
    if (messages.length === 0) {
      pushAgent(FIRST_MESSAGE_TEXT);
    }
  };

  /** Sends the running transcript so a re-started session keeps full context. */
  const sendTranscriptContext = useCallback(() => {
    const history = messagesRef.current
      .slice(-12)
      .map((m) => `${m.role === "user" ? "Customer" : "Miya"}: ${m.text}`)
      .join("\n");
    if (!history) return;
    try {
      (conversation as any).sendContextualUpdate?.(
        `The customer just switched how they're talking with you. Continue the same conversation seamlessly — do not restart or re-greet. Conversation so far:\n${history}`,
      );
    } catch (e) {
      console.error(e);
    }
  }, [conversation]);

  /**
   * While the avatar carries Miya's voice, the direct copy is silent so she is
   * never heard twice. Safe to call at any time: it does nothing with no session.
   */
  const applyVoiceVolume = () => {
    try {
      conversation.setVolume({ volume: avatar.routesVoice() ? 0 : 1 });
    } catch {
      // no conversation yet; onConnect applies it
    }
  };

  /** Abandons a start that is still waiting (on the microphone or the video). */
  const cancelStart = () => {
    startAttemptRef.current++;
    startingRef.current = false;
    clearTimeout(micTimerRef.current);
    setMicWaiting(false);
    setAvatarLoading(false);
  };

  const startVoice = useCallback(async (resume = false) => {
    if (startingRef.current) return; // one start at a time, however often the button is pressed
    startingRef.current = true;
    const attempt = ++startAttemptRef.current;
    const stale = () => attempt !== startAttemptRef.current;
    // Show "Connecting…" at once, before the browser is asked for anything.
    setAvatarLoading(true);
    setMicWaiting(false);
    setVideoNotice(false);
    setHadVideo(false);
    setVideoUnavailable(false);
    // Miya's face starts connecting straight away, alongside the microphone request.
    const avatarReady = LIVE_AVATAR_ENABLED ? avatar.start({ buffer: true }) : Promise.resolve(false);
    clearTimeout(micTimerRef.current);
    micTimerRef.current = setTimeout(() => {
      if (!stale()) setMicWaiting(true);
    }, MIC_PROMPT_NOTICE_MS);
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("This browser has no microphone support");
      const probe = await navigator.mediaDevices.getUserMedia({ audio: true });
      // Only the permission was needed; the conversation opens its own microphone.
      probe.getTracks().forEach((t) => t.stop());
    } catch (e) {
      console.error(e);
      if (stale()) return;
      cancelStart();
      avatar.stop();
      pushAgent("I need microphone access to chat by voice. You can also type below!");
      await startText(resume);
      return;
    }
    clearTimeout(micTimerRef.current);
    if (stale()) return;
    setMicWaiting(false);
    try {
      resumePendingRef.current = resume;
      conversation.startSession({
        agentId: AGENT_ID,
        // The avatar needs Miya's raw audio, which only the WebSocket link exposes.
        connectionType: "websocket",
        overrides: sessionOverrides(resume ? " " : FIRST_MESSAGE_VOICE),
      } as any);
      setMode("voice");
      window.__lovableEvents?.track?.("project.miya_voice_started", { surface: variant });
      void startLiveTranscription();
      const withAvatar = await avatarReady;
      if (stale()) return;
      setAvatarLoading(false);
      // If the avatar couldn't load, carry on with voice only and say so.
      applyVoiceVolume();
      if (withAvatar) setHadVideo(true);
      else {
        releaseHeldCaptions();
        if (LIVE_AVATAR_ENABLED) setVideoNotice(true);
      }
    } catch (e) {
      console.error(e);
      setAvatarLoading(false);
      avatar.stop();
      pushAgent("I couldn't start the conversation. Please try again, or type below!");
    } finally {
      if (!stale()) startingRef.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversation, startLiveTranscription, avatar, variant]);

  /** Turns Miya's video back on mid-conversation; her voice carries on meanwhile. */
  const resumeVideo = useCallback(async () => {
    setAvatarLoading(true);
    const ok = await avatar.start({ buffer: false });
    setAvatarLoading(false);
    applyVoiceVolume();
    setVideoNotice(!ok);
    if (ok) setHadVideo(true);
    else setVideoUnavailable(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [avatar]);

  const stopAvatar = useCallback(() => {
    cancelStart();
    setVideoNotice(false);
    dropHeldCaptions();
    setCaption("");
    setAvatarLoading(false);
    avatar.stop();
  }, [avatar]);

  const stopVoice = useCallback(async () => {
    stopLiveTranscription();
    stopAvatar();
    await conversation.endSession();
    setMode("idle");
  }, [conversation, stopLiveTranscription, stopAvatar]);

  const startText = useCallback(async (resume = false) => {
    try {
      resumePendingRef.current = resume;
      conversation.startSession({
        agentId: AGENT_ID,
        // Text chat has no audio, so a WebSocket connects faster and avoids
        // WebRTC peer-connection failures on restrictive networks.
        connectionType: "websocket",
        textOnly: true,
        // The widget already shows the welcome line, so don't let the agent
        // repeat it when the session opens.
        overrides: sessionOverrides(resume || messagesRef.current.length > 0 ? " " : FIRST_MESSAGE_TEXT),
      } as any);
      setMode("text");
      if (!resume) window.__lovableEvents?.track?.("project.miya_text_started", { surface: variant });
    } catch (e) {
      console.error(e);
      pushAgent("I couldn't start the chat. Please try again.");
    }
  }, [conversation, variant]);

  /** Seamlessly swap the live session between voice and text, keeping the transcript. */
  const switchMode = useCallback(
    async (next: "voice" | "text") => {
      if (switching || mode === next) return;
      setSwitching(true);
      try {
        const wasLive = mode !== "idle";
        if (mode === "voice") {
          stopLiveTranscription();
          stopAvatar();
        }
        if (wasLive) {
          try {
            await conversation.endSession();
          } catch (e) {
            console.error(e);
          }
        }
        if (next === "voice") await startVoice(wasLive);
        else await startText(wasLive);
      } finally {
        setSwitching(false);
      }
    },
    [conversation, mode, switching, startVoice, startText, stopLiveTranscription, stopAvatar],
  );

  const status = conversation.status;
  const isSpeaking = conversation.isSpeaking;
  const connected = status === "connected";

  /** Deliver a typed message, queueing it while the session is still connecting. */
  const deliver = useCallback(
    (text: string) => {
      if (conversation.status !== "connected") {
        pendingRef.current.push(text);
        return;
      }
      try {
        conversation.sendUserMessage(text);
      } catch (e) {
        console.error(e);
        pendingRef.current.push(text);
      }
    },
    [conversation],
  );

  // Flush anything typed before the connection was live.
  useEffect(() => {
    if (status !== "connected" || pendingRef.current.length === 0) return;
    const queued = pendingRef.current;
    pendingRef.current = [];
    for (const text of queued) {
      try {
        conversation.sendUserMessage(text);
      } catch (e) {
        console.error(e);
      }
    }
  }, [status, conversation]);

  const sendText = (preset?: string) => {
    const t = (preset ?? input).trim();
    if (!t) return;
    pushUser(t);
    if (!preset) setInput("");
    // Typing before picking Talk/Chat starts a text session automatically.
    if (mode === "idle") {
      if (startingRef.current) stopAvatar();
      pendingRef.current.push(t);
      void startText();
      return;
    }
    deliver(t);
  };

  const videoOn = avatar.phase !== "off";
  /** With video on, "speaking" follows the avatar's lips rather than the hidden direct voice. */
  const speakingNow = avatar.active ? avatar.speaking : isSpeaking && !videoOn;
  const statusLabel = maggieStatus({
    connected,
    connecting: status === "connecting" || avatar.phase === "connecting",
    speaking: speakingNow,
    voice: mode === "voice",
    lastSpeaker: messages[messages.length - 1]?.role ?? null,
  });
  const captionVisible = avatar.active && captionsOn && avatar.speaking && caption !== "";

  // Heads-up one minute before the video limit; the conversation then continues by voice.
  useEffect(() => {
    if (!avatar.active) return;
    const t = setTimeout(() => setVideoEndingSoon(true), avatarWarningDelayMs());
    return () => {
      clearTimeout(t);
      setVideoEndingSoon(false);
    };
  }, [avatar.active]);

  const stageBadges = (
    <>
      <span className="absolute left-2 top-2 rounded-full bg-brand-navy/70 px-2 py-0.5 text-[10px] font-semibold text-primary-foreground backdrop-blur">
        AI assistant · {avatar.active ? "live video" : "connecting video…"}
      </span>
      {avatar.active && (
        <button
          onClick={() => setCaptionsOn((on) => !on)}
          aria-pressed={captionsOn}
          aria-label={captionsOn ? "Turn captions off" : "Turn captions on"}
          title={captionsOn ? "Captions on" : "Captions off"}
          className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-brand-navy/70 text-primary-foreground backdrop-blur hover:bg-brand-navy"
        >
          {captionsOn ? <Captions className="h-4 w-4" /> : <CaptionsOff className="h-4 w-4" />}
        </button>
      )}
      {videoEndingSoon && (
        <span role="status" className="absolute inset-x-2 top-10 rounded-xl bg-brand-navy/80 px-3 py-1.5 text-center text-[11px] font-semibold text-primary-foreground backdrop-blur">
          Video ends in about a minute. We'll keep talking by voice.
        </span>
      )}
    </>
  );

  const renderMessages = (big: boolean) => (
    <div
      ref={scrollRef}
      className={`flex-1 overflow-y-auto bg-brand-blue/5 ${big ? "space-y-4 px-4 py-6 sm:px-8" : "space-y-3 px-3 py-4"}`}
    >
      <div className={big ? "mx-auto w-full max-w-2xl space-y-4" : "space-y-3"}>
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className={`shadow-sm ${big ? "max-w-[85%] rounded-3xl px-4 py-3 text-base leading-relaxed" : "max-w-[80%] rounded-2xl px-3 py-2 text-sm"} ${
                m.role === "user"
                  ? "bg-brand-band text-primary-foreground rounded-br-sm"
                  : "bg-card text-slate-800 rounded-bl-sm ring-1 ring-slate-100"
              }`}
            >
              {m.text}
            </div>
          </div>
        ))}
        {mode === "voice" && liveHeard && (
          <div className="flex justify-end">
            <div
              aria-live="polite"
              className={`shadow-sm ${big ? "max-w-[85%] rounded-3xl px-4 py-3 text-base" : "max-w-[80%] rounded-2xl px-3 py-2 text-sm"} rounded-br-sm border border-dashed border-primary/40 bg-brand-band/10 italic text-brand/90`}
            >
              {liveHeard}
              <span className="ml-1 inline-block animate-pulse">▍</span>
            </div>
          </div>
        )}
        {mode === "voice" && !liveHeard && scribe.isConnected && !speakingNow && (
          <p className="text-center text-[11px] text-muted-foreground">Listening… I'll show what I hear here.</p>
        )}
        {speakingNow && (
          <div className="flex justify-start">
            <div className="rounded-2xl bg-card px-3 py-2 shadow-sm ring-1 ring-slate-100">
              <div className="flex gap-1">
                <span className="h-2 w-2 animate-bounce rounded-full bg-brand-band [animation-delay:0ms]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-brand-band [animation-delay:120ms]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-brand-band [animation-delay:240ms]" />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  const renderControls = (big: boolean) => (
    <div
      className={`border-t border-slate-100 bg-card ${big ? "px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 sm:px-8" : "p-3"}`}
    >
      <div className={big ? "mx-auto w-full max-w-2xl" : ""}>
        {mode === "idle" && (
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => void startVoice()}
              disabled={avatarLoading}
              className={`disabled:opacity-70 flex items-center justify-center gap-2 rounded-full bg-accent font-bold text-primary-foreground hover:opacity-90 ${big ? "min-h-12 px-4 py-3.5 text-base" : "px-3 py-2.5 text-sm"}`}
            >
              {LIVE_AVATAR_ENABLED ? <Video className="h-4 w-4" /> : <Mic className="h-4 w-4" />} {avatarLoading ? "Connecting…" : "Talk to Miya"}
            </button>
            <button
              onClick={() => {
                if (startingRef.current) stopAvatar();
                void startText();
              }}
              className={`flex items-center justify-center gap-2 rounded-full bg-brand-band font-bold text-primary-foreground hover:opacity-90 ${big ? "min-h-12 px-4 py-3.5 text-base" : "px-3 py-2.5 text-sm"}`}
            >
              <Sparkles className="h-4 w-4" /> {big ? "Type instead" : "Chat"}
            </button>
          </div>
        )}

        {big && (
          <div className="mb-2 mt-2 flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible" aria-label="Quick questions">
            {QUICK_REPLIES.map((q) => (
              <button
                key={q.label}
                onClick={() => sendText(q.text)}
                className="min-h-11 shrink-0 rounded-full border border-primary/30 bg-primary/5 px-4 text-sm font-semibold text-primary hover:bg-primary/10"
              >
                {q.label}
              </button>
            ))}
          </div>
        )}

        {micWaiting && (
          <div role="status" className="mb-2 mt-2 rounded-2xl border border-primary/30 bg-primary/5 p-3 text-sm text-slate-800">
            <p>Allow the microphone in your browser's address bar to talk with Miya — or type instead.</p>
            <button
              onClick={() => {
                stopAvatar();
                void startVoice();
              }}
              className="mt-2 min-h-11 rounded-full bg-accent px-4 text-sm font-bold text-primary-foreground hover:opacity-90"
            >
              Try again
            </button>
          </div>
        )}

        {videoNotice && mode === "voice" && !videoOn && (
          <p role="status" className="mb-2 rounded-2xl bg-slate-100 px-3 py-2 text-center text-xs font-medium text-slate-700">
            Live video isn't available right now — we're continuing by voice.
          </p>
        )}

        {LIVE_AVATAR_ENABLED && mode === "voice" && !videoOn && !videoUnavailable && connected && (
          <button
            onClick={() => void resumeVideo()}
            disabled={avatarLoading}
            className="mb-2 flex w-full items-center justify-center gap-1.5 rounded-full border border-slate-200 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60"
          >
            <Video className="h-3.5 w-3.5" /> {hadVideo ? "Bring video back" : "Try video again"}
          </button>
        )}

        {mode !== "idle" && (
          <div className={`mb-2 flex items-center gap-2 ${big ? "[&_button]:min-h-11" : ""}`}>
            <div className="flex flex-1 rounded-full bg-slate-100 p-1">
              <button
                onClick={() => void switchMode("voice")}
                disabled={switching}
                aria-pressed={mode === "voice"}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-full py-2 text-xs font-bold transition disabled:opacity-60 ${
                  mode === "voice" ? "bg-accent text-primary-foreground shadow" : "text-muted-foreground hover:text-slate-800"
                }`}
              >
                <Mic className="h-3.5 w-3.5" /> Voice
              </button>
              <button
                onClick={() => void switchMode("text")}
                disabled={switching}
                aria-pressed={mode === "text"}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-full py-2 text-xs font-bold transition disabled:opacity-60 ${
                  mode === "text" ? "bg-brand-band text-primary-foreground shadow" : "text-muted-foreground hover:text-slate-800"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" /> Text
              </button>
            </div>
            {avatar.active && (
              <button
                onClick={avatar.toggleMuted}
                aria-pressed={avatar.muted}
                aria-label={avatar.muted ? "Unmute Miya" : "Mute Miya"}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200"
              >
                {avatar.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
            )}
            <button
              onClick={() => void stopVoice()}
              className="flex items-center justify-center gap-1.5 rounded-full bg-slate-800 px-3 py-2 text-xs font-bold text-primary-foreground hover:opacity-90"
            >
              <MicOff className="h-3.5 w-3.5" /> End
            </button>
          </div>
        )}

        <div className={`flex items-center gap-2 ${mode === "idle" ? "mt-2" : ""}`}>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendText()}
              placeholder={mode === "voice" ? (switching ? "Switching…" : "Or type to Miya…") : "Type a message…"}
              className={`flex-1 rounded-full border border-slate-200 focus:border-primary focus:outline-none ${big ? "px-5 py-3 text-base" : "px-4 py-2 text-sm"}`}
            />
            <button
              onClick={() => sendText()}
              aria-label="Send"
              className={`flex items-center justify-center rounded-full bg-brand-band text-primary-foreground hover:opacity-90 ${big ? "h-12 w-12" : "h-9 w-9"}`}
            >
              <Send className={big ? "h-5 w-5" : "h-4 w-4"} />
            </button>
        </div>

        <p className="mt-2 text-center text-[10px] text-muted-foreground">
          {big && mode === "idle" ? "Talk to Miya uses your microphone for the conversation. " : ""}Miya is an AI assistant for Astro Maids · Voice by ElevenLabs{LIVE_AVATAR_ENABLED ? " · Video by Simli" : ""}
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Elements the live avatar session plays into; the visible picture is <MaggieAvatar>. */}
      <video ref={avatar.videoRef} autoPlay playsInline muted aria-hidden="true" tabIndex={-1} className="pointer-events-none fixed left-0 top-0 h-px w-px opacity-0" />
      <audio ref={avatar.audioRef} autoPlay aria-hidden="true" />

      {/* Proactive nudge bubble */}
      {!isPage && showNudge && !open && (
        <div className="fixed bottom-24 right-5 z-50 max-w-[260px] animate-in fade-in slide-in-from-bottom-2">
          <div className="relative rounded-2xl bg-card shadow-2xl ring-1 ring-primary/10 p-4">
            <button
              aria-label="Dismiss"
              onClick={() => { setShowNudge(false); setNudgeDismissed(true); }}
              className="absolute top-2 right-2 text-muted-foreground hover:text-muted-foreground"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="flex items-start gap-3">
              <img loading="lazy" decoding="async" src={maggie.avatar} srcSet={maggie.avatarSrcSet} sizes="40px" width={40} height={40} alt="Miya, your Astro Maids neighbor" className="h-10 w-10 shrink-0 rounded-full" />
              <div>
                <p className="text-sm font-semibold text-brand">Hi, neighbor! 🤍</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  I’m Miya — talk with me by voice or type your question about pricing, Airbnb turnovers, or booking!
                </p>
                <button
                  onClick={openWidget}
                  className="mt-2 rounded-full bg-accent px-3 py-1.5 text-xs font-bold text-primary-foreground hover:opacity-90"
                >
                  Talk with Miya
                </button>
              </div>
            </div>
            <div className="absolute -bottom-2 right-8 h-4 w-4 rotate-45 bg-card ring-1 ring-primary/10" />
          </div>
        </div>
      )}

      {/* Floating button */}
      {!isPage && !open && (
        <button
          ref={launcherRef}
          onClick={openWidget}
          aria-label="Chat with Miya, your Astro Maids neighbor"
          className="fixed bottom-5 right-5 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-brand-band text-primary-foreground shadow-2xl ring-4 ring-card/60 hover:scale-105 transition-transform"
        >
          <MessageCircle className="h-6 w-6" />
          <span className="absolute -top-1 -right-1 flex h-4 w-4">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent opacity-75" />
            <span className="relative inline-flex rounded-full h-4 w-4 bg-accent" />
          </span>
        </button>
      )}

      {/* Corner chat panel */}
      {open && !expanded && (
        <div className="fixed inset-x-3 bottom-3 z-50 sm:inset-auto sm:bottom-5 sm:right-5 sm:w-[380px] animate-scale-in">
          <div className={`flex ${videoOn ? "h-[680px] max-h-[92vh]" : "h-[560px] max-h-[85vh]"} flex-col overflow-hidden rounded-3xl bg-card shadow-2xl ring-1 ring-primary/10`}>
            {/* Header */}
            <div className="flex items-center justify-between bg-gradient-to-r from-brand-navy to-brand-blue px-4 py-3 text-primary-foreground">
              <div className="flex items-center gap-2">
                <img loading="lazy" decoding="async" src={maggie.avatar} srcSet={maggie.avatarSrcSet} sizes="36px" width={36} height={36} alt="Miya" className="h-9 w-9 rounded-full" />
                <div>
                  <div className="font-display font-bold leading-tight">Miya, Astro Maids</div>
                  <div className="flex items-center gap-1.5 text-[11px] opacity-90">
                    <span className={`h-1.5 w-1.5 rounded-full ${connected ? "bg-emerald-300 animate-pulse" : "bg-card/60"}`} />
                    {statusLabel}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setExpanded(true)}
                  aria-label="Open full window"
                  title="Open full window"
                  className="flex items-center gap-1 rounded-full px-2 py-1.5 text-[11px] font-semibold hover:bg-card/15"
                >
                  <Maximize2 className="h-4 w-4" /> <span className="hidden sm:inline">Full window</span>
                </button>
                <button onClick={closeWidget} aria-label="Close chat" className="rounded-full p-1.5 hover:bg-card/15">
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {videoOn && (
              <div className="relative h-72 max-h-[38vh] shrink-0 overflow-hidden bg-brand-navy">
                <MaggieAvatar stream={avatar.stream} poster={maggie.portrait} />
                {stageBadges}
                <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-brand-navy/85 to-transparent px-3 pb-2 pt-6 text-primary-foreground">
                  {captionVisible && <p aria-live="off" className="mb-1 line-clamp-2 text-xs font-medium leading-snug">{caption}</p>}
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                    <span className={`h-1.5 w-1.5 rounded-full ${avatar.active ? "bg-emerald-300 animate-pulse" : "bg-card/60"}`} />
                    {statusLabel}
                  </div>
                </div>
              </div>
            )}
            {renderMessages(false)}
            {renderControls(false)}
          </div>
        </div>
      )}

      {/* Fullscreen immersive mode */}
      {open && expanded && (
        <div
          ref={overlayRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-label="Chat with Miya, your Astro Maids neighbor"
          style={viewport ? { height: viewport.height, top: viewport.top, bottom: "auto" } : undefined}
          className="fixed inset-0 z-[60] flex h-dvh flex-col bg-card pt-[env(safe-area-inset-top)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] outline-none animate-fade-in landscape:flex-row md:flex-row"
        >
          {/* Miya panel */}
          <div className={`relative w-full shrink-0 overflow-hidden bg-gradient-to-b from-brand-blue/30 to-brand-navy/20 ${mode === "text" ? "h-[24%]" : "h-[45%]"} landscape:h-auto landscape:w-1/2 md:h-auto md:w-1/2 md:flex-1`}>
            {videoOn ? (
              <>
                <MaggieAvatar stream={avatar.stream} poster={maggie.portrait} />
                {stageBadges}
              </>
            ) : (
              <img
                src={maggie.portrait}
                alt="Miya, your Astro Maids neighbor"
                width={768}
                height={768}
                decoding="async"
                className={`h-full w-full object-cover object-[50%_40%] transition-transform duration-700 ${speakingNow ? "scale-[1.03]" : "scale-100"}`}
              />
            )}
            <div className={`pointer-events-none absolute inset-0 bg-gradient-to-t from-brand-navy to-transparent ${videoOn ? "via-transparent" : "via-brand-navy/60 md:via-brand-navy/30"}`} />
            {speakingNow && !videoOn && (
              <div className="pointer-events-none absolute inset-0 animate-pulse bg-accent/10" />
            )}
            <div className="absolute inset-x-0 bottom-0 p-5 text-primary-foreground sm:p-8">
              {captionVisible && (
                <p aria-live="off" className="mb-3 line-clamp-2 max-w-xl text-sm font-medium leading-snug md:line-clamp-4 md:text-lg">{caption}</p>
              )}
              <h2 className={`font-display text-2xl font-bold leading-tight sm:text-4xl ${videoOn ? "hidden md:block" : ""}`}>Miya</h2>
              <p className={`mt-1 text-sm opacity-90 sm:text-base ${videoOn ? "hidden md:block" : ""}`}>Your Astro Maids neighbor</p>
              {mode === "idle" && <p className="mt-2 text-base font-semibold sm:text-xl">Get your price in under a minute.</p>}
              <div className="mt-3 flex items-center gap-2 text-xs sm:text-sm">
                <span className={`h-2 w-2 rounded-full ${connected ? "bg-emerald-300 animate-pulse" : "bg-card/60"}`} />
                {statusLabel}
              </div>
              <div className="mt-4 hidden flex-wrap gap-3 text-xs sm:flex">
                <span className="flex items-center gap-1.5 rounded-full bg-card/15 px-3 py-1.5 backdrop-blur">
                  <MapPin className="h-3.5 w-3.5" /> Dallas, TX &amp; North Dallas
                </span>
                <a
                  href="tel:+12149786445"
                  className="flex items-center gap-1.5 rounded-full bg-card/15 px-3 py-1.5 backdrop-blur hover:bg-card/25"
                >
                  <Phone className="h-3.5 w-3.5" /> (214) 978-6445
                </a>
              </div>
            </div>
          </div>

          {/* Chat panel */}
          <div className="flex min-h-0 min-w-0 flex-1 flex-col landscape:w-1/2 md:w-1/2">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-card px-3 py-2 sm:px-8">
              <div className="flex min-w-0 items-center gap-2">
                <img loading="lazy" decoding="async" src={maggie.avatar} srcSet={maggie.avatarSrcSet} sizes="32px" width={32} height={32} alt="" className="h-8 w-8 rounded-full md:hidden" />
                {isPage && (
                  <Link to="/" aria-label="Back to the Astro Maids website" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100">
                    <ArrowLeft className="h-5 w-5" />
                  </Link>
                )}
                <div className="truncate font-display text-sm font-bold text-brand sm:text-base">
                  Astro Maids
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <a
                  href="tel:+12149786445"
                  aria-label="Call Astro Maids at (214) 978-6445"
                  className="flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-full px-2 text-sm font-bold text-brand hover:bg-slate-100"
                >
                  <Phone className="h-4 w-4" /> <span className="hidden lg:inline">(214) 978-6445</span>
                </a>
                <Link
                  to="/booking"
                  onClick={() => {
                    window.__lovableEvents?.track?.("project.miya_booking_clicked", { surface: variant });
                    if (!isPage) closeWidget();
                  }}
                  className="flex min-h-11 items-center gap-1.5 rounded-full bg-accent px-4 text-sm font-bold text-primary-foreground hover:opacity-90"
                >
                  <CalendarHeart className="h-4 w-4" /> Book now
                </Link>
                {!isPage && (
                  <>
                    <button
                      onClick={() => setExpanded(false)}
                      aria-label="Exit full window"
                      title="Exit full window"
                      className="hidden h-11 w-11 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 md:flex"
                    >
                      <Minimize2 className="h-5 w-5" />
                    </button>
                    <button
                      onClick={closeWidget}
                      aria-label="Close chat"
                      className="flex h-11 w-11 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </>
                )}
              </div>
            </div>

            {renderMessages(true)}
            {renderControls(true)}
          </div>
        </div>
      )}
    </>
  );
}
