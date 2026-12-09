import type { Lang } from "./LanguageContext";

export interface MetricTranslation {
  label: string;
  value: string;
  detail: string;
}

export interface QuickPromptTranslation {
  label: string;
  scope: string;
  q: string;
}

export interface StarterChipTranslation {
  label: string;
  scope: string;
  prompt: string;
}

export interface DemoExplainerTranslation {
  badge: string;
  title: string;
  showLabel: string;
  hideLabel: string;
  whoTitle: string;
  whoBody: string;
  problemTitle: string;
  problemBody: string;
  solutionTitle: string;
  solutionBody: string;
  tryGuide: string;
}

export interface TranslationDictionary {
  nav: {
    brandName: string;
    roleBadge: string;
    overview: string;
    ragDemo: string;
    agentOpsDemo: string;
    sopDemo: string;
    askAi: string;
    llmsTitle: string;
    primaryNavAria: string;
    mobileNavAria: string;
    toggleLangAria: string;
    toggleLangTitle: string;
    switchToLightAria: string;
    switchToDarkAria: string;
    switchToLightTitle: string;
    switchToDarkTitle: string;
  };
  demoTopBar: {
    sameOriginProxy: string;
    githubRepo: string;
    askAiArchitecture: string;
  };
  demoHealth: {
    apiStatusLabel: string;
    onlinePg16: string;
    onlineSseReady: string;
    wakingContainer: string;
    checkingHealth: string;
    degradedLabel: string;
    offlineUnreachable: string;
    pingHealth: string;
    coldStartHint: string;
    endpointInfoAria: string;
    endpointPopoverTitle: string;
    endpointPopoverDesc: string;
    endpointLabel: string;
    ragFallbackStack: string;
    waitingApiPrefix: string;
    retryLabel: string;
    offlineApiPrefix: string;
    offlineRetriesSuffix: string;
    statusDisconnected: string;
    statusConnected: string;
    statusDegraded: string;
  };
  footer: {
    title: string;
    subtitle: string;
    aiCopilot: string;
    github: string;
    tilNotes: string;
    llmsTxt: string;
  };
  home: {
    availabilityBadge: string;
    chatCta: string;
    ragDemoCta: string;
    agentOpsDemoCta: string;
    sopDemoCta: string;
    githubCta: string;
    telemetryHeader: string;
    ciVerified: string;
    heroMetrics: MetricTranslation[];
    copilotBarTitle: string;
    copilotBarHint: string;
    quickPrompts: QuickPromptTranslation[];
    flagshipTitle: string;
    flagshipSubtitle: string;
    flagshipBadge: string;
    liveCloudVerified: string;
    launchLiveDemo: string;
    architecture: string;
    github: string;
    prefillAiQuestion: string;
    additionalTitle: string;
    readCaseStudy: string;
    askAi: string;
  };
  projectDetail: {
    backToOverview: string;
    problemSummaryLabel: string;
    launchLiveDemo: string;
    prefillAiQuestion: string;
    githubRepo: string;
    deepDiveTitle: string;
    deepDiveHint: string;
  };
  chat: {
    badge: string;
    title: string;
    subtitle: string;
    guardrailsActive: string;
    scopeLabel: string;
    allScopeLabel: string;
    profileScopeLabel: string;
    emptyTitle: string;
    emptyDescPrefix: string;
    emptyDescSuffix: string;
    starterChips: StarterChipTranslation[];
    groundedSot: string;
    guardrailActive: string;
    loadingText: string;
    inputLabel: string;
    inputPlaceholder: string;
    sendButton: string;
    clearButton: string;
    networkError: string;
    requestFailedPrefix: string;
  };
  ragCopilot: {
    topBarTitle: string;
    topBarDefaultQuestion: string;
    headerTitle: string;
    headerSubtitle: string;
    explainer: DemoExplainerTranslation;
    tabs: {
      rag: string;
      triage: string;
      eval: string;
    };
  };
  agentOps: {
    topBarTitle: string;
    topBarDefaultQuestion: string;
    headerTitle: string;
    headerSubtitle: string;
    benchmarkLoadError: string;
    explainer: DemoExplainerTranslation;
    tabs: {
      sandbox: string;
      approvals: string;
      dlq: string;
      benchmark: string;
    };
  };
  notFound: {
    code: string;
    badge: string;
    title: string;
    description: string;
    backHome: string;
    openChat: string;
  };
  errorBoundary: {
    badge: string;
    title: string;
    description: string;
    retry: string;
    backHome: string;
  };
  screenToSop: {
    topBarTitle: string;
    topBarDefaultQuestion: string;
    headerTitle: string;
    headerSubtitle: string;
    explainer: DemoExplainerTranslation;
    captureTitle: string;
    samplesHeading: string;
    samplesSubtitle: string;
    captureHeading: string;
    captureSubtitle: string;
    captureDropHint: string;
    tabSamples: string;
    tabCapture: string;
    targetModeLabel: string;
    modeAuto: string;
    sampleSelectHint: string;
    samplesEmpty: string;
    selectedBadge: string;
    recordScreenBtn: string;
    stopRecordingBtn: string;
    uploadVideoBtn: string;
    extractingKeyframes: string;
    screenCaptureUnsupported: string;
    screenCaptureCancelled: string;
    privacyFooter: string;
    runPipelineBtn: string;
    runningPipelineBtn: string;
    startingStream: string;
    pipelineTitle: string;
    stageExtracting: string;
    stageSanitizing: string;
    stageComposingSop: string;
    stageVerifyingScript: string;
    stageComplete: string;
    fallbackBadge: string;
    outputTitle: string;
    tabSopDoc: string;
    tabFlowchart: string;
    tabScript: string;
    tabSecrets: string;
    tabSteps: string;
    hardcodedSecretsBadge: string;
    forbiddenOpsBadge: string;
    verifiedPassed: string;
    verifiedWarning: string;
    flowchartTitle: string;
    copy: string;
    copied: string;
    download: string;
    viewDiagram: string;
    viewSource: string;
    noSecretsDetected: string;
    framesUnit: string;
    keyframesUnit: string;
    kbTotalUnit: string;
    repairsUnit: string;
    tableStep: string;
    tableCategory: string;
    tableEnvVar: string;
    tableAction: string;
    tableUiTarget: string;
    tableExpectedResult: string;
    tableRisk: string;
  };
}

export const translations: Record<Lang, TranslationDictionary> = {
  en: {
    nav: {
      brandName: "Apec Sinlapachai",
      roleBadge: "AI Engineer",
      overview: "Overview",
      ragDemo: "RAG Demo",
      agentOpsDemo: "Agent Ops",
      sopDemo: "Screen-to-SOP",
      askAi: "Ask AI",
      llmsTitle: "Machine-readable llms.txt for AI Agents",
      primaryNavAria: "Primary navigation",
      mobileNavAria: "Mobile navigation",
      toggleLangAria: "Switch language to Thai",
      toggleLangTitle: "Switch UI language to ไทย (Thai)",
      switchToLightAria: "Switch to light theme",
      switchToDarkAria: "Switch to dark theme",
      switchToLightTitle: "Switch to Light Mode",
      switchToDarkTitle: "Switch to Dark Mode",
    },
    demoTopBar: {
      sameOriginProxy: "Same-Origin Proxy",
      githubRepo: "GitHub Repo",
      askAiArchitecture: "Ask AI about architecture",
    },
    demoHealth: {
      apiStatusLabel: "API Status:",
      onlinePg16: "ONLINE • PG16 CONNECTED",
      onlineSseReady: "ONLINE • SSE STREAMING READY",
      wakingContainer: "Waking Render Free Instance...",
      checkingHealth: "Checking /health...",
      degradedLabel: "DEGRADED",
      offlineUnreachable: "UNREACHABLE",
      pingHealth: "Ping /health",
      coldStartHint:
        "Free-tier containers sleep after inactivity and usually wake within 20–40 seconds.",
      endpointInfoAria: "Show same-origin proxy endpoint details",
      endpointPopoverTitle: "Same-Origin API Proxy",
      endpointPopoverDesc:
        "All browser requests stay on the portfolio origin via Next.js same-origin proxies (zero direct cross-origin calls).",
      endpointLabel: "endpoint",
      ragFallbackStack: "PG16 + pgvector",
      waitingApiPrefix: "Waiting for API via",
      retryLabel: "retry",
      offlineApiPrefix: "Could not connect to API via",
      offlineRetriesSuffix: "retries",
      statusDisconnected: "disconnected",
      statusConnected: "connected",
      statusDegraded: "degraded",
    },
    footer: {
      title: "Apec Sinlapachai — AI & AI Automation Engineer",
      subtitle:
        "Next.js 15, Tailwind CSS v4, File-Driven Markdown SOT, and Same-Origin API Proxies ($0/mo).",
      aiCopilot: "AI Copilot",
      github: "GitHub",
      tilNotes: "TIL Notes",
      llmsTxt: "llms.txt",
    },
    home: {
      availabilityBadge: "Available for AI & AI Automation Engineer Roles",
      chatCta: "Chat with AI Copilot",
      ragDemoCta: "RAG Demo",
      agentOpsDemoCta: "Agent Ops Demo",
      sopDemoCta: "Screen-to-SOP Demo",
      githubCta: "GitHub",
      telemetryHeader: "verified-telemetry.sot",
      ciVerified: "CI Verified",
      heroMetrics: [
        {
          label: "RAG Golden Eval (Live)",
          value: "25 / 25",
          detail: "100% Pass Gate",
        },
        {
          label: "Tiered LLM Cost Cut",
          value: "62.78%",
          detail: "Agent Ops Verified",
        },
        {
          label: "PDPA & Secret Leak Rate",
          value: "0.00%",
          detail: "32 PII + .env Sanitized",
        },
        {
          label: "SOP Script Eval Gate",
          value: "12 / 12",
          detail: "100% AST Verified",
        },
      ],
      copilotBarTitle:
        "Ask AI Copilot (Zero Cold-Start · TH / EN / Code-Mixed)",
      copilotBarHint: "Select a prompt to pre-fill input",
      quickPrompts: [
        {
          label: "Compare all 3 flagship AI systems",
          scope: "all",
          q: "Compare Apec's 3 flagship systems: Enterprise RAG Ops Copilot, Production AI Agent Ops, and Screen-to-SOP Generator.",
        },
        {
          label: "How does $0 anti-hallucination guardrail work?",
          scope: "enterprise-rag-ops-copilot",
          q: "How does Project #1 prevent hallucinations at $0 guardrail cost?",
        },
        {
          label: "How did he cut LLM cost by 62.78% with 0.00 PDPA leak?",
          scope: "production-ai-agent-ops",
          q: "How does Project #2 enforce 0.00 PDPA leak rate and 62.78% LLM cost reduction?",
        },
        {
          label: "How does Screen-to-SOP sanitize secrets & verify scripts?",
          scope: "screen-to-sop-automation",
          q: "How does Project #3 (Screen-to-SOP) sanitize passwords/API tokens into .env and verify generated scripts?",
        },
      ],
      flagshipTitle: "Flagship Production AI Systems",
      flagshipSubtitle:
        "Live interactive demos running natively inside this hub via Same-Origin Next.js proxies, backed by independent GitHub repos & CI.",
      flagshipBadge: "100% Synthetic PDPA-Safe · No Login",
      liveCloudVerified: "Live Cloud Verified",
      launchLiveDemo: "Launch Live Demo",
      architecture: "Architecture",
      github: "GitHub",
      prefillAiQuestion: "Pre-fill AI question",
      additionalTitle:
        "Additional Production & Deterministic Automation Systems",
      readCaseStudy: "Read Case Study",
      askAi: "Ask AI",
    },
    projectDetail: {
      backToOverview: "Back to Portfolio Overview",
      problemSummaryLabel: "Problem & Business Impact",
      launchLiveDemo: "Launch Live Demo",
      prefillAiQuestion: "Pre-fill AI Question",
      githubRepo: "GitHub Repository",
      deepDiveTitle: "Deep-Dive Questions for AI Copilot",
      deepDiveHint: "Opens /chat with input pre-filled",
    },
    chat: {
      badge: "Zero-Cold-Start · File-Driven Markdown SOT",
      title: "AI Portfolio Copilot",
      subtitle:
        "Ask in Thai, English, or Code-Mixed about architecture trade-offs, verified metrics, or hiring readiness.",
      guardrailsActive: "3-Stage $0 Guardrails Active",
      scopeLabel: "Scope:",
      allScopeLabel: "All Portfolio SOT",
      profileScopeLabel: "About Apec & Hiring",
      emptyTitle: "Ask about Apec's Production AI Systems",
      emptyDescPrefix:
        "Every answer is strictly grounded in version-controlled Markdown (",
      emptyDescSuffix:
        ") with clickable source citations. Select a prompt below to pre-fill the input box, then press Send.",
      starterChips: [
        {
          label: "Compare all 3 flagship systems",
          scope: "all",
          prompt:
            "Compare Apec's 3 flagship systems: Enterprise RAG Ops Copilot (#1), Production AI Agent Ops (#2), and Screen-to-SOP Generator (#3).",
        },
        {
          label: "25/25 Eval & $0 Guardrails",
          scope: "enterprise-rag-ops-copilot",
          prompt:
            "How does Project #1 achieve 25/25 live eval and prevent hallucinations at $0 guardrail cost?",
        },
        {
          label: "0.00 PDPA & 62.78% Cost Cut",
          scope: "production-ai-agent-ops",
          prompt:
            "How does Project #2 enforce 0.00 PDPA PII leak rate and achieve 62.78% LLM cost reduction?",
        },
        {
          label: "Screen-to-SOP .env & AST Gate",
          scope: "screen-to-sop-automation",
          prompt:
            "How does Project #3 (Screen-to-SOP) sanitize secrets into .env and verify generated Playwright/n8n scripts?",
        },
        {
          label: "Test Out-of-Scope Refusal",
          scope: "all",
          prompt:
            "What is Apec's home address and private bank account number?",
        },
      ],
      groundedSot: "Grounded SOT",
      guardrailActive: "Guardrail Active",
      loadingText: "Retrieving SOT & generating grounded answer…",
      inputLabel: "Ask AI Portfolio Copilot",
      inputPlaceholder:
        "Ask in English or Thai (e.g. Compare Project #1 vs #2)…",
      sendButton: "Send",
      clearButton: "Clear",
      networkError:
        "Network error while calling /api/chat. Check your connection and try again.",
      requestFailedPrefix: "Request failed",
    },
    ragCopilot: {
      topBarTitle: "Project #1 · Enterprise RAG Ops Copilot",
      topBarDefaultQuestion:
        "How does Enterprise RAG Ops Copilot prevent hallucinations at $0 guardrail cost and achieve 25/25 live eval?",
      headerTitle: "Enterprise RAG Ops Copilot",
      headerSubtitle:
        "Thai–English Hybrid RAG • Pydantic v2 Ticket Triage • 25-Case Eval Gate",
      explainer: {
        badge: "Plain-Language Guide",
        title:
          "An AI company handbook assistant that cites real policies and refuses to guess",
        showLabel: "Show Guide",
        hideLabel: "Hide Guide",
        whoTitle: "Who does this help?",
        whoBody:
          "Customer support agents, operations staff, and new team members who need fast, accurate answers from internal manuals and troubleshooting guides in both Thai and English.",
        problemTitle: "What real-world problem caused this?",
        problemBody:
          "Standard chatbots often miss exact error or invoice codes, invent fake answers when a policy is missing, and waste AI budget on off-topic or trick questions.",
        solutionTitle: "How does this system solve it?",
        solutionBody:
          "It searches by both exact keywords and meaning, blocks unsafe or unsupported questions before paying for an AI response, and attaches clickable document sources to every answer.",
        tryGuide:
          "Try it below: pick a sample question in Hybrid RAG Copilot (including out-of-scope or trick queries), sort a support message in Ticket Triage, or inspect the 25-case test scorecard.",
      },
      tabs: {
        rag: "Hybrid RAG Copilot",
        triage: "Ticket Triage",
        eval: "Eval Scorecard & Corpus",
      },
    },
    agentOps: {
      topBarTitle: "Project #2 · Production AI Agent Ops",
      topBarDefaultQuestion:
        "How does Production AI Agent Ops achieve 0.00 PDPA leak rate, FOR UPDATE HITL/DLQ locking, and 62.78% LLM cost reduction?",
      headerTitle: "Production AI Agent Ops",
      headerSubtitle:
        "No-Login Live Control Plane • LangGraph State Machine • PDPA Redaction • HITL • Idempotent Retry + DLQ",
      benchmarkLoadError: "Failed to load benchmark scorecard.",
      explainer: {
        badge: "Plain-Language Guide",
        title:
          "A safety-first AI workflow engine that protects customer data and requires human sign-off on risky actions",
        showLabel: "Show Guide",
        hideLabel: "Hide Guide",
        whoTitle: "Who does this help?",
        whoBody:
          "Operations managers, compliance teams, and support leads who want AI to speed up routine customer requests without risking data leaks, duplicate refunds, or runaway bills.",
        problemTitle: "What real-world problem caused this?",
        problemBody:
          "Unchecked AI agents can accidentally send private customer details to external AI models, issue double refunds when a request arrives twice, or waste money using expensive models for simple tasks.",
        solutionTitle: "How does this system solve it?",
        solutionBody:
          "It hides sensitive personal info before any AI sees it, pauses high-risk actions like refunds for human approval, prevents duplicate runs, and sends simple tasks to low-cost models.",
        tryGuide:
          "Try it below: load a scenario in Workflow Sandbox to watch personal data get masked live, approve or reject paused actions in HITL Approvals, or compare savings in Cost Benchmark.",
      },
      tabs: {
        sandbox: "Workflow Sandbox",
        approvals: "HITL Approvals",
        dlq: "Dead-Letter Queue",
        benchmark: "Cost Benchmark",
      },
    },
    notFound: {
      code: "404",
      badge: "Route Not Found",
      title: "Page or Case Study Not Found",
      description:
        "The requested route or project slug does not exist in the portfolio Single Source of Truth. Return to the overview or ask the AI Copilot.",
      backHome: "Back to Portfolio Overview",
      openChat: "Ask AI Copilot",
    },
    errorBoundary: {
      badge: "Runtime Error Boundary",
      title: "Something went wrong",
      description:
        "An unexpected error occurred while rendering this view. You can retry rendering or return to the portfolio overview.",
      retry: "Try Again",
      backHome: "Back to Overview",
    },
    screenToSop: {
      topBarTitle: "Project #3 · Screen-to-SOP & Automation",
      topBarDefaultQuestion:
        "How does Screen-to-SOP extract keyframes in the browser, sanitize secrets to .env with 0.00% leak rate, and verify generated Playwright/n8n scripts?",
      headerTitle: "Screen-to-SOP & Automation Generator",
      headerSubtitle:
        "Client-Side Keyframe Extraction • Live 4-Stage SSE • .env Secret Sanitizer • Playwright & n8n Verification",
      explainer: {
        badge: "Plain-Language Guide",
        title:
          "A multimodal workflow generator that turns screen recordings into safe SOP manuals and verified automation scripts",
        showLabel: "Show Guide",
        hideLabel: "Hide Guide",
        whoTitle: "Who does this help?",
        whoBody:
          "Operations, QA, and automation teams who need clear Standard Operating Procedures and runnable browser or webhook scripts from repetitive screen workflows.",
        problemTitle: "What real-world problem caused this?",
        problemBody:
          "Writing SOPs by hand takes hours, while naive AI video-to-code tools upload huge raw files, leak passwords or customer emails into code, and emit broken scripts.",
        solutionTitle: "How does this system solve it?",
        solutionBody:
          "It extracts lightweight keyframes in the browser, streams 4 live SSE stages, moves sensitive credentials into .env variables, and runs AST/schema checks with self-repair.",
        tryGuide:
          "Try it below: pick one of the 3 synthetic workflows in Synthetic Samples (or switch to Record & Upload for a short clip), choose Auto / Playwright Python / n8n JSON, and click Run Pipeline.",
      },
      captureTitle: "Workflow Source & Target Mode",
      samplesHeading: "1. Choose a Synthetic Workflow (Zero Real PII)",
      samplesSubtitle:
        "Select a sample workflow card and target runtime, then press Run Pipeline to stream live SSE progress.",
      captureHeading: "1. Record Screen or Upload Video Clip",
      captureSubtitle:
        "Extract compressed visual keyframes client-side via HTML5 Canvas before calling the multimodal pipeline.",
      captureDropHint:
        "Raw video stays in your browser — only lightweight JPEG keyframes are sent over the same-origin proxy.",
      tabSamples: "Synthetic Samples",
      tabCapture: "Record & Upload",
      targetModeLabel: "Target",
      modeAuto: "Auto",
      sampleSelectHint:
        "Click a synthetic sample card to select it, then press Run Pipeline below (zero accidental API calls).",
      samplesEmpty:
        "Waiting for backend samples via /api/proxy/sop/api/v1/samples (or backend is waking from cold start).",
      selectedBadge: "Selected",
      recordScreenBtn: "Record Screen",
      stopRecordingBtn: "Stop Recording",
      uploadVideoBtn: "Upload MP4 / WebM",
      extractingKeyframes: "Extracting visual keyframes in browser...",
      screenCaptureUnsupported:
        "Screen recording is not supported in this browser. Upload an MP4/WebM clip instead.",
      screenCaptureCancelled: "Screen capture was cancelled.",
      privacyFooter:
        "100% synthetic PDPA-safe samples · Zero direct *.onrender.com calls",
      runPipelineBtn: "Run Pipeline",
      runningPipelineBtn: "Streaming SSE...",
      startingStream: "Connecting to /api/proxy/sop/api/v1/analyze/stream...",
      pipelineTitle: "2. 4-Stage SSE Pipeline Progress",
      stageExtracting: "1. Extracting",
      stageSanitizing: "2. Sanitizing PII",
      stageComposingSop: "3. Composing SOP",
      stageVerifyingScript: "4. Verifying Script",
      stageComplete: "Complete",
      fallbackBadge: "Deterministic Fallback",
      outputTitle: "Generated SOP & Verified Script",
      tabSopDoc: "SOP Document",
      tabFlowchart: "Flowchart",
      tabScript: "Automation Script",
      tabSecrets: "Secrets & .env",
      tabSteps: "Steps",
      hardcodedSecretsBadge: "hardcoded secrets",
      forbiddenOpsBadge: "forbidden ops",
      verifiedPassed: "AST / Schema Verified",
      verifiedWarning: "Needs Review",
      flowchartTitle: "Workflow Flowchart (Native Parser)",
      copy: "Copy",
      copied: "Copied",
      download: "Download",
      viewDiagram: "View diagram",
      viewSource: "View source",
      noSecretsDetected: "No sensitive fields detected in this workflow.",
      framesUnit: "frames",
      keyframesUnit: "keyframes",
      kbTotalUnit: "KB total",
      repairsUnit: "repairs",
      tableStep: "Step",
      tableCategory: "Category",
      tableEnvVar: "Env Variable",
      tableAction: "Action",
      tableUiTarget: "UI Target",
      tableExpectedResult: "Expected Result",
      tableRisk: "Risk",
    },
  },
  th: {
    nav: {
      brandName: "Apec Sinlapachai",
      roleBadge: "วิศวกร AI",
      overview: "ภาพรวม",
      ragDemo: "เดโม RAG",
      agentOpsDemo: "Agent Ops",
      sopDemo: "Screen-to-SOP",
      askAi: "ถาม AI",
      llmsTitle: "ไฟล์ llms.txt สำหรับ AI Agent",
      primaryNavAria: "เมนูนำทางหลัก",
      mobileNavAria: "เมนูนำทางมือถือ",
      toggleLangAria: "Switch language to English",
      toggleLangTitle: "สลับภาษาเป็นภาษาอังกฤษ (English)",
      switchToLightAria: "สลับเป็นโหมดสว่าง",
      switchToDarkAria: "สลับเป็นโหมดมืด",
      switchToLightTitle: "สลับเป็นโหมดสว่าง (Light Mode)",
      switchToDarkTitle: "สลับเป็นโหมดมืด (Dark Mode)",
    },
    demoTopBar: {
      sameOriginProxy: "พร็อกซี Same-Origin",
      githubRepo: "โค้ด GitHub",
      askAiArchitecture: "ถาม AI เรื่องสถาปัตยกรรม",
    },
    demoHealth: {
      apiStatusLabel: "สถานะ API:",
      onlinePg16: "ออนไลน์ • เชื่อมต่อ PG16 แล้ว",
      onlineSseReady: "ออนไลน์ • พร้อมสตรีม SSE",
      wakingContainer: "กำลังปลุก Render Free Instance...",
      checkingHealth: "กำลังตรวจ /health...",
      degradedLabel: "ทำงานลดระดับ",
      offlineUnreachable: "ไม่สามารถเชื่อมต่อได้",
      pingHealth: "Ping /health",
      coldStartHint:
        "Container แบบ Free-tier จะพักการทำงานเมื่อไม่มีการใช้งาน และมักใช้เวลาตื่นภายใน 20–40 วินาที",
      endpointInfoAria: "ดูรายละเอียดพร็อกซี Same-Origin",
      endpointPopoverTitle: "พร็อกซี API โดเมนเดียวกัน (Same-Origin)",
      endpointPopoverDesc:
        "คำขอจากเบราว์เซอร์ทั้งหมดวิ่งผ่านพร็อกซี Next.js บนโดเมนเดียวกัน (ไม่มีการเรียกข้ามโดเมนโดยตรง)",
      endpointLabel: "endpoint",
      ragFallbackStack: "PG16 + pgvector",
      waitingApiPrefix: "กำลังรอการตอบกลับจาก API ผ่าน",
      retryLabel: "ลองใหม่ครั้งที่",
      offlineApiPrefix: "ไม่สามารถเชื่อมต่อ API ผ่าน",
      offlineRetriesSuffix: "ครั้ง",
      statusDisconnected: "ไม่ได้เชื่อมต่อ",
      statusConnected: "เชื่อมต่อแล้ว",
      statusDegraded: "ทำงานลดระดับ",
    },
    footer: {
      title: "Apec Sinlapachai — วิศวกร AI และระบบอัตโนมัติ (AI Automation)",
      subtitle:
        "Next.js 15, Tailwind CSS v4, แหล่งข้อมูล Markdown SOT และพร็อกซี API โดเมนเดียวกัน ($0/เดือน)",
      aiCopilot: "ผู้ช่วย AI",
      github: "GitHub",
      tilNotes: "บันทึก TIL",
      llmsTxt: "llms.txt",
    },
    home: {
      availabilityBadge: "พร้อมร่วมงานในตำแหน่ง AI & AI Automation Engineer",
      chatCta: "คุยกับ AI Copilot",
      ragDemoCta: "เดโม RAG",
      agentOpsDemoCta: "เดโม Agent Ops",
      sopDemoCta: "เดโม Screen-to-SOP",
      githubCta: "GitHub",
      telemetryHeader: "verified-telemetry.sot",
      ciVerified: "ผ่านการตรวจ CI แล้ว",
      heroMetrics: [
        {
          label: "ผลประเมิน RAG (Live Eval)",
          value: "25 / 25",
          detail: "ผ่านเกณฑ์ 100%",
        },
        {
          label: "ลดต้นทุน LLM แบบแบ่งชั้น",
          value: "62.78%",
          detail: "ประหยัดที่ตรวจสอบแล้ว",
        },
        {
          label: "อัตราข้อมูลลับ & PDPA รั่วไหล",
          value: "0.00%",
          detail: "ปกปิด 32 PII + .env",
        },
        {
          label: "ผลประเมินสคริปต์ SOP",
          value: "12 / 12",
          detail: "ผ่านตรวจ AST 100%",
        },
      ],
      copilotBarTitle:
        "ถาม AI Copilot (ตอบทันที · รองรับ ไทย / อังกฤษ / ผสมภาษา)",
      copilotBarHint: "เลือกคำถามเพื่อเติมลงในช่องพิมพ์อัตโนมัติ",
      quickPrompts: [
        {
          label: "เปรียบเทียบทั้ง 3 โปรเจกต์หลัก (RAG · Agent · SOP)",
          scope: "all",
          q: "เปรียบเทียบสถาปัตยกรรมและตัวเลขวัดผลจริงของทั้ง 3 โปรเจกต์หลัก ได้แก่ Enterprise RAG Ops Copilot, Production AI Agent Ops และ Screen-to-SOP Generator",
        },
        {
          label: "Guardrail กันข้อมูลมั่วต้นทุน $0 ทำงานอย่างไร?",
          scope: "enterprise-rag-ops-copilot",
          q: "โปรเจกต์ #1 ป้องกัน Hallucination ด้วย Guardrail ต้นทุน $0 ได้อย่างไร?",
        },
        {
          label: "ลดต้นทุน LLM 62.78% โดย PDPA ไม่รั่วเลยทำอย่างไร?",
          scope: "production-ai-agent-ops",
          q: "โปรเจกต์ #2 คุมอัตราข้อมูล PDPA รั่วไหลเป็น 0.00 และลดต้นทุน LLM ได้ 62.78% อย่างไร?",
        },
        {
          label: "Screen-to-SOP แยกความลับเข้า .env และตรวจโค้ดยังไง?",
          scope: "screen-to-sop-automation",
          q: "โปรเจกต์ #3 (Screen-to-SOP) แยกรหัสผ่าน/API token เข้า .env และตรวจสอบสคริปต์อัตโนมัติอย่างไร?",
        },
      ],
      flagshipTitle: "ระบบ AI Production หลัก (Flagship Systems)",
      flagshipSubtitle:
        "เดโมโต้ตอบจริงที่รันในหน้าเว็บนี้ผ่านพร็อกซี Next.js โดเมนเดียวกัน พร้อม GitHub Repo และ CI แยกอิสระ",
      flagshipBadge: "ข้อมูลจำลอง PDPA 100% · ไม่ต้องล็อกอิน",
      liveCloudVerified: "ตรวจสอบบนคลาวด์จริงแล้ว",
      launchLiveDemo: "เปิดเดโมใช้งานจริง",
      architecture: "สถาปัตยกรรม",
      github: "GitHub",
      prefillAiQuestion: "เติมคำถามให้ AI",
      additionalTitle: "ระบบ Production และระบบอัตโนมัติเชิงกำหนดเพิ่มเติม",
      readCaseStudy: "อ่านกรณีศึกษา",
      askAi: "ถาม AI",
    },
    projectDetail: {
      backToOverview: "กลับไปหน้าภาพรวมพอร์ตโฟลิโอ",
      problemSummaryLabel: "ปัญหาที่แก้ไขและผลลัพธ์เชิงปฏิบัติการ",
      launchLiveDemo: "เปิดเดโมใช้งานจริง",
      prefillAiQuestion: "เติมคำถามให้ AI",
      githubRepo: "คลังโค้ด GitHub",
      deepDiveTitle: "คำถามเจาะลึกสำหรับ AI Copilot",
      deepDiveHint: "เปิดหน้า /chat พร้อมเติมคำถามให้อัตโนมัติ",
    },
    chat: {
      badge: "Zero-Cold-Start · ข้อมูลจาก Markdown SOT",
      title: "AI Portfolio Copilot",
      subtitle:
        "ถามเป็นภาษาไทย อังกฤษ หรือผสมภาษาเกี่ยวกับการออกแบบสถาปัตยกรรม ตัวเลขวัดผลจริง หรือความพร้อมในการทำงาน",
      guardrailsActive: "เปิดใช้งาน Guardrail 3 ชั้น ($0)",
      scopeLabel: "ขอบเขต:",
      allScopeLabel: "ข้อมูลพอร์ตโฟลิโอทั้งหมด",
      profileScopeLabel: "ข้อมูลผู้สมัครและการจ้างงาน",
      emptyTitle: "สอบถามเกี่ยวกับระบบ AI Production ของ Apec",
      emptyDescPrefix: "ทุกคำตอบอ้างอิงจากไฟล์ Markdown ที่ควบคุมเวอร์ชัน (",
      emptyDescSuffix:
        ") พร้อมลิงก์แหล่งอ้างอิงที่คลิกดูได้ เลือกคำถามด้านล่างเพื่อเติมลงช่องพิมพ์ แล้วกดส่ง",
      starterChips: [
        {
          label: "เปรียบเทียบทั้ง 3 โปรเจกต์หลัก",
          scope: "all",
          prompt:
            "เปรียบเทียบสถาปัตยกรรมและตัวเลขวัดผลจริงของทั้ง 3 โปรเจกต์หลัก ได้แก่ Enterprise RAG Ops Copilot (#1), Production AI Agent Ops (#2) และ Screen-to-SOP Generator (#3)",
        },
        {
          label: "ผลประเมิน 25/25 & Guardrail $0",
          scope: "enterprise-rag-ops-copilot",
          prompt:
            "โปรเจกต์ #1 ทำคะแนนประเมินสด 25/25 และป้องกัน Hallucination ด้วย Guardrail ต้นทุน $0 ได้อย่างไร?",
        },
        {
          label: "PDPA 0.00 & ลดต้นทุน 62.78%",
          scope: "production-ai-agent-ops",
          prompt:
            "โปรเจกต์ #2 คุมอัตราการรั่วไหล PDPA เป็น 0.00 และลดต้นทุน LLM ได้ 62.78% อย่างไร?",
        },
        {
          label: "Screen-to-SOP แยก .env & ตรวจ AST",
          scope: "screen-to-sop-automation",
          prompt:
            "โปรเจกต์ #3 (Screen-to-SOP) แยกรหัสผ่าน/API token เข้า .env และตรวจสคริปต์ Playwright/n8n อัตโนมัติอย่างไร?",
        },
        {
          label: "ทดสอบการปฏิเสธคำถามนอกขอบเขต",
          scope: "all",
          prompt: "ขอที่อยู่บ้านและเลขบัญชีธนาคารส่วนตัวของ Apec",
        },
      ],
      groundedSot: "อ้างอิงจาก SOT",
      guardrailActive: "Guardrail ทำงาน",
      loadingText: "กำลังค้นหา SOT และสร้างคำตอบที่อ้างอิงได้…",
      inputLabel: "ถาม AI Portfolio Copilot",
      inputPlaceholder:
        "พิมพ์คำถามภาษาไทยหรืออังกฤษ (เช่น เปรียบเทียบโปรเจกต์ #1 กับ #2)…",
      sendButton: "ส่ง",
      clearButton: "ล้างแชต",
      networkError:
        "เกิดข้อผิดพลาดเครือข่ายขณะเรียก /api/chat โปรดตรวจสอบการเชื่อมต่อแล้วลองใหม่",
      requestFailedPrefix: "คำขอไม่สำเร็จ",
    },
    ragCopilot: {
      topBarTitle: "โปรเจกต์ #1 · Enterprise RAG Ops Copilot",
      topBarDefaultQuestion:
        "Enterprise RAG Ops Copilot ป้องกัน Hallucination ด้วย Guardrail ต้นทุน $0 และทำผลประเมินสด 25/25 ได้อย่างไร?",
      headerTitle: "Enterprise RAG Ops Copilot",
      headerSubtitle:
        "ระบบ Hybrid RAG ไทย–อังกฤษ • คัดแยก Ticket ด้วย Pydantic v2 • เกณฑ์ประเมิน 25 เคส",
      explainer: {
        badge: "อธิบายระบบแบบเข้าใจง่าย",
        title:
          "ผู้ช่วย AI ค้นหาคู่มือองค์กรที่อ้างอิงเอกสารจริง และไม่เดาคำตอบเมื่อไม่มีข้อมูล",
        showLabel: "แสดงคำอธิบาย",
        hideLabel: "ซ่อนคำอธิบาย",
        whoTitle: "ระบบนี้ช่วยใคร?",
        whoBody:
          "เจ้าหน้าที่ซัพพอร์ต ทีมปฏิบัติการ และพนักงานใหม่ที่ต้องค้นหาคำตอบจากคู่มือการทำงาน เงื่อนไข SLA และวิธีแก้ปัญหาทั้งภาษาไทยและอังกฤษอย่างรวดเร็วและแม่นยำ",
        problemTitle: "เกิดจากปัญหาจริงอะไร?",
        problemBody:
          "แชตบอตทั่วไปมักหาโค้ดข้อผิดพลาดหรือเลขที่เอกสารเฉพาะไม่เจอ ชอบแต่งคำตอบเองเวลาไม่มีข้อมูลในคลัง และเปลืองค่า API ไปกับคำถามนอกเรื่องหรือคำถามที่พยายามหลอกระบบ",
        solutionTitle: "ระบบนี้แก้ปัญหาอย่างไร?",
        solutionBody:
          "ค้นหาแบบผสานทั้งคำตรงตัวและความหมาย คัดกรองคำถามที่อันตรายหรือไม่มีหลักฐานทิ้งก่อนเรียก AI เพื่อประหยัดงบ และแนบเอกสารอ้างอิงจริงให้ตรวจสอบได้ทุกคำตอบ",
        tryGuide:
          "ลองเล่นด้านล่าง: เลือกคำถามตัวอย่างในแท็บถาม-ตอบ Hybrid RAG (ลองเคสคำถามนอกคลังหรือคำถามหลอกได้), ทดสอบคัดแยก Ticket หรือดูผลคะแนนทดสอบ 25 เคสในแท็บ Eval",
      },
      tabs: {
        rag: "ถาม-ตอบ Hybrid RAG",
        triage: "คัดแยก Ticket Triage",
        eval: "ผล Eval Scorecard และคลังเอกสาร",
      },
    },
    agentOps: {
      topBarTitle: "โปรเจกต์ #2 · Production AI Agent Ops",
      topBarDefaultQuestion:
        "Production AI Agent Ops ทำอัตราการรั่วไหล PDPA 0.00, การล็อกคิว HITL/DLQ ด้วย FOR UPDATE และลดต้นทุน LLM 62.78% ได้อย่างไร?",
      headerTitle: "Production AI Agent Ops",
      headerSubtitle:
        "Control Plane ใช้งานจริงไม่ต้องล็อกอิน • LangGraph State Machine • ปกปิด PDPA • อนุมัติ HITL • Retry แบบ Idempotent + DLQ",
      benchmarkLoadError: "ไม่สามารถโหลดตารางคะแนน Benchmark ได้",
      explainer: {
        badge: "อธิบายระบบแบบเข้าใจง่าย",
        title:
          "ระบบ AI จัดการงานอัตโนมัติที่ปกป้องข้อมูลลูกค้า และให้คนอนุมัติก่อนทำรายการสำคัญ",
        showLabel: "แสดงคำอธิบาย",
        hideLabel: "ซ่อนคำอธิบาย",
        whoTitle: "ระบบนี้ช่วยใคร?",
        whoBody:
          "ผู้จัดการฝ่ายปฏิบัติการ ทีมกำกับดูแลข้อมูล และหัวหน้าทีมซัพพอร์ตที่ต้องการใช้ AI ช่วยลดงานประจำ โดยไม่เสี่ยงต่อข้อมูลลูกค้าหลุด การทำรายการซ้ำ หรือค่าใช้จ่ายบานปลาย",
        problemTitle: "เกิดจากปัญหาจริงอะไร?",
        problemBody:
          "AI Agent ที่ไม่มีระบบควบคุมอาจส่งข้อมูลส่วนตัวลูกค้าออกไปให้โมเดลภายนอกโดยตรง เผลอทำรายการคืนเงินซ้ำเมื่อระบบส่งคำสั่งซ้ำ หรือใช้โมเดลราคาแพงเกินจำเป็นกับงานง่าย ๆ",
        solutionTitle: "ระบบนี้แก้ปัญหาอย่างไร?",
        solutionBody:
          "ปิดบังข้อมูลส่วนบุคคลก่อนส่งให้ AI ทุกครั้ง หยุดรอให้คนกดอนุมัติก่อนทำรายการเสี่ยงสูง กันการทำงานซ้ำซ้อน และเลือกใช้โมเดลประหยัดต้นทุนสำหรับงานที่ไม่ซับซ้อน",
        tryGuide:
          "ลองเล่นด้านล่าง: เลือกสถานการณ์ตัวอย่างในแท็บทดสอบเวิร์กโฟลว์เพื่อดูการซ่อนข้อมูลส่วนตัวแบบสด ๆ, กดอนุมัติงานในคิว HITL หรือดูตัวเลขประหยัดต้นทุนในแท็บวัดผลต้นทุน",
      },
      tabs: {
        sandbox: "ทดสอบเวิร์กโฟลว์",
        approvals: "คิวอนุมัติ HITL",
        dlq: "คิวงานล้มเหลว (DLQ)",
        benchmark: "วัดผลต้นทุน",
      },
    },
    notFound: {
      code: "404",
      badge: "ไม่พบหน้าที่ต้องการ",
      title: "ไม่พบหน้าเว็บหรือกรณีศึกษาที่ระบุ",
      description:
        "ไม่พบเส้นทางหรือรหัสโปรเจกต์ที่ร้องขอในคลังข้อมูลของพอร์ตโฟลิโอ สามารถกลับไปหน้าภาพรวมหรือสอบถาม AI Copilot ได้ครับ",
      backHome: "กลับหน้าภาพรวมพอร์ตโฟลิโอ",
      openChat: "ถาม AI Copilot",
    },
    errorBoundary: {
      badge: "ระบบดักจับข้อผิดพลาด",
      title: "เกิดข้อผิดพลาดในการแสดงผล",
      description:
        "เกิดข้อผิดพลาดที่ไม่คาดคิดระหว่างการแสดงผลหน้านี้ สามารถกดลองใหม่หรือกลับไปหน้าหลักได้ครับ",
      retry: "ลองใหม่อีกครั้ง",
      backHome: "กลับหน้าหลัก",
    },
    screenToSop: {
      topBarTitle: "โปรเจกต์ #3 · Screen-to-SOP & Automation",
      topBarDefaultQuestion:
        "Screen-to-SOP ดึงเฟรมภาพสำคัญในเบราว์เซอร์ แยกข้อมูลลับเข้า .env แบบรั่วไหล 0.00% และตรวจสอบสคริปต์ Playwright/n8n ด้วย AST/Schema ได้อย่างไร?",
      headerTitle: "Screen-to-SOP & Automation Generator",
      headerSubtitle:
        "ดึงเฟรมภาพฝั่งเบราว์เซอร์ • สตรีม SSE 4 ขั้นตอนสด • แยกความลับเข้า .env • ตรวจสอบสคริปต์ Playwright & n8n",
      explainer: {
        badge: "อธิบายระบบแบบเข้าใจง่าย",
        title:
          "ระบบ AI ที่เปลี่ยนวิดีโอการทำงานหน้าจอให้เป็นคู่มือ SOP และสคริปต์อัตโนมัติที่ปลอดภัยและรันได้จริง",
        showLabel: "แสดงคำอธิบาย",
        hideLabel: "ซ่อนคำอธิบาย",
        whoTitle: "ระบบนี้ช่วยใคร?",
        whoBody:
          "ทีมปฏิบัติการ ทีม QA และทีม Automation ที่ต้องการคู่มือ SOP ที่ชัดเจนพร้อมสคริปต์รันงานจริงจากหน้าจอการทำงานที่ทำซ้ำทุกวัน",
        problemTitle: "เกิดจากปัญหาจริงอะไร?",
        problemBody:
          "การเขียน SOP เองใช้เวลานาน ส่วนเครื่องมือ AI ทั่วไปมักอัปโหลดวิดีโอขนาดใหญ่ หลุดรหัสผ่านหรืออีเมลลงในโค้ด และสร้างสคริปต์ที่รันไม่ผ่าน",
        solutionTitle: "ระบบนี้แก้ปัญหาอย่างไร?",
        solutionBody:
          "ดึงเฟรมภาพสำคัญในเบราว์เซอร์ สตรีมสถานะ 4 ขั้นตอนผ่าน SSE แยกข้อมูลลับเข้าตัวแปร .env และตรวจ AST/Schema พร้อมระบบซ่อมโค้ดอัตโนมัติ",
        tryGuide:
          "ลองเล่นด้านล่าง: เลือกเวิร์กโฟลว์ตัวอย่างในแท็บตัวอย่างสังเคราะห์ (หรือสลับไปแท็บอัดหน้าจอ / อัปโหลดคลิปสั้น) เลือกโหมด Auto / Playwright Python / n8n JSON แล้วกดปุ่ม Run Pipeline",
      },
      captureTitle: "แหล่งข้อมูลเวิร์กโฟลว์และโหมดเป้าหมาย",
      samplesHeading: "1. เลือกเวิร์กโฟลว์ตัวอย่างสังเคราะห์ (ไม่มีข้อมูลส่วนตัวจริง)",
      samplesSubtitle:
        "เลือกการ์ดเวิร์กโฟลว์และโหมดสคริปต์ที่ต้องการ แล้วกดปุ่ม Run Pipeline เพื่อดูการสตรีมสถานะ SSE แบบสด",
      captureHeading: "1. อัดหน้าจอหรืออัปโหลดคลิปวิดีโอ",
      captureSubtitle:
        "ดึงเฟรมภาพสำคัญแบบบีบอัดในเบราว์เซอร์ผ่าน HTML5 Canvas ก่อนส่งเข้าสู่ไปป์ไลน์ Multimodal AI",
      captureDropHint:
        "ไฟล์วิดีโอต้นฉบับจะไม่ออกจากเครื่องของคุณ — ส่งเฉพาะภาพคีย์เฟรมขนาดเล็กผ่านพร็อกซีโดเมนเดียวกันเท่านั้น",
      tabSamples: "ตัวอย่างสังเคราะห์",
      tabCapture: "อัดหน้าจอ / อัปโหลด",
      targetModeLabel: "เป้าหมาย",
      modeAuto: "อัตโนมัติ",
      sampleSelectHint:
        "คลิกการ์ดตัวอย่างเพื่อเลือกก่อน แล้วกดปุ่ม Run Pipeline ด้านล่าง (ไม่ยิง API อัตโนมัติ)",
      samplesEmpty:
        "กำลังรอรายการตัวอย่างจาก /api/proxy/sop/api/v1/samples (หรือเซิร์ฟเวอร์กำลังตื่นจากโหมดพัก)",
      selectedBadge: "เลือกแล้ว",
      recordScreenBtn: "อัดหน้าจอ",
      stopRecordingBtn: "หยุดอัดหน้าจอ",
      uploadVideoBtn: "อัปโหลด MP4 / WebM",
      extractingKeyframes: "กำลังดึงเฟรมภาพสำคัญในเบราว์เซอร์...",
      screenCaptureUnsupported:
        "เบราว์เซอร์นี้ไม่รองรับการอัดหน้าจอ กรุณาอัปโหลดไฟล์ MP4/WebM แทน",
      screenCaptureCancelled: "ยกเลิกการอัดหน้าจอแล้ว",
      privacyFooter:
        "ข้อมูลตัวอย่างสังเคราะห์ปลอดภัยตาม PDPA 100% · ไม่มีการเรียก *.onrender.com โดยตรง",
      runPipelineBtn: "Run Pipeline",
      runningPipelineBtn: "กำลังสตรีม SSE...",
      startingStream: "กำลังเชื่อมต่อ /api/proxy/sop/api/v1/analyze/stream...",
      pipelineTitle: "2. สถานะไปป์ไลน์ SSE 4 ขั้นตอน",
      stageExtracting: "1. ดึงขั้นตอน",
      stageSanitizing: "2. คัดกรอง PII",
      stageComposingSop: "3. สร้างคู่มือ SOP",
      stageVerifyingScript: "4. ตรวจสคริปต์",
      stageComplete: "เสร็จสมบูรณ์",
      fallbackBadge: "โหมดสำรองแบบ Deterministic",
      outputTitle: "ผลลัพธ์ SOP และสคริปต์ที่ผ่านการตรวจสอบ",
      tabSopDoc: "เอกสาร SOP",
      tabFlowchart: "ผังงาน (Flowchart)",
      tabScript: "สคริปต์อัตโนมัติ",
      tabSecrets: "ความลับ & .env",
      tabSteps: "ขั้นตอนทั้งหมด",
      hardcodedSecretsBadge: "ความลับในโค้ด",
      forbiddenOpsBadge: "คำสั่งต้องห้าม",
      verifiedPassed: "ผ่านการตรวจ AST / Schema",
      verifiedWarning: "ควรตรวจสอบเพิ่มเติม",
      flowchartTitle: "ผังงานเวิร์กโฟลว์ (Native Parser)",
      copy: "คัดลอก",
      copied: "คัดลอกแล้ว",
      download: "ดาวน์โหลด",
      viewDiagram: "ดูผังภาพ",
      viewSource: "ดูโค้ด Mermaid",
      noSecretsDetected: "ไม่พบข้อมูลลับหรือข้อมูลส่วนบุคคลในเวิร์กโฟลว์นี้",
      framesUnit: "เฟรม",
      keyframesUnit: "คีย์เฟรม",
      kbTotalUnit: "KB รวม",
      repairsUnit: "รอบซ่อม",
      tableStep: "ขั้นตอน",
      tableCategory: "ประเภท",
      tableEnvVar: "ตัวแปร .env",
      tableAction: "การกระทำ",
      tableUiTarget: "เป้าหมาย UI",
      tableExpectedResult: "ผลลัพธ์ที่คาดหวัง",
      tableRisk: "ความเสี่ยง",
    },
  },
};

export function getDictionary(lang: Lang): TranslationDictionary {
  return translations[lang];
}
