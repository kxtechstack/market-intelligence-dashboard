import React, { useState, useEffect, useMemo, useRef } from "react";
import { Sparkles, Bookmark, Share2, FileText, Send, Loader2, ArrowUpRight, AlertTriangle, Minus, ArrowDownRight, Pencil, Check, ArrowUp, ArrowRight, ArrowDown, Square, Trash2, CornerDownLeft, CornerDownRight, X, Filter, Search } from "lucide-react";
import { supabase } from "../lib/supabase";
import { SourceItem } from "./ForewardOutlookPane";
import { ChatSources } from "./ChatSources";
import { MarketGenieMarkdown } from "./ReportView";
import { MARKET_DYNAMICS_MODULE_ID, API_URL } from "../constants";
import NoteModal from "./NoteModal";

interface MarketDynamicsPaneProps {
  onReturn: () => void;
  clientId: string;
  industry: string;
  userId: string;
  clientName?: string;
  navigatedItemId?: string | null;
  onClearNavigatedItem?: () => void;
  onSetInitialQuery: (query: string) => void;
  onSwitchToDecisionIntelligence: (query: string, tab: string, label: string, returnLabel: string) => void;
}

interface ChatMessage {
  id: string;
  role: "user" | "model";
  text: string;
  timestamp: Date;
  sources?: (string | { title: string; url: string })[];
}

// Design helper functions copied exactly from ForewardOutlookPane
const getConfidenceColor = (confidence: string) => {
  const conf = (confidence || "").toLowerCase();
  if (conf.includes("high")) {
    return "#10b981"; // Green for High Confidence
  }
  if (conf.includes("medium")) {
    return "#eab308"; // Yellow for Medium Confidence
  }
  return "#f43f5e"; // Pinkish Red for Low Confidence
};

const getCategoryTagClass = (category: string) => {
  const cat = (category || "").toLowerCase();
  
  if (cat === "market intelligence") {
    return "bg-sky-50 border border-sky-200 text-sky-800";
  }
  if (cat === "corporate activity") {
    return "bg-slate-50 border border-slate-200 text-slate-800";
  }
  if (cat === "investment activity" || cat.includes("investment") || cat.includes("capital")) {
    return "bg-[#fffbeb] border border-[#fde68a] text-[#78350f]";
  }
  if (cat === "consumer & demand") {
    return "bg-rose-50 border border-rose-200 text-rose-800";
  }
  if (cat === "innovation & product" || cat.includes("innovation") || cat.includes("research")) {
    return "bg-emerald-50 border border-emerald-200 text-emerald-800";
  }
  if (cat === "regulatory & compliance" || cat.includes("compliance")) {
    return "bg-purple-50 border border-purple-200 text-purple-800";
  }
  if (cat === "macro & economic") {
    return "bg-indigo-50 border border-indigo-200 text-indigo-800";
  }
  if (cat === "leadership") {
    return "bg-teal-50 border border-teal-200 text-teal-800";
  }

  // Fallbacks
  if (cat.includes("research")) {
    return "bg-sky-50 border border-sky-200 text-sky-800";
  }
  if (cat.includes("patent")) {
    return "bg-purple-50 border border-purple-200 text-purple-800";
  }
  return "bg-slate-50 border border-slate-200 text-slate-800";
};

const mapToEightCategories = (src: { source_name: string; details: string; category: string }) => {
  const name = (src.source_name || "").toLowerCase();
  const desc = (src.details || "").toLowerCase();
  const cat = (src.category || "").toLowerCase();

  // 1. Leadership
  if (
    name.includes("executive") || name.includes("hire") || name.includes("depart") || name.includes("talent") || name.includes("leadership") || name.includes("board") || name.includes("officer") || name.includes("recruitment") || name.includes("search") ||
    desc.includes("executive") || desc.includes("hire") || desc.includes("depart") || desc.includes("talent") || desc.includes("leadership") || desc.includes("board") || desc.includes("officer") || desc.includes("recruitment") || desc.includes("search") ||
    cat.includes("talent") || cat.includes("leadership")
  ) {
    return "Leadership";
  }

  // 2. Regulatory & Compliance
  if (
    name.includes("regulatory") || name.includes("compliance") || name.includes("policy") || name.includes("amf") || name.includes("sec") || name.includes("law") || name.includes("rule") || name.includes("standard") || name.includes("audit") || name.includes("uspto") || name.includes("patent gazette") || name.includes("patent office") ||
    desc.includes("regulatory") || desc.includes("compliance") || desc.includes("policy") || desc.includes("amf") || desc.includes("sec") || desc.includes("law") || desc.includes("rule") || desc.includes("standard") || desc.includes("audit") || desc.includes("uspto") || desc.includes("patent gazette") || desc.includes("patent office") ||
    cat.includes("regulatory") || cat.includes("compliance") || cat.includes("policy")
  ) {
    return "Regulatory & Compliance";
  }

  // 3. Investment Activity
  if (
    name.includes("funding") || name.includes("venture") || name.includes("capital") || name.includes("series") || name.includes("investment") || name.includes("financial") || name.includes("m&a") || name.includes("acquisition") || name.includes("equity") ||
    desc.includes("funding") || desc.includes("venture") || desc.includes("capital") || desc.includes("series") || desc.includes("investment") || desc.includes("financial") || desc.includes("m&a") || desc.includes("acquisition") || desc.includes("equity") ||
    cat.includes("investment") || cat.includes("capital") || cat.includes("funding")
  ) {
    return "Investment Activity";
  }

  // 4. Macro & Economic
  if (
    name.includes("macro") || name.includes("economic") || name.includes("gdp") || name.includes("inflation") || name.includes("index") || name.includes("rate") || name.includes("currency") || name.includes("fiscal") ||
    desc.includes("macro") || desc.includes("economic") || desc.includes("gdp") || desc.includes("inflation") || desc.includes("index") || desc.includes("rate") || desc.includes("currency") || desc.includes("fiscal") ||
    cat.includes("macro") || cat.includes("economic")
  ) {
    return "Macro & Economic";
  }

  // 5. Consumer & Demand
  if (
    name.includes("consumer") || name.includes("demand") || name.includes("pricing") || name.includes("survey") || name.includes("market share") || name.includes("volume") || name.includes("retail") || name.includes("client") || name.includes("user") || name.includes("shopper") ||
    desc.includes("consumer") || desc.includes("demand") || desc.includes("pricing") || desc.includes("survey") || desc.includes("market share") || desc.includes("volume") || desc.includes("retail") || desc.includes("client") || desc.includes("user") || desc.includes("shopper") ||
    cat.includes("consumer") || cat.includes("demand")
  ) {
    return "Consumer & Demand";
  }

  // 6. Innovation & Product
  if (
    name.includes("patent") || name.includes("formulation") || name.includes("clinical") || name.includes("r&d") || name.includes("research & development") || name.includes("innovation") || name.includes("product") || name.includes("technology") || name.includes("tech") || name.includes("materials") || name.includes("pipeline") || name.includes("science") ||
    desc.includes("patent") || desc.includes("formulation") || desc.includes("clinical") || desc.includes("r&d") || desc.includes("research & development") || desc.includes("innovation") || desc.includes("product") || desc.includes("technology") || desc.includes("tech") || desc.includes("materials") || desc.includes("pipeline") || desc.includes("science") ||
    cat.includes("innovation") || cat.includes("product") || cat.includes("patent") || cat.includes("research") || cat.includes("tech")
  ) {
    return "Innovation & Product";
  }

  // 7. Corporate Activity
  if (
    name.includes("corporate") || name.includes("competitor") || name.includes("merger") || name.includes("business") || name.includes("conglomerate") || name.includes("brand") || name.includes("industry") || name.includes("firm") || name.includes("company") || name.includes("co") ||
    desc.includes("corporate") || desc.includes("competitor") || desc.includes("merger") || desc.includes("business") || desc.includes("conglomerate") || desc.includes("brand") || desc.includes("industry") || desc.includes("firm") || desc.includes("company") || desc.includes("co") ||
    cat.includes("corporate") || cat.includes("industry") || cat.includes("structure")
  ) {
    return "Corporate Activity";
  }

  // 8. Market Intelligence (Fallback)
  return "Market Intelligence";
};

const getCategoryLabel = (cat: string) => {
  if (!cat) return "";
  const mapping: Record<string, string> = {
    "funding & investment": "Funding & Investment",
    "industry structure": "Industry Structure",
    "talent movement": "Talent Movement",
    "macro & economic": "Macro & Economic",
    "tech adoption": "Tech Adoption"
  };
  return mapping[cat.toLowerCase()] || cat.charAt(0).toUpperCase() + cat.slice(1);
};

const getMainCategoryTagClass = (category: string) => {
  const cat = (category || "").toLowerCase();
  if (cat.includes("funding") || cat.includes("investment")) {
    return "bg-amber-50 border border-amber-200 text-amber-800";
  }
  if (cat.includes("industry") || cat.includes("structure")) {
    return "bg-blue-50 border border-blue-200 text-blue-800";
  }
  if (cat.includes("talent") || cat.includes("movement")) {
    return "bg-emerald-50 border border-emerald-200 text-emerald-800";
  }
  if (cat.includes("macro") || cat.includes("economic")) {
    return "bg-indigo-50 border border-indigo-200 text-indigo-800";
  }
  if (cat.includes("tech") || cat.includes("adoption")) {
    return "bg-purple-50 border border-purple-200 text-purple-800";
  }
  if (cat.includes("consumer")) {
    return "bg-rose-50 border border-rose-200 text-rose-800";
  }
  if (cat.includes("technology")) {
    return "bg-purple-50 border border-purple-200 text-purple-800";
  }
  if (cat.includes("supply") || cat.includes("chain")) {
    return "bg-orange-50 border border-orange-200 text-orange-800";
  }
  if (cat.includes("product")) {
    return "bg-teal-50 border border-teal-200 text-teal-800";
  }
  if (cat.includes("sustainability")) {
    return "bg-emerald-50 border border-emerald-200 text-emerald-800";
  }
  return "bg-slate-50 border border-slate-200 text-slate-800";
};

const formatTerm = (term: string) => {
  return (term || "").replace("-Term", " term").trim();
};

const getTagStyles = (tagColor: string) => {
  switch (tagColor) {
    case "rose":
      return "bg-[#fff0f0] border border-[#fecaca] text-[#821c1c]";
    case "amber":
      return "bg-[#fffbeb] border border-[#fde68a] text-[#78350f]";
    case "blue":
      return "bg-[#e0f2fe] border border-[#bae6fd] text-[#0369a1]";
    case "emerald": return "bg-emerald-50 border border-emerald-200 text-emerald-800";
    case "violet": return "bg-violet-50 border border-violet-200 text-violet-800";
    case "indigo": return "bg-indigo-50 border border-indigo-200 text-indigo-800";
    case "cyan": return "bg-cyan-50 border border-cyan-200 text-cyan-800";
    case "sky": return "bg-sky-50 border border-sky-200 text-sky-800";
    case "orange": return "bg-orange-50 border border-orange-200 text-orange-800";
    case "purple": return "bg-purple-50 border border-purple-200 text-purple-800";
    case "teal": return "bg-teal-50 border border-teal-200 text-teal-800";
    case "yellow": return "bg-yellow-50 border border-yellow-200 text-yellow-800";
    case "slate": return "bg-slate-50 border border-slate-200 text-slate-800";
    case "red": return "bg-red-50 border border-red-200 text-red-800";
    case "fuchsia": return "bg-fuchsia-50 border border-fuchsia-200 text-fuchsia-800";
    case "lime": return "bg-lime-50 border border-lime-200 text-lime-800";
    default: return "bg-zinc-50 border border-zinc-200 text-zinc-800";
  }
};

const getRelevanceTagClass = (relevance?: string) => {
  const rel = (relevance || "").toLowerCase();
  if (rel.includes("critical")) return "bg-red-50 text-red-700 border-red-200/80";
  if (rel.includes("high")) return "bg-orange-50 text-orange-700 border-orange-200/80";
  if (rel.includes("medium")) return "bg-amber-50 text-amber-700 border-amber-200/80";
  if (rel.includes("low")) return "bg-emerald-50 text-emerald-700 border-emerald-200/80";
  return "bg-zinc-50 text-zinc-600 border-zinc-200/80";
};

interface SignalDetailData {
  id?: string;
  title: string;
  category: string;
  sector: string;
  term: "Near-Term" | "Mid-Term" | "Long-Term";
  impact_level: "Critical" | "High" | "Medium" | "Low";
  confidence: "High" | "Medium" | "Low";
  summary: string;
  business_impact: string[];
  sources: SourceItem[];
  country: string;
  last_enriched_at?: string;
  created_at?: string;
}

const SUBMODULE_SUMMARIES: Record<string, string> = {};

const getSubmoduleIconInfo = (name: string) => {
  const n = name.toLowerCase();
  if (n.includes("funding") || n.includes("investment")) return { type: "up-right" as const, color: "text-emerald-600" };
  if (n.includes("industry") || n.includes("structure")) return { type: "warning" as const, color: "text-amber-600" };
  if (n.includes("talent") || n.includes("movement")) return { type: "up-right" as const, color: "text-emerald-600" };
  if (n.includes("macro") || n.includes("economic")) return { type: "minus" as const, color: "text-zinc-400" };
  if (n.includes("tech") || n.includes("adoption")) return { type: "down-right" as const, color: "text-zinc-400" };
  return { type: "minus" as const, color: "text-zinc-400" };
};

const getSubmoduleSummary = (name: string) => {
  const n = name.toUpperCase();
  return SUBMODULE_SUMMARIES[n] || "Monitoring activity within this dimension. Strategic indicators suggest stable progression with periodic evaluations required to maintain competitive positioning.";
};

const SIGNAL_DETAILS: Record<string, SignalDetailData> = {};

const parseSignalDate = (src: any): number => {
  if (!src) return 0;
  const raw = src.rawDate || src.published_date || src.last_enriched_at || src.created_at || src.source_published_date;
  if (raw) {
    const t = new Date(raw).getTime();
    if (!isNaN(t) && t > 0) return t;
  }
  
  if (typeof src.date === "string" && src.date.trim()) {
    const str = src.date.trim();
    const m = str.match(/^([A-Za-z]{3,9})\s+(\d{1,2})(?:,?\s*(\d{4}))?$/);
    if (m) {
      const monthNames = ["jan","feb","mar","apr","may","jun","jul","aug","sep","oct","nov","dec"];
      const monthIdx = monthNames.findIndex(mn => m[1].toLowerCase().startsWith(mn));
      if (monthIdx !== -1) {
        const day = parseInt(m[2], 10);
        const year = m[3] ? parseInt(m[3], 10) : 2026;
        return new Date(year, monthIdx, day).getTime();
      }
    }
    const direct = new Date(str).getTime();
    if (!isNaN(direct) && direct > 0) return direct;
  }
  return 0;
};

const getSignalDetails = (sig: {title: string; desc: string}, selectedCategory: string) => {
  if (SIGNAL_DETAILS[sig.title]) {
    return SIGNAL_DETAILS[sig.title];
  }

  // Generate deterministic number of sources/signals between 1 and 5
  // Using a simple hash function so it's always consistent for the same title
  let hash = 0;
  for (let i = 0; i < sig.title.length; i++) {
    hash = sig.title.charCodeAt(i) + ((hash << 5) - hash);
  }
  const numSources = Math.abs(hash % 5) + 1; // 1, 2, 3, 4, or 5

  const sourceTemplates = [
    {
      source_name: sig.title,
      category: "Innovation" as const,
      details_suffix: "highlighting structural shifts and consumer volume deviations."
    },
    {
      source_name: "Capital Markets Analysis",
      category: "Capital investment" as const,
      details_suffix: "noting aggressive capital reallocation toward high-growth niches."
    },
    {
      source_name: "Industry Intelligence Report",
      category: "Research & Development" as const,
      details_suffix: "documenting shelf-space expansions and regional distributor audits."
    },
    {
      source_name: "Retail Intelligence Monthly",
      category: "Innovation" as const,
      details_suffix: "documenting shelf-space expansions and regional distributor audits."
    },
    {
      source_name: "Clinical Skincare Journal",
      category: "Research & Development" as const,
      details_suffix: "verifying compound stability and user-perceived efficacy profiles."
    }
  ];

  const generatedSources = Array.from({ length: numSources }).map((_, index) => {
    const template = sourceTemplates[index % sourceTemplates.length];
    // Dates can be staggered slightly
    const day = 21 - index * 2;
    const dateStr = `Jul ${day < 10 ? '0' + day : day}`;
    
    return {
      id: `dynamic-s-${index + 1}-${Math.abs(hash).toString(36)}`,
      source_name: template.source_name,
      details: index === 0 
        ? sig.desc 
        : `${sig.title.slice(0, 50)}...: ${template.details_suffix} Observed in real-time tracking streams.`,
      category: template.category,
      date: dateStr
    };
  });

  return {
    title: sig.title,
    category: selectedCategory,
    term: (Math.abs(hash) % 3 === 0 ? "Near-Term" : Math.abs(hash) % 3 === 1 ? "Mid-Term" : "Long-Term") as "Near-Term" | "Mid-Term" | "Long-Term",
    impact_level: (Math.abs(hash) % 3 === 0 ? "High" : Math.abs(hash) % 3 === 1 ? "Medium" : "Low") as "High" | "Medium" | "Low",
    confidence: (Math.abs(hash) % 2 === 0 ? "High" : "Medium") as "High" | "Medium",
    summary: sig.desc,
    business_impact: [],
    sources: generatedSources,
    country: ""
  };
};

interface SignalContent {
  id?: string;
  title: string;
  desc: string;
  short_summary?: string;
  last_enriched_at?: string;
  created_at?: string;
  source_published_date?: string;
  signal_count?: number;
  relevance_level_live?: string;
  relevance_level?: string;
  impact_level?: string;
}

interface SignalGridItem {
  category: string;
  status: string;
  iconType: "up-right" | "up" | "right" | "down" | "down-right" | "minus" | "warning";
  iconColor: string;
  contents: SignalContent[][];
  signalsCount: number | null;
}

const RICH_SIGNALS: SignalGridItem[] = [];

const SPARSE_SIGNALS: SignalGridItem[] = [];

const getSnapshotChipClass = (color: string) => {
  switch (color) {
    case "green": return "bg-emerald-50 border border-emerald-200 text-emerald-700";
    case "amber": return "bg-amber-50 border border-amber-200 text-amber-700";
    case "red":   return "bg-rose-50 border border-rose-200 text-rose-700";
    case "blue":  return "bg-blue-50 border border-blue-200 text-blue-700";
    default:      return "bg-zinc-50 border border-zinc-200 text-zinc-600";
  }
};

const getSnapshotIconClass = (color: string) => {
  switch (color) {
    case "green": return "text-emerald-600 bg-emerald-50";
    case "amber": return "text-amber-600 bg-amber-50";
    case "red":   return "text-rose-600 bg-rose-50";
    case "blue":  return "text-blue-600 bg-blue-50";
    default:      return "text-zinc-500 bg-zinc-50";
  }
};

const getStatusIcon = (iconType: string, iconColor: string) => {
  const iconClass = `${iconColor} w-4 h-4 shrink-0`;
  switch (iconType) {
    case "up-right":
      return <ArrowUpRight className={iconClass} strokeWidth={2.4} />;
    case "up":
      return <ArrowUp className={iconClass} strokeWidth={2.4} />;
    case "right":
      return <ArrowRight className={iconClass} strokeWidth={2.4} />;
    case "down":
      return <ArrowDown className={iconClass} strokeWidth={2.4} />;
    case "down-right":
      return <ArrowDownRight className={iconClass} strokeWidth={2.4} />;
    case "minus":
      return <Minus className={iconClass} strokeWidth={2.4} />;
    case "warning":
      return <AlertTriangle className={iconClass} strokeWidth={2.4} />;
    default:
      return <ArrowUpRight className={iconClass} strokeWidth={2.4} />;
  }
};

export default function MarketDynamicsPane({ 
  onReturn,
  clientId,
  industry,
  userId,
  clientName,
  navigatedItemId,
  onClearNavigatedItem,
  onSetInitialQuery,
  onSwitchToDecisionIntelligence,
}: MarketDynamicsPaneProps) {
  const [snapshot, setSnapshot] = useState<any>(null);
  const [snapshotLoading, setSnapshotLoading] = useState(true);
  const [enabledSubmodules, setEnabledSubmodules] = useState<Map<string, string>>(new Map());
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);

  const [resolvedClientName, setResolvedClientName] = useState(clientName || "");
  useEffect(() => {
    if (clientName) {
      setResolvedClientName(clientName);
      return;
    }
    if (!resolvedClientName && clientId) {
      supabase.from("clients").select("company_name").eq("id", clientId).maybeSingle().then(({ data }) => {
        if (data?.company_name) setResolvedClientName(data.company_name);
      });
    }
  }, [clientName, clientId]);
  const displayClientName = resolvedClientName || clientName || "our business";

  const formatSimilarDate = (d?: string) => {
    if (!d) return "";
    try {
      const parsed = new Date(d);
      if (!isNaN(parsed.getTime())) {
        return parsed.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
      }
      return d;
    } catch {
      return d;
    }
  };

  useEffect(() => {
    async function loadEnabledSubmodules() {
      if (!clientId) return;
      try {
        const { data, error } = await supabase
          .schema("admin")
          .from("client_signals")
          .select(`
            is_enabled,
            signals!inner (
              submodule_id,
              module_id,
              submodules (
                submodule_name
              )
            )
          `)
          .eq("client_id", clientId)
          .eq("is_enabled", true)
          .eq("signals.module_id", MARKET_DYNAMICS_MODULE_ID);

        if (error) throw error;

        const subMap = new Map<string, string>();
        (data || []).forEach((row: any) => {
          const sig = Array.isArray(row.signals) ? row.signals[0] : row.signals;
          const subId = sig?.submodule_id;
          const subName = sig?.submodules?.submodule_name;
          if (subId && subName) subMap.set(subId, subName);
        });
        setEnabledSubmodules(subMap);
      } catch (err) {
        console.error("Failed to load enabled submodules:", err);
        setEnabledSubmodules(new Map());
      }
    }
    loadEnabledSubmodules();
  }, [clientId]);

  useEffect(() => {
    async function loadSnapshot() {
      if (!clientId) return;
      setSnapshotLoading(true);
      try {
        let res = await fetch(`${API_URL}/daily-snapshot/${clientId}?moduleId=${MARKET_DYNAMICS_MODULE_ID}`);
        let data = await res.json();
        let snap = (data.snapshots || [])[0];

        if (!snap) {
          res = await fetch(`${API_URL}/daily-snapshot-latest/${clientId}?moduleId=${MARKET_DYNAMICS_MODULE_ID}`);
          data = await res.json();
          snap = (data.snapshots || [])[0];
        }
        setSnapshot(snap || null);
      } catch (err) {
        console.error("Failed to load daily snapshot:", err);
        setSnapshot(null);
      } finally {
        setSnapshotLoading(false);
      }
    }
    loadSnapshot();
  }, [clientId]);

  const [activeTab, setActiveTab] = useState<string>("insights");
  const [activeActivityTab, setActiveActivityTab] = useState("Funding & Investment Activity");
  const [isSourcesExpanded, setIsSourcesExpanded] = useState<boolean>(true);
  const [isReferencesExpanded, setIsReferencesExpanded] = useState<boolean>(false);
  const cachedData = useMemo(() => {
    if (!clientId) return null;
    try {
      const stored = sessionStorage.getItem(`market_dynamics_cache_${clientId}`);
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  }, [clientId]);

  const [richSignals, setRichSignals] = useState<SignalGridItem[]>(() => cachedData?.richSignals || []);
  const [marketInsights, setMarketInsights] = useState<any[]>(() => cachedData?.marketInsights || []);
  const [isLoading, setIsLoading] = useState(() => !cachedData || !cachedData.richSignals?.length);
  const [signalSubCardTitles, setSignalSubCardTitles] = useState<Record<string, string[]>>(() => cachedData?.signalSubCardTitles || {});
  const [activeSubOptionIndex, setActiveSubOptionIndex] = useState<number>(0);

  const [selectedGridSignal, setSelectedGridSignal] = useState<SignalContent | null>(null);
  const [selectedInsightId, setSelectedInsightId] = useState<string | null>(null);
  const pendingFocusSignalIdRef = useRef<string | null>(null);
  const [pendingFocusSignalId, setPendingFocusSignalId] = useState<string | null>(null);
  const [focusTrigger, setFocusTrigger] = useState(0);

  const [isBookmarked, setIsBookmarked] = useState<Record<string, boolean>>({});
  const [hiddenIds, setHiddenIds] = useState<Record<string, boolean>>({});
  const [lastHiddenInsight, setLastHiddenInsight] = useState<any | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [activeSignalDetail, setActiveSignalDetail] = useState<SignalDetailData | null>(null);
  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const [selectedSignalId, setSelectedSignalId] = useState<string | null>(null);

  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({ 0: true });
  const [expandedSignals, setExpandedSignals] = useState<Record<string, boolean>>({});
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [visibleCount, setVisibleCount] = useState<number>(5);

  const availableTabs = useMemo(() => {
    const backendTabs = Object.keys(signalSubCardTitles);
    if (backendTabs.length > 0) return backendTabs;
    if (enabledSubmodules.size > 0) return Array.from(enabledSubmodules.values());
    return ["Funding & Investment Activity", "Industry Structure Changes", "Technology Adoption Signals"];
  }, [signalSubCardTitles, enabledSubmodules]);

  useEffect(() => {
    if (availableTabs.length > 0) {
      if (!selectedCategory || !availableTabs.includes(selectedCategory)) {
        const defaultTab = availableTabs.find(t => t.toLowerCase().includes("funding")) || availableTabs[0];
        setSelectedCategory(defaultTab);
        setActiveActivityTab(defaultTab);
      } else if (activeActivityTab !== selectedCategory) {
        setActiveActivityTab(selectedCategory);
      }
    }
  }, [availableTabs, selectedCategory]);

  const handleTabClick = (tab: string) => {
    setActiveActivityTab(tab);
    setSelectedCategory(tab);
    setActiveSubOptionIndex(0);
    setExpandedCards({ 0: true });
    setVisibleCount(5);
  };

  const handleSubOptionClick = (subIndex: number) => {
    setActiveSubOptionIndex(subIndex);
    setExpandedCards(prev => {
      const wasOpen = prev[subIndex] !== undefined ? !!prev[subIndex] : subIndex === 0;
      return { ...prev, [subIndex]: !wasOpen };
    });
    const subContents = currentCategoryData?.contents[subIndex];
    if (subContents && subContents.length > 0) {
      setSelectedGridSignal(subContents[0]);
    }
  };

  useEffect(() => {
    setVisibleCount(5);
  }, [selectedCategory]);

  useEffect(() => {
    if (!navigatedItemId || marketInsights.length === 0) return;

    (async () => {
      try {
        // First check if it's a signal id in market_dynamics_signals
        const { data, error } = await supabase
          .from("market_dynamics_signals")
          .select("insight_id, published_date, created_at")
          .eq("id", navigatedItemId)
          .limit(1)
          .maybeSingle();

        if (!error && data?.insight_id) {
          pendingFocusSignalIdRef.current = navigatedItemId;
          setPendingFocusSignalId(navigatedItemId);
          setSearchQuery("");
          setSelectedInsightId(data.insight_id);
          setFocusTrigger((n) => n + 1);
          return;
        }
      } catch (err) {
        console.error("Failed to resolve MD signal -> insight:", err);
      }

      // If not a signal ID, check if it matches an insight ID directly
      const isInsightId = marketInsights.some(mi => mi.id === navigatedItemId);
      if (isInsightId) {
        setSelectedInsightId(navigatedItemId);
        setPendingFocusSignalId(null);
      }
    })().finally(() => {
      if (onClearNavigatedItem) onClearNavigatedItem();
    });
  }, [navigatedItemId, marketInsights]);

  useEffect(() => {
    async function fetchMarketDynamics() {
      if (richSignals.length === 0) {
        setIsLoading(true);
      }
      try {
        // Fetch enabled signal configuration and market insights in parallel
        const [enabledSignalsRes, insightsRes] = await Promise.all([
          Promise.resolve(
            supabase
              .schema("admin")
              .from("client_signals")
              .select(`
                id,
                signal_id,
                is_enabled,
                signal:signals(
                  id,
                  signal_name,
                  module_id,
                  submodule_id,
                  submodule:submodules(
                    id,
                    submodule_name,
                    module_id
                  )
                )
              `)
              .eq("client_id", clientId)
              .eq("is_enabled", true)
          ).catch(err => ({ data: null, error: err })),
          Promise.resolve(
            supabase
              .from("market_insights_live")
              .select("*")
              .eq("module_id", MARKET_DYNAMICS_MODULE_ID)
              .eq("client_id", clientId)
          ).catch(err => ({ data: null, error: err }))
        ]);

        const enabledSignalsData = enabledSignalsRes?.data || [];
        const insightsData = insightsRes?.data || [];

        // Filter for this specific module ID locally
        const enabledSignals = (enabledSignalsData || [])
          .filter((cs: any) => cs.signal?.module_id === MARKET_DYNAMICS_MODULE_ID)
          .sort((a: any, b: any) => {
            const subA = a.signal?.submodule?.submodule_name || "";
            const subB = b.signal?.submodule?.submodule_name || "";
            if (subA !== subB) return subA.localeCompare(subB);
            return (a.signal?.signal_name || "").localeCompare(b.signal?.signal_name || "");
          });

        setMarketInsights(insightsData || []);

        if (enabledSignals.length > 0) {
          // Group enabled signals by submodule
          const submodulesMap: Record<string, { name: string, signals: any[] }> = {};
          enabledSignals.forEach((cs: any) => {
            const sm = cs.signal?.submodule;
            if (sm && sm.id) {
              if (!submodulesMap[sm.id]) {
                submodulesMap[sm.id] = { name: sm.submodule_name, signals: [] };
              }
              submodulesMap[sm.id].signals.push(cs.signal);
            }
          });

          const newRichSignals: SignalGridItem[] = [];
          const newSubCardTitles: Record<string, string[]> = {};

          Object.entries(submodulesMap).forEach(([smId, smData]) => {
            const submoduleName = smData.name;
            const submoduleSignals = smData.signals;
            
            // Map insights to these signals
            const titles: string[] = submoduleSignals.map(s => s.signal_name);
            const contents: SignalContent[][] = submoduleSignals.map(signal => {
               return (insightsData || [])
                 .filter(item => item.signal_id === signal.id)
                 .sort((a, b) => {
                   const dateA = new Date(a.last_enriched_at || a.created_at || a.source_published_date || 0).getTime();
                   const dateB = new Date(b.last_enriched_at || b.created_at || b.source_published_date || 0).getTime();
                   return dateB - dateA;
                 })
                 .map(item => ({
                   id: item.id,
                   title: item.title || item.summary || "",
                   desc: item.summary || "",
                   short_summary: item.short_summary || "",
                   last_enriched_at: item.last_enriched_at,
                   created_at: item.created_at,
                   source_published_date: item.source_published_date,
                   signal_count: item.signal_count !== undefined && item.signal_count !== null 
                     ? Number(item.signal_count) 
                     : (Array.isArray(item.sources) ? item.sources.length : 1),
                   relevance_level_live: item.relevance_level_live || item.relevance_level || item.impact_level || "Medium",
                   impact_level: item.impact_level || item.relevance_level_live || item.relevance_level || "Medium"
                 }));
            });

            const iconInfo = getSubmoduleIconInfo(submoduleName);

            newRichSignals.push({
              category: submoduleName.toUpperCase(),
              status: "Stable", 
              iconType: iconInfo.type, 
              iconColor: iconInfo.color, 
              contents,
              signalsCount: contents.flat().length
            });

            newSubCardTitles[submoduleName] = titles;
          });

          setRichSignals(newRichSignals);
          setSignalSubCardTitles(newSubCardTitles);
          try {
            sessionStorage.setItem(`market_dynamics_cache_${clientId}`, JSON.stringify({
              richSignals: newRichSignals,
              signalSubCardTitles: newSubCardTitles,
              marketInsights: insightsData
            }));
          } catch (e) {
            console.warn("Failed to cache in sessionStorage", e);
          }
          
          if (newRichSignals.length > 0) {
            const firstSubmoduleName = Object.values(submodulesMap)[0].name;
            setSelectedCategory(firstSubmoduleName);
          }
        }
      } catch (err) {
        console.warn("Notice: Unable to fetch live market dynamics, checking cache fallback:", err);
        try {
          const cached = sessionStorage.getItem(`market_dynamics_cache_${clientId}`);
          if (cached) {
            const parsed = JSON.parse(cached);
            if (parsed.richSignals) setRichSignals(parsed.richSignals);
            if (parsed.signalSubCardTitles) setSignalSubCardTitles(parsed.signalSubCardTitles);
            if (parsed.marketInsights) setMarketInsights(parsed.marketInsights);
          }
        } catch (cacheErr) {
          console.warn("Failed to read market dynamics cache", cacheErr);
        }
      } finally {
        setIsLoading(false);
      }
    }

    fetchMarketDynamics();
  }, [clientId]);

  useEffect(() => {
    let cancelled = false;

    if (!selectedInsightId) {
      setActiveSignalDetail(null);
      return;
    }

    async function fetchSignalDetails() {
      setActiveSignalDetail(null);
      setIsDetailLoading(true);
      try {
        const insight = marketInsights.find(mi => mi.id === selectedInsightId);
        if (!insight || cancelled) {
          if (!insight) setIsDetailLoading(false);
          return;
        }

        const { data: signalsData, error: signalsError } = await supabase
          .from("market_dynamics_signals")
          .select("*")
          .eq("insight_id", selectedInsightId);

        if (cancelled) return;
        if (signalsError) throw signalsError;

        const mappedSources = (signalsData || []).map(s => ({
          id: s.id,
          source_name: s.signal_title || "Signal",
          details: s.summary || "",
          category: (s.category || "General") as any,
          date: (s.last_enriched_at || s.published_date) ? new Date(s.last_enriched_at || s.published_date).toLocaleDateString("en-US", { month: "short", day: "2-digit" }) : "Jul 23",
          rawDate: s.last_enriched_at || s.published_date || s.created_at || null,
          organization: s.organization,
          source_url: s.source_url
        })).sort((a, b) => parseSignalDate(b) - parseSignalDate(a));

        const detail: SignalDetailData = {
          id: insight.id,
          title: insight.title || insight.summary || "",
          category: insight.category || "General",
          sector: insight.category || "General",
          term: (insight.ring === "long_term" ? "Long-Term" : insight.ring === "mid_term" ? "Mid-Term" : "Near-Term") as any,
          impact_level: (() => {
            const rel = (insight.relevance_level_live || "").toLowerCase();
            if (rel === "critical") return "Critical";
            if (rel === "high") return "High";
            if (rel === "medium") return "Medium";
            if (rel === "low") return "Low";
            return "Medium";
          })() as any,
          confidence: (() => {
            const conf = (insight.write_up?.confidence || "").toLowerCase();
            if (conf === "high") return "High";
            if (conf === "medium") return "Medium";
            if (conf === "low") return "Low";
            return "High";
          })() as any,
          summary: insight.summary || "",
          business_impact: (() => {
            const bi = insight.business_impact;
            if (!bi) return [];
            if (typeof bi === 'string') {
              try {
                return JSON.parse(bi);
              } catch (e) {
                return [bi];
              }
            }
            return Array.isArray(bi) ? bi : [];
          })(),
          sources: mappedSources,
          country: insight.country || "",
          last_enriched_at: insight.last_enriched_at,
          created_at: insight.created_at
        };

        if (cancelled) return;
        setActiveSignalDetail(detail);

        if (mappedSources.length > 0) {
          const focusId = pendingFocusSignalIdRef.current;
          if (focusId) {
            const target = mappedSources.find(s => s.id === focusId);
            if (target) {
              setIsSourcesExpanded(true);
              setSelectedSignalId(target.id);
              pendingFocusSignalIdRef.current = null;
              setPendingFocusSignalId(null);

              const scrollAndHighlight = () => {
                const el = document.getElementById(`signal-card-${target.id}`);
                if (el) {
                  el.scrollIntoView({ behavior: "smooth", block: "center" });
                  el.classList.add("ring-2", "ring-[#2d39d2]", "ring-offset-2");
                  setTimeout(() => {
                    el.classList.remove("ring-2", "ring-[#2d39d2]", "ring-offset-2");
                  }, 2500);
                  return true;
                }
                return false;
              };

              requestAnimationFrame(() => {
                if (!scrollAndHighlight()) {
                  setTimeout(scrollAndHighlight, 120);
                }
                setTimeout(scrollAndHighlight, 350);
              });
              return;
            }
          }
          if (!selectedSignalId || !mappedSources.some(s => s.id === selectedSignalId)) {
            setSelectedSignalId(mappedSources[0].id);
          }
        }
      } catch (err) {
        if (!cancelled) {
          console.error("Error fetching signal details:", err);
        }
      } finally {
        if (!cancelled) {
          setIsDetailLoading(false);
        }
      }
    }

    fetchSignalDetails();

    return () => {
      cancelled = true;
    };
    }, [selectedInsightId, marketInsights, focusTrigger]);

  // Filter states
  const [searchQuery, setSearchQuery] = useState("");
  const [impactFilter, setImpactFilter] = useState<"All" | "Critical" | "High" | "Medium" | "Low">("All");
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);

  // Date states (retained for identical design/functionality)
  const [startDateStr, setStartDateStr] = useState(() => sessionStorage.getItem("market_dynamics_start_date") || "");
  const [endDateStr, setEndDateStr] = useState(() => sessionStorage.getItem("market_dynamics_end_date") || "");
  const [defaultStartDate, setDefaultStartDate] = useState("");
  const [defaultEndDate, setDefaultEndDate] = useState("");
  const [isEditingDates, setIsEditingDates] = useState(false);

  const hasActiveFilters = 
    searchQuery.trim() !== "" || 
    impactFilter !== "All" || 
    startDateStr !== defaultStartDate || 
    endDateStr !== defaultEndDate;

  useEffect(() => {
    if (selectedInsightId) {
      const targetCategoryData = richSignals.find(s => 
        s.contents.flat().some(content => content.id === selectedInsightId)
      );
      if (targetCategoryData) {
        const rawName = Object.keys(signalSubCardTitles).find(k => k.toUpperCase() === targetCategoryData.category) || targetCategoryData.category;
        setSelectedCategory(prev => prev.toUpperCase() !== rawName.toUpperCase() ? rawName : prev);
      }
      
      if (!pendingFocusSignalIdRef.current) {
        setTimeout(() => {
          const el = document.getElementById(`signal-card-${selectedInsightId}`);
          if (el) {
            el.scrollIntoView({ behavior: "smooth", block: "center" });
          }
        }, 150);
      }
    }
  }, [selectedInsightId, richSignals, signalSubCardTitles, startDateStr, endDateStr]);

  const autoExpandProcessedRef = useRef<string | null>(null);

  // Auto-expand date filter if the user clicks a similar article that falls outside current range
  useEffect(() => {
    if (selectedInsightId && marketInsights.length > 0 && startDateStr && endDateStr) {
      if (autoExpandProcessedRef.current === selectedInsightId) {
        return;
      }
      autoExpandProcessedRef.current = selectedInsightId;

      const insight = marketInsights.find(mi => mi.id === selectedInsightId);
      if (insight) {
        const effectiveDate = insight.last_enriched_at || insight.created_at;
        if (effectiveDate) {
          const pubDateStr = effectiveDate.split('T')[0];
          let updatedStart = startDateStr;
          let updatedEnd = endDateStr;
          let changed = false;

          if (pubDateStr < startDateStr) {
            updatedStart = pubDateStr;
            changed = true;
          }
          if (pubDateStr > endDateStr) {
            updatedEnd = pubDateStr;
            changed = true;
          }

          if (changed) {
            setStartDateStr(updatedStart);
            setEndDateStr(updatedEnd);
            sessionStorage.setItem("market_dynamics_start_date", updatedStart);
            sessionStorage.setItem("market_dynamics_end_date", updatedEnd);
          }
        }
      }
    }
  }, [selectedInsightId, marketInsights, startDateStr, endDateStr]);

  // Load fallback dates matching Policy & Risk Monitor defaults
  useEffect(() => {
    const today = new Date();
    
    const formatDate = (d: Date) => {
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return `${year}-${month}-${day}`;
    };

    let minStr = "";
    if (marketInsights && marketInsights.length > 0) {
      const earliest = marketInsights.reduce((min, insight) => {
        const effectiveDate = insight.last_enriched_at || insight.created_at || insight.source_published_date;
        if (!effectiveDate) return min;
        const d = new Date(effectiveDate);
        if (isNaN(d.getTime())) return min;
        return d < min ? d : min;
      }, new Date());
      minStr = formatDate(earliest);
    } else {
      const past = new Date();
      past.setFullYear(today.getFullYear() - 5); // 5 years back fallback
      minStr = formatDate(past);
    }
    
    const maxStr = formatDate(today);

    setDefaultStartDate(minStr);
    setDefaultEndDate(maxStr);

    // Only set initial state if not already in sessionStorage
    if (!sessionStorage.getItem("market_dynamics_start_date")) {
      setStartDateStr(minStr);
    }
    if (!sessionStorage.getItem("market_dynamics_end_date")) {
      setEndDateStr(maxStr);
    }
  }, [marketInsights]);

  const todayStr = useMemo(() => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }, []);

  const formattedDateRange = useMemo(() => {
    if (!startDateStr || !endDateStr) return "Loading...";
    const formatDate = (dateStr: string) => {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      const utcDate = new Date(d.getTime() + d.getTimezoneOffset() * 60000);
      return utcDate.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    };
    return `${formatDate(startDateStr)} – ${formatDate(endDateStr)}`;
  }, [startDateStr, endDateStr]);

  const filteredMarketInsights = useMemo(() => {
    return marketInsights.filter(insight => {
      if (hiddenIds[insight.id]) return false;
      const effectiveDate = insight.last_enriched_at || insight.created_at;
      if (startDateStr && endDateStr && effectiveDate) {
        const dateStr = effectiveDate.split('T')[0];
        if (!(dateStr >= startDateStr && dateStr <= endDateStr)) return false;
      }
      if (searchQuery.trim() !== "") {
        const q = searchQuery.toLowerCase();
        const matchesTitle = (insight.title || insight.summary || "").toLowerCase().includes(q);
        const matchesSummary = (insight.summary || "").toLowerCase().includes(q);
        if (!matchesTitle && !matchesSummary) return false;
      }
      if (impactFilter !== "All") {
        const rel = (insight.relevance_level_live || "").toLowerCase();
        if (rel !== impactFilter.toLowerCase()) return false;
      }
      return true;
    });
  }, [marketInsights, hiddenIds, startDateStr, endDateStr, searchQuery, impactFilter]);

  const filteredRichSignals = useMemo(() => {
    const validIds = new Set(filteredMarketInsights.map(mi => mi.id));
    return richSignals.filter(signal => {
      const allInsights = signal.contents.flat();
      if (allInsights.length === 0) return true;
      return allInsights.some(insight => validIds.has(insight.id));
    }).map(signal => {
      const filteredContents = signal.contents.map(group =>
        group.filter(insight => validIds.has(insight.id))
      );
      return {
        ...signal,
        contents: filteredContents,
        signalsCount: filteredContents.flat().length
      };
    });
  }, [richSignals, filteredMarketInsights]);

  const activeGridSignals = useMemo(() => {
    return filteredRichSignals;
  }, [filteredRichSignals]);

  const currentCategoryData = useMemo(() => {
    const cat = (selectedCategory || activeActivityTab || "").toUpperCase();
    if (!cat) return activeGridSignals[0] || null;
    return activeGridSignals.find(s => s.category === cat) ||
           activeGridSignals.find(s => s.category.includes(cat) || cat.includes(s.category)) ||
           activeGridSignals[0] || null;
  }, [activeGridSignals, selectedCategory, activeActivityTab]);

  const currentSubCardTitles = useMemo(() => {
    const cat = selectedCategory || activeActivityTab;
    if (!cat) return [];
    const direct =
      signalSubCardTitles[cat] ||
      signalSubCardTitles[cat.charAt(0).toUpperCase() + cat.slice(1).toLowerCase()] ||
      signalSubCardTitles[cat.toUpperCase()];
    if (direct) return direct;
    const found = Object.entries(signalSubCardTitles).find(([k]) => 
      k.toLowerCase() === cat.toLowerCase() ||
      k.toLowerCase().includes(cat.toLowerCase()) ||
      cat.toLowerCase().includes(k.toLowerCase())
    );
    return found ? found[1] : [];
  }, [selectedCategory, activeActivityTab, signalSubCardTitles]);

  const getSectionTitle = (category: string) => {
    const cat = category.toLowerCase();
    if (cat.includes("funding") || cat.includes("investment")) return "Funding & Investment";
    if (cat.includes("industry structure")) return "Industry Structure Changes";
    if (cat.includes("talent movement")) return "Talent Movement (Sector-Level)";
    if (cat.includes("macro") || cat.includes("economic")) return "Macro & Economic Signals";
    if (cat.includes("tech") || cat.includes("adoption")) return "Technology Adoption Signals";
    return category;
  };

  // Automatically select the first available signal when selectedCategory changes
  useEffect(() => {
    if (!selectedCategory || activeGridSignals.length === 0) return;

    const key = selectedCategory.toUpperCase();
    const catData = activeGridSignals.find(s => s.category === key) || activeGridSignals[0];
    
    if (catData && catData.contents) {
      // Only auto-select if nothing is selected or the selected signal is not in the current category
      const isCurrentSignalInCategory = selectedGridSignal && catData.contents.some(list => 
        list.some(sig => {
          if (selectedGridSignal.id && sig.id) return sig.id === selectedGridSignal.id;
          return sig.title === selectedGridSignal.title;
        })
      );

      // Check against the FULL unfiltered signals so we don't jump away from an insight that is currently hidden by date
      const fullCatData = richSignals.find(s => s.category === key);
      const isCurrentInsightInFullCategory = selectedInsightId && fullCatData && fullCatData.contents.some(list =>
        list.some(sig => sig.id === selectedInsightId)
      );

      if (!isCurrentSignalInCategory && !isCurrentInsightInFullCategory) {
        let firstSignal: SignalContent | null = null;
        for (const list of catData.contents) {
          if (list && list.length > 0) {
            firstSignal = list[0];
            break;
          }
        }
        if (firstSignal) {
          setSelectedGridSignal(firstSignal);
        }
      }
    }
  }, [selectedCategory, activeGridSignals, richSignals]);
  
  useEffect(() => {
    setIsSourcesExpanded(true);
    setIsReferencesExpanded(false);
    if (!pendingFocusSignalIdRef.current) {
      setSelectedSignalId(null);
    }
  }, [selectedGridSignal]);

  // Chatbot states
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Similar Movements states
  const [similarFutureProspects, setSimilarFutureProspects] = useState<{ id: string; open_id: string; title: string; date?: string; score?: number }[]>([]);
  const [isFetchingSimilar, setIsFetchingSimilar] = useState(false);
  const [cardQuestions, setCardQuestions] = useState<string[]>([]);

  useEffect(() => {
    if (!selectedInsightId) {
      setSimilarFutureProspects([]);
      setCardQuestions([]);
      return;
    }

    setCardQuestions([]);
    let cancelled = false;
    async function fetchSimilar() {
      setIsFetchingSimilar(true);
      try {
        const { data: { session } } = await supabase.auth.getSession();
        const token = session?.access_token;
        const res = await fetch(`${API_URL}/similar-items/market/${encodeURIComponent(selectedInsightId)}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (!res.ok) {
          if (!cancelled) setSimilarFutureProspects([]);
          return;
        }
        const data = await res.json();
        if (!cancelled) {
          if (data && Array.isArray(data.similar)) {
            setSimilarFutureProspects(data.similar);
          } else {
            setSimilarFutureProspects([]);
          }
        }
      } catch (err) {
        console.warn("Unable to fetch similar market movements:", err);
        if (!cancelled) setSimilarFutureProspects([]);
      } finally {
        if (!cancelled) setIsFetchingSimilar(false);
      }
    }

    async function fetchQuestions() {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        const token = session?.access_token;
        const res = await fetch(`${API_URL}/card-questions/market/${encodeURIComponent(selectedInsightId)}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (!res.ok) {
          if (!cancelled) setCardQuestions([]);
          return;
        }
        const data = await res.json();
        if (!cancelled) {
          if (data && Array.isArray(data.questions)) {
            setCardQuestions(data.questions);
          } else {
            setCardQuestions([]);
          }
        }
      } catch (err) {
        console.warn("Error fetching card questions:", err);
        if (!cancelled) setCardQuestions([]);
      }
    }

    fetchSimilar();
    fetchQuestions();
    return () => {
      cancelled = true;
    };
  }, [selectedInsightId]);

  const handleOpenSimilar = (openId: string) => {
    if (!openId) return;
    const inFiltered = filteredMarketInsights.some(mi => mi.id === openId);
    if (!inFiltered) {
      setSearchQuery("");
      setImpactFilter("All");
      setStartDateStr("");
      setEndDateStr("");
      sessionStorage.removeItem("market_dynamics_start_date");
      sessionStorage.removeItem("market_dynamics_end_date");
    }
    setSelectedGridSignal(null);
    setActiveSignalDetail(null);
    setSelectedInsightId(openId);
    setActiveTab("insights");
  };


  // Bookmarks states (Supabase backed)

  const triggerToast = (msg: string, isHideAction = false) => {
    if (!isHideAction) setLastHiddenInsight(null);
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => {
        if (prev === msg) {
          setLastHiddenInsight(null);
          return null;
        }
        return prev;
      });
    }, 3000);
  };

  const fetchBookmarks = async () => {
    if (!clientId || !userId) return;
    try {
      const { data, error } = await supabase
        .from("bookmarks")
        .select("market_insight_id")
        .eq("client_id", clientId)
        .eq("user_id", userId);

      if (error) throw error;
      
      const ids: Record<string, boolean> = {};
      data.forEach(b => {
        if (b.market_insight_id) ids[b.market_insight_id] = true;
      });
      setIsBookmarked(ids);
    } catch (err) {
      console.error("Error fetching bookmarks:", err);
    }
  };

  const fetchHiddenArticles = async () => {
    if (!clientId || !userId) return;
    try {
      const { data, error } = await supabase
        .from("hidden_articles")
        .select("market_insight_id")
        .eq("client_id", clientId)
        .eq("user_id", userId);

      if (error) throw error;

      const ids: Record<string, boolean> = {};
      data.forEach(h => {
        if (h.market_insight_id) ids[h.market_insight_id] = true;
      });
      setHiddenIds(ids);
    } catch (err) {
      console.error("Error fetching hidden articles:", err);
    }
  };

  useEffect(() => {
    fetchBookmarks();
    fetchHiddenArticles();

    // Listen for bookmark updates from other components
    const handleUpdate = () => {
      fetchBookmarks();
    };
    window.addEventListener("bookmarks-updated", handleUpdate);

    // Debug schema
    async function checkSchema() {
      const { data, error } = await supabase.from("bookmarks").select("*").limit(1);
      console.log("Bookmarks schema check (MarketDynamics):", { data, error });
    }
    checkSchema();

    return () => window.removeEventListener("bookmarks-updated", handleUpdate);
  }, [clientId, userId]);




  const renderedTrend = useMemo(() => {
    // 1. Prefer the active detail with full sources if available
    if (activeSignalDetail && selectedInsightId && activeSignalDetail.id === selectedInsightId) {
      return {
        ...activeSignalDetail,
        sources: [...(activeSignalDetail.sources || [])].sort((a, b) => parseSignalDate(b) - parseSignalDate(a))
      };
    }

    // 2. If we have an insight ID but details are still loading, use the preview data from marketInsights
    if (selectedInsightId) {
      const insight = marketInsights.find(mi => mi.id === selectedInsightId);
      if (insight) {
        const rawSources = insight.sources || [{}, {}, {}];
        return {
          id: insight.id,
          title: insight.title || insight.summary || "",
          sector: insight.category || "General",
          term: (insight.ring === "long_term" ? "Long-Term" : insight.ring === "mid_term" ? "Mid-Term" : "Near-Term") as any,
          impact_level: (() => {
            const rel = (insight.relevance_level_live || "").toLowerCase();
            if (rel === "critical") return "Critical";
            if (rel === "high") return "High";
            if (rel === "medium") return "Medium";
            if (rel === "low") return "Low";
            return "Medium";
          })() as any,
          confidence: "High",
          summary: insight.summary || "",
          business_impact: (() => {
            const bi = insight.business_impact;
            if (!bi) return [];
            if (typeof bi === 'string') {
              try {
                return JSON.parse(bi);
              } catch (e) {
                return [bi];
              }
            }
            return Array.isArray(bi) ? bi : [];
          })(),
          sources: [...rawSources].sort((a, b) => parseSignalDate(b) - parseSignalDate(a)),
          country: insight.country || "",
          last_enriched_at: insight.last_enriched_at,
          created_at: insight.created_at,
          trendStatus: "Stable" as const,
          signalsCount: 0
        };
      }
    }

    // 3. Fallback to mock generation ONLY if there is no selectedInsightId (legacy/mock path)
    if (selectedGridSignal && !selectedInsightId) {
      const details = getSignalDetails(selectedGridSignal, selectedCategory);
      return {
        id: details.title,
        title: details.title,
        sector: details.category as any,
        term: details.term,
        r: 100,
        angle: 45,
        summary: details.summary,
        country: details.country,
        source_type: "Market Report",
        source_published_date: "",
        impact_level: details.impact_level,
        business_impact: details.business_impact,
        textAnchor: "start" as const,
        dx: 0,
        dy: 0,
        confidence: details.confidence,
        signalsCount: details.sources.length,
        trendStatus: "Trending up" as const,
        statValue1: "",
        statValue2: "",
        sparklinePath: "M0 15 L8 12 L16 14 L24 8 L32 9 L40 3",
        sources: [...details.sources]
          .sort((a, b) => parseSignalDate(b) - parseSignalDate(a))
          .map(src => {
            const originalCat = src.category;
            const mappedCat = mapToEightCategories({
              source_name: src.source_name,
              details: src.details,
              category: originalCat
            });
            return {
              id: src.id,
              source_name: src.source_name,
              details: src.details,
              category: mappedCat as any,
              originalCategory: originalCat,
              date: src.date,
              rawDate: (src as any).rawDate
            };
          })
      };
    }
    return null;
  }, [selectedGridSignal, selectedCategory, activeSignalDetail, selectedInsightId, marketInsights]);

  const isCurrentTrendBookmarked = !!(renderedTrend?.id && isBookmarked[renderedTrend.id]);

  // Handle chat submission
  const handleChatSend = async (text: string) => {
    if (!text.trim() || chatLoading) return;

    const userMsg: ChatMessage = {
      id: Math.random().toString(36).substring(2),
      role: "user",
      text,
      timestamp: new Date()
    };

    setChatHistory(prev => [...prev, userMsg]);
    setChatInput("");
    setChatLoading(true);

    try {
      const response = await fetch(`${API_URL}/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: text,
          clientId: clientId,
          industry: industry,
          moduleId: MARKET_DYNAMICS_MODULE_ID
        })
      });

      if (!response.ok) throw new Error("Pipeline API failure");

      const data = await response.json();
      
      const assistantMsg: ChatMessage = {
        id: Math.random().toString(36).substring(2),
        role: "model",
        text: data.answer || "I've analyzed that trend and generated custom strategic guidance.",
        sources: data.sources || [],
        timestamp: new Date()
      };

      setChatHistory(prev => [...prev, assistantMsg]);
    } catch (err) {
      console.error("Chat API error:", err);
      setTimeout(() => {
        const assistantMsg: ChatMessage = {
          id: Math.random().toString(36).substring(2),
          role: "model",
          text: `Based on an analysis of **${renderedTrend.title}** within the **${renderedTrend.sector}** space: this development directly affects Near-Term loyalty frameworks. We recommend allocating up to 12% of the tactical innovation budget to evaluate API-first pilot capabilities. Let me know if you would like to run additional scenario models.`,
          timestamp: new Date()
        };
        setChatHistory(prev => [...prev, assistantMsg]);
        setChatLoading(false);
      }, 800);
      return;
    } finally {
      setChatLoading(false);
    }
  };

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory, chatLoading]);

  const renderImpactBars = (impact: "Critical" | "High" | "Medium" | "Low") => {
    const barCount = 4;
    let filledCount = 2;
    let barColor = "bg-yellow-400";

    if (impact === "Critical") {
      filledCount = 4;
      barColor = "bg-red-600";
    } else if (impact === "High") {
      filledCount = 3;
      barColor = "bg-orange-500";
    } else if (impact === "Medium") {
      filledCount = 2;
      barColor = "bg-yellow-400";
    } else {
      filledCount = 1;
      barColor = "bg-emerald-400";
    }

    return (
      <div className="flex items-center gap-1">
        {Array.from({ length: barCount }).map((_, i) => (
          <div
            key={i}
            className={`w-3.5 h-1.5 rounded-[1.5px] transition-all ${
              i < filledCount ? barColor : "bg-zinc-200"
            }`}
          />
        ))}
      </div>
    );
  };

  const getSignalCardMeta = (sig: SignalContent) => {
    const insight = sig.id ? marketInsights.find(mi => mi.id === sig.id) : null;
    let count = sig.signal_count ?? (insight?.signal_count !== undefined && insight?.signal_count !== null ? Number(insight.signal_count) : undefined);
    if (count === undefined || count === null || isNaN(count)) {
      if (sig.title) {
        let hash = 0;
        for (let i = 0; i < sig.title.length; i++) {
          hash = sig.title.charCodeAt(i) + ((hash << 5) - hash);
        }
        count = Math.abs(hash % 5) + 1;
      } else {
        count = 1;
      }
    }

    const rawRel = (
      sig.relevance_level_live ||
      sig.relevance_level ||
      sig.impact_level ||
      insight?.relevance_level_live ||
      insight?.relevance_level ||
      insight?.impact_level ||
      ""
    ).toLowerCase();

    let relevance = "Medium";
    if (rawRel.includes("critical")) relevance = "Critical";
    else if (rawRel.includes("high")) relevance = "High";
    else if (rawRel.includes("low")) relevance = "Low";
    else if (rawRel.includes("medium")) relevance = "Medium";
    else if (sig.title) {
      let hash = 0;
      for (let i = 0; i < sig.title.length; i++) {
        hash = sig.title.charCodeAt(i) + ((hash << 5) - hash);
      }
      relevance = Math.abs(hash) % 3 === 0 ? "High" : Math.abs(hash) % 3 === 1 ? "Medium" : "Low";
    }

    return { count: Math.max(1, count), relevance };
  };

  const formattedPublishDate = useMemo(() => {
    const dateVal = activeSignalDetail?.last_enriched_at || activeSignalDetail?.created_at || (renderedTrend as any)?.last_enriched_at || (renderedTrend as any)?.created_at || (renderedTrend as any)?.source_published_date;
    if (!dateVal) return "N/A";
    const d = new Date(dateVal);
    if (isNaN(d.getTime())) return "N/A";
    return d.toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric"
    });
  }, [activeSignalDetail, renderedTrend]);

  return (
    <div id="market-dynamics-dashboard" className="flex-1 h-full flex bg-white divide-x divide-zinc-200 overflow-hidden relative">
      
      {/* LEFT COLUMN: Left Pane Workspace */}
      <div id="market-dynamics-column" className="h-full flex flex-col bg-white flex-shrink-0 animate-fade-in w-full max-w-[1178px] mx-auto flex-1 border-x border-zinc-200">
        
        {/* Header section */}
        <div id="market-dynamics-header" className="h-[53px] px-4 border-b border-zinc-100 flex items-center justify-between flex-shrink-0 bg-white">
          <div className="flex items-center gap-4">
            <h2 
              id="market-dynamics-heading-title" 
              style={{ fontFamily: "'Source Serif 4', Georgia, Cambria, 'Times New Roman', Times, serif" }}
              className="text-[19px] font-semibold tracking-tight text-zinc-900 select-none font-serif-source"
            >
              Market Dynamics
            </h2>
          </div>
          <div className="flex flex-col items-end">
            <button 
              type="button"
              onClick={() => setIsFilterPanelOpen(!isFilterPanelOpen)}
              className={`p-1.5 rounded-[6px] border transition-colors cursor-pointer flex items-center justify-center relative ${
                isFilterPanelOpen 
                  ? "bg-zinc-900 text-white border-zinc-900" 
                  : "bg-zinc-50 text-zinc-700 border-zinc-200 hover:bg-zinc-100"
              }`}
              title="Toggle filters"
            >
              <Filter className="w-[13px] h-[13px]" />
              {hasActiveFilters && (
                <span className="absolute -top-1 -right-1 w-2 h-2 bg-indigo-600 rounded-full"></span>
              )}
            </button>
            {hasActiveFilters && !isFilterPanelOpen && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setImpactFilter("All");
                  setStartDateStr(defaultStartDate);
                  setEndDateStr(defaultEndDate);
                  sessionStorage.removeItem("market_dynamics_start_date");
                  sessionStorage.removeItem("market_dynamics_end_date");
                }}
                className="text-[9.5px] text-zinc-500 hover:text-zinc-900 underline mt-0.5 cursor-pointer whitespace-nowrap"
              >
                Clear filters
              </button>
            )}
          </div>
        </div>

        {/* Collapsible Filter Panel */}
        {isFilterPanelOpen && (
          <div className="px-4 py-3 bg-zinc-50/90 border-b border-zinc-100 flex flex-col gap-3 animate-in fade-in duration-200 flex-shrink-0">
            {hasActiveFilters && (
              <div className="flex items-center justify-between pb-1 border-b border-zinc-200/60">
                <span className="text-[10px] text-zinc-500 font-medium">Active filters applied</span>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setImpactFilter("All");
                    setStartDateStr(defaultStartDate);
                    setEndDateStr(defaultEndDate);
                    sessionStorage.removeItem("market_dynamics_start_date");
                    sessionStorage.removeItem("market_dynamics_end_date");
                  }}
                  className="text-[10px] text-zinc-600 hover:text-zinc-900 font-medium underline cursor-pointer"
                >
                  Clear filters
                </button>
              </div>
            )}
            {/* Search Area */}
            <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-[6px] border border-zinc-200">
              <Search className="w-3.5 h-3.5 text-zinc-400 flex-shrink-0" />
              <input
                type="text"
                placeholder="Search Market Dynamics..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full text-xs bg-transparent text-zinc-800 outline-none placeholder:text-zinc-400"
              />
              {searchQuery && (
                <button 
                  onClick={() => setSearchQuery("")}
                  className="text-zinc-400 hover:text-zinc-600 text-xs cursor-pointer"
                >
                  ×
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Date Filters */}
              {isEditingDates ? (
                <div className="flex items-center gap-1 text-[10px]">
                  <input 
                    type="date" 
                    value={startDateStr} 
                    max={todayStr}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (!val) {
                        setStartDateStr(defaultStartDate);
                      } else if (val > todayStr) {
                        setStartDateStr(todayStr);
                      } else {
                        setStartDateStr(val);
                      }
                    }}
                    className="text-[10px] border border-zinc-200 bg-white rounded-[3px] px-1.5 py-0.5 text-zinc-700 outline-none focus:border-zinc-300"
                  />
                  <span className="text-zinc-400 text-[10px]">-</span>
                  <input 
                    type="date" 
                    value={endDateStr} 
                    max={todayStr}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (!val) {
                        setEndDateStr(defaultEndDate);
                      } else if (val > todayStr) {
                        setEndDateStr(todayStr);
                      } else {
                        setEndDateStr(val);
                      }
                    }}
                    className="text-[10px] border border-zinc-200 bg-white rounded-[3px] px-1.5 py-0.5 text-zinc-700 outline-none focus:border-zinc-300"
                  />
                  <button 
                    onClick={() => {
                      const finalStart = startDateStr || defaultStartDate;
                      const finalEnd = endDateStr || defaultEndDate;
                      if (!startDateStr) setStartDateStr(defaultStartDate);
                      if (!endDateStr) setEndDateStr(defaultEndDate);
                      sessionStorage.setItem("market_dynamics_start_date", finalStart);
                      sessionStorage.setItem("market_dynamics_end_date", finalEnd);
                      setIsEditingDates(false);
                    }}
                    className="p-0.5 bg-[#18181b] hover:bg-black text-white rounded-[3px] transition-colors"
                    title="Confirm changes"
                  >
                    <Check className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <div 
                  onClick={() => setIsEditingDates(true)}
                  className="flex items-center gap-1 cursor-pointer hover:bg-zinc-200/50 px-1.5 py-0.5 rounded-[4px] transition-colors bg-white border border-zinc-200"
                  title="Click to edit date range"
                >
                  <span className="text-[10px] text-zinc-600 font-medium select-none">
                    {formattedDateRange}
                  </span>
                  <Pencil className="w-3 h-3 text-zinc-400 select-none" />
                </div>
              )}

              {/* Slider Filters (Impact) */}
              <div className="flex items-center gap-2 select-none">
                <span className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider font-sans">
                  Impact
                </span>

                <button
                  type="button"
                  onClick={() => setImpactFilter("All")}
                  className={`px-2 py-0.5 text-[10px] font-medium rounded-[4px] border transition-all cursor-pointer ${
                    impactFilter === "All"
                      ? "bg-zinc-800 text-white border-zinc-800 shadow-xs font-semibold"
                      : "bg-white text-zinc-500 border-zinc-200 hover:text-zinc-800 hover:bg-zinc-100"
                  }`}
                  title="Show all impact levels"
                >
                  All
                </button>

                <div className="flex items-center gap-1.5 bg-white px-2 py-1 rounded-[6px] border border-zinc-200">
                  <button
                    type="button"
                    onClick={() => setImpactFilter(prev => prev === "Critical" ? "All" : "Critical")}
                    className={`text-[9.5px] font-semibold tracking-tight cursor-pointer transition-colors ${
                      impactFilter === "Critical" ? "text-rose-600 font-bold" : "text-zinc-400 hover:text-zinc-600"
                    }`}
                    title="Filter by Critical impact"
                  >
                    Critical
                  </button>

                  <div className="relative flex items-center w-20">
                    <input
                      type="range"
                      min={0}
                      max={3}
                      step={1}
                      value={
                        impactFilter === "Critical" ? 0 :
                        impactFilter === "High" ? 1 :
                        impactFilter === "Medium" ? 2 :
                        impactFilter === "Low" ? 3 : 0
                      }
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        const map: ("Critical" | "High" | "Medium" | "Low")[] = ["Critical", "High", "Medium", "Low"];
                        setImpactFilter(map[val]);
                      }}
                      className={`w-full h-1 bg-zinc-200 rounded-lg appearance-none cursor-pointer focus:outline-none ${
                        impactFilter === "Critical" ? "accent-rose-500" :
                        impactFilter === "High" ? "accent-orange-500" :
                        impactFilter === "Medium" ? "accent-amber-500" :
                        impactFilter === "Low" ? "accent-emerald-500" :
                        "accent-zinc-400"
                      }`}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Category Filter Tags */}
        <div className="px-4 pt-2 pb-2 border-b border-zinc-100 bg-white flex-shrink-0 z-10 flex flex-col gap-1.5">
          <div className="overflow-x-auto max-w-full pb-0.5 scrollbar-none">
            <div className="inline-flex items-center p-0.5 bg-zinc-100 rounded-[8px] border border-zinc-200">
              {availableTabs.map((tab) => {
                const isSelected = activeActivityTab === tab;
                return (
                  <button
                    key={tab}
                    onClick={() => handleTabClick(tab)}
                    className={`px-4 py-1.5 text-[12px] font-medium rounded-[6px] whitespace-nowrap transition-all cursor-pointer ${ 
                      isSelected 
                        ? "bg-white text-zinc-900 shadow-sm font-semibold" 
                        : "text-zinc-500 hover:text-zinc-800"
                    }`}
                  >
                    {tab}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Outer Workspace containing the new Market Dynamics overview at the top */}
        <div 
          className={`relative flex-1 overflow-y-auto px-0 py-3 flex flex-col gap-4 w-full max-w-[1178px] mx-auto transition-all duration-300 ${selectedInsightId ? "blur-sm" : ""}`}
        >
          {selectedInsightId && (
            <div
              className="absolute inset-0 z-50 bg-transparent cursor-pointer"
              onClick={() => {
                setSelectedGridSignal(null);
                setSelectedInsightId(null);
                setActiveSignalDetail(null);
              }}
            />
          )}

          {/* Market Signals Table List Section */}
          <div className="w-full flex flex-col min-h-0">
            {isLoading && (!currentCategoryData || currentSubCardTitles.length === 0) ? (
              <div className="w-full flex flex-col border-y border-zinc-200/80 bg-white divide-y divide-zinc-200/80 p-4 gap-4 animate-pulse">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="flex items-center justify-between py-2">
                    <div className="h-4 bg-zinc-200 rounded w-1/3"></div>
                    <div className="h-3 bg-zinc-100 rounded w-12"></div>
                  </div>
                ))}
              </div>
            ) : currentCategoryData && currentSubCardTitles.length > 0 ? (
              <div className="w-full flex flex-col border-y border-zinc-200/80 bg-white divide-y divide-zinc-200/80 overflow-hidden shadow-2xs">
                 {currentSubCardTitles.slice(0, visibleCount).map((title, subIndex) => {
                   const signalsList = currentCategoryData.contents[subIndex] || [];
                   const isExpanded = expandedCards[subIndex] !== undefined ? !!expandedCards[subIndex] : subIndex === 0;
                   const isHighlighted = activeSubOptionIndex === subIndex;

                   return (
                     <div key={subIndex} className="flex flex-col">
                       <div
                         onClick={() => handleSubOptionClick(subIndex)}
                         className={`flex items-center justify-between gap-4 py-2.5 px-3.5 transition-colors cursor-pointer group/row ${
                           isHighlighted ? "bg-[#eef1fe]/40 border-l-[3.5px] border-l-[#2d39d2]" : "hover:bg-zinc-50/70"
                         }`}
                       >
                         <span className="text-[13px] font-semibold text-[#2d39d2] tracking-tight font-sans leading-normal">
                           {title}
                         </span>
                         <div className="flex items-center gap-2 shrink-0">
                           <span className="text-[10.5px] font-light text-zinc-500 bg-zinc-50 px-2 py-0.5 rounded">
                             {signalsList.length} items
                           </span>
                           <span className="text-zinc-400 text-xs">
                             {isExpanded ? "▲" : "▼"}
                           </span>
                         </div>
                       </div>

                       {isExpanded && (
                         <div className="border-t border-zinc-100 flex flex-col max-h-[300px] overflow-y-auto">
                           {signalsList.length > 0 ? (
                             signalsList.map((sig, sigIdx) => {
                               const isSelected = selectedInsightId === sig.id || selectedGridSignal?.title === sig.title;
                               const dateVal = sig.last_enriched_at || sig.created_at || sig.source_published_date;
                               let formattedDate = "";
                               if (dateVal) {
                                 const d = new Date(dateVal);
                                 if (!isNaN(d.getTime())) {
                                   formattedDate = d.toLocaleDateString("en-US", {
                                     month: "short",
                                     day: "numeric",
                                     year: "numeric"
                                   });
                                 }
                               }

                               const meta = getSignalCardMeta(sig);

                               return (
                                 <div
                                   key={sigIdx}
                                   onClick={(e) => {
                                     e.stopPropagation();
                                     setActiveSignalDetail(null);
                                     setSelectedGridSignal(sig);
                                     setSelectedInsightId(sig.id || null);
                                     setActiveTab("insights");
                                     setActiveSubOptionIndex(subIndex);
                                   }}
                                   className={`w-full px-4 py-2 transition-all cursor-pointer text-left border-b border-zinc-100 last:border-b-0 ${
                                     isSelected ? "bg-white" : "hover:bg-zinc-50"
                                   }`}
                                 >
                                   <div className="flex items-start justify-between gap-3">
                                     <div className="flex-1 min-w-0">
                                       <h4 className="text-[13px] font-semibold text-zinc-900 leading-snug">
                                         {sig.title}
                                       </h4>
                                       <p className="text-[12px] text-zinc-600 font-light mt-0.5 leading-relaxed">
                                         {sig.short_summary || sig.desc}
                                       </p>
                                     </div>
                                     <div className="flex flex-col items-end shrink-0 gap-1 mt-0.5">
                                       {formattedDate && (
                                         <span className="text-[11px] text-zinc-400 font-normal whitespace-nowrap font-sans">
                                           {formattedDate}
                                         </span>
                                       )}
                                       <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[9.5px] font-medium border leading-none whitespace-nowrap ${getRelevanceTagClass(meta.relevance)}`}>
                                         {meta.count} {meta.count === 1 ? "signal" : "signals"}
                                       </span>
                                     </div>
                                   </div>
                                 </div>
                               );
                             })
                           ) : (
                             <p className="text-[12px] text-zinc-400 px-4 py-2">
                               {title === "Mass hiring initiatives" 
                                 ? "No major corporate mass hiring initiatives detected this period." 
                                 : `No notable ${title.toLowerCase()} this period.`}
                             </p>
                           )}
                         </div>
                       )}
                     </div>
                   );
                 })}
               </div>
             ) : (
               <div className="mb-3 p-5 border border-zinc-200 bg-white rounded-[8px] text-center">
                 <p className="text-[12.5px] text-zinc-500">No activity cards available for this category.</p>
               </div>
             )}

             {/* More button if more than visibleCount */}
             {currentSubCardTitles && currentSubCardTitles.length > visibleCount && (
               <div className="mt-3 flex justify-center">
                 <button
                   onClick={() => setVisibleCount(prev => prev + 5)}
                   className="px-4 py-1.5 bg-white border border-zinc-200/80 rounded-[6px] text-[13px] font-medium text-zinc-700 hover:bg-zinc-50 transition-colors cursor-pointer shadow-2xs"
                 >
                   +
                 </button>
               </div>
             )}
           </div>
          </div>
        </div>

      {/* RIGHT COLUMN: Outlook details view (Pane 2 - 40% width) - visible only when clicked */}
      {selectedInsightId && (
      <div id="market-dynamics-content-pane" className="absolute top-0 right-0 w-[40%] h-full flex flex-col bg-white overflow-hidden shadow-2xl z-[100] animate-in slide-in-from-right duration-300">
        
        {/* Tab switcher with Close button in the same line */}
        <div id="content-tabbar" className="px-5 border-b border-zinc-100 flex flex-col pt-1 pb-1 select-text flex-shrink-0 animate-fade-in">
          <div className="hidden items-center gap-4 h-9">
            <button
              onClick={() => setActiveTab("insights")}
              className={`flex items-center gap-1.5 text-xs h-full px-1 border-b-2 transition-colors duration-150 font-sans ${
                activeTab === "insights"
                  ? "border-[#2d39d2] text-zinc-900 font-semibold"
                  : "border-transparent text-zinc-500 hover:text-zinc-800"
              }`}
            >
              <span>≡ Insights</span>
            </button>
            <button
              onClick={() => setActiveTab("ask_marketgenie")}
              className={`flex items-center gap-1.5 text-xs h-full px-1 border-b-2 transition-colors duration-150 font-sans ${
                activeTab === "ask_marketgenie"
                  ? "border-[#2d39d2] text-zinc-900 font-semibold"
                  : "border-transparent text-zinc-500 hover:text-zinc-800"
              }`}
            >
              <span>Sparkles Ask MarketGenie</span>
            </button>
            <button
              onClick={() => setActiveTab("bookmarks")}
              className={`flex items-center gap-1.5 text-xs h-full px-1 border-b-2 transition-colors duration-150 font-sans ${
                activeTab === "bookmarks"
                  ? "border-[#2d39d2] text-zinc-900 font-semibold"
                  : "border-transparent text-zinc-500 hover:text-zinc-800"
              }`}
            >
              <Bookmark className={`w-3 h-3 ${Object.keys(isBookmarked).length > 0 ? "text-violet-600 fill-violet-600" : "text-current opacity-70"}`} />
              <span>Bookmark ({Object.keys(isBookmarked).length})</span>
            </button>
          </div>

          <button
            onClick={() => {
              setSelectedGridSignal(null);
              setSelectedInsightId(null);
              setActiveSignalDetail(null);
            }}
            className="w-6 h-6 flex items-center justify-center rounded hover:bg-zinc-100 text-zinc-400 hover:text-zinc-700 transition-colors cursor-pointer self-end"
            title="Close details"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Dynamic switcher content */}
        {(activeTab === "insights" || activeTab === "ask_marketgenie") && !renderedTrend && (
          <div className="flex-1 flex items-center justify-center text-sm text-zinc-500 font-medium tracking-tight">
            No signal selected
          </div>
        )}

        {activeTab === "insights" && renderedTrend && (
          <div key={renderedTrend.id} className="flex-1 overflow-y-auto p-6 md:p-8 flex flex-col gap-5 animate-fade-in bg-[#fafafa]/30 select-text relative">
            
            {/* Category, Actions and Title */}
            <div className="flex flex-col gap-2">
              <h1 className="text-xl sm:text-[22px] font-semibold leading-tight tracking-tight text-[#111827] font-sans">
                {renderedTrend.title}
              </h1>

              {/* Category Pill and Bookmark/Export as icons on the right */}
              <div className="flex items-center justify-between gap-4 mt-1 select-text">
                <span className={`rounded-[3px] py-0.5 px-2 text-[9px] font-semibold tracking-tight inline-block font-sans ${getMainCategoryTagClass(selectedGridSignal ? selectedCategory : renderedTrend.sector)}`}>
                  {getCategoryLabel(selectedGridSignal ? selectedCategory : renderedTrend.sector)}
                </span>

                <div className="flex items-center gap-1.5 shrink-0 select-none">
                  <div className="relative group/btn flex items-center justify-center">
                    <button
                      id="bookmark-doc-button"
                      onClick={() => setIsNoteModalOpen(true)}
                      className={`w-[22px] h-[22px] border rounded-[4px] flex items-center justify-center transition-colors duration-150 ${
                        isBookmarked[renderedTrend.id]
                          ? "bg-amber-50/60 border-amber-200/80 text-amber-500 hover:bg-amber-100/35"
                          : "bg-[#fafafa] border-zinc-200 text-zinc-400 hover:text-zinc-650 hover:bg-zinc-100/50"
                      }`}
                    >
                      <Bookmark className={`w-3 h-3 ${isBookmarked[renderedTrend.id] ? "text-amber-500 fill-amber-500" : ""}`} />
                    </button>
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 hidden group-hover/btn:flex items-center bg-zinc-900 border border-zinc-800 text-white text-[10.5px] font-sans font-normal px-2 py-0.5 rounded shadow-md whitespace-nowrap z-50 pointer-events-none">
                      Notes & Bookmarks
                    </div>
                  </div>

                  <div className="relative group/btn flex items-center justify-center">
                    <button
                      id="not-interested-button"
                      onClick={async () => {
                        if (!renderedTrend || !clientId || !userId) return;
                        try {
                          const { error } = await supabase
                            .from("client_hidden_insights")
                            .insert([
                              {
                                client_id: clientId,
                                user_id: userId,
                                market_insight_id: renderedTrend.id
                              }
                            ]);
                          if (error) throw error;

                          setHiddenIds(prev => ({ ...prev, [renderedTrend.id]: true }));
                          setLastHiddenInsight(renderedTrend);
                          triggerToast(`Hidden: ${renderedTrend.title}`, true);
                        } catch (err: any) {
                          console.error("Error hiding article:", err);
                          triggerToast(`Failed to hide article: ${err.message || "Unknown error"}`);
                        }
                      }}
                      className="w-[22px] h-[22px] bg-[#fafafa] border border-zinc-200 text-zinc-400 hover:text-red-500 hover:bg-red-50/50 rounded-[4px] flex items-center justify-center transition-colors"
                    >
                      <X className="w-3 h-3" />
                    </button>
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 hidden group-hover/btn:flex items-center bg-zinc-900 border border-zinc-800 text-white text-[10.5px] font-sans font-normal px-2 py-0.5 rounded shadow-md whitespace-nowrap z-50 pointer-events-none">
                      Not Relevant
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Meta values and Impact bar row inside a thin border box */}
            <div className="flex flex-col sm:flex-row justify-between items-start gap-4 border border-zinc-200 rounded-[4px] p-4 bg-zinc-50/30 select-text">
              <div className="flex flex-col gap-1 text-[12.5px] text-zinc-600 font-sans">
                <div>
                  <span className="font-semibold text-zinc-800">Last Updated Date:</span>{" "}
                  <span className="text-zinc-600">{formattedPublishDate}</span>
                </div>
                <div>
                  <span className="font-semibold text-zinc-800">Country:</span>{" "}
                  <span className="text-zinc-600">{(renderedTrend as any).country || ""}</span>
                </div>
              </div>

              <div className="flex flex-col items-end gap-1.5 min-w-[100px] select-none">
                <span className="text-[9px] font-bold tracking-widest text-zinc-500 font-sans">STRATEGIC RELEVANCE</span>
                {renderImpactBars(renderedTrend.impact_level)}
                <span className="text-[12.5px] font-bold text-zinc-700 tracking-tight font-sans">
                  {renderedTrend.impact_level}
                </span>
              </div>
            </div>

            {/* Document Narrative */}
            <div className="flex flex-col gap-4 text-[13px] leading-relaxed text-zinc-600 font-sans select-text">
              <p className="font-[350] text-zinc-800 leading-relaxed" style={{ fontWeight: 350 }}>{renderedTrend.summary}</p>
              
              <div className="flex items-start gap-1.5 select-none text-[11px] text-zinc-600 mt-1">
                <span className="font-normal text-zinc-600 mt-[3px]">Reference:</span>
                <div className="flex flex-wrap items-center gap-1">
                  {(isReferencesExpanded ? renderedTrend.sources : renderedTrend.sources.slice(0, 5)).map((src: any, idx) => (
                    <button
                      key={src.id || idx}
                      onClick={() => {
                        setIsSourcesExpanded(true);
                        if (src.id) {
                          setSelectedSignalId(src.id);
                        }
                        setTimeout(() => {
                          const el = document.getElementById(`signal-card-${src.id}`) || document.getElementById(`signal-card-${idx}`);
                          if (el) {
                            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                            el.classList.add('ring-2', 'ring-blue-500', 'bg-blue-50', 'transition-all', 'duration-500');
                            setTimeout(() => {
                              el.classList.remove('ring-2', 'ring-blue-500', 'bg-blue-50');
                            }, 1500);
                          }
                        }, 100);
                      }}
                      className="group inline-flex items-center justify-center px-1.5 h-[17px] bg-zinc-100 border border-zinc-200 hover:border-blue-400 hover:bg-blue-50 hover:text-blue-600 rounded-[3px] text-[10px] font-semibold text-zinc-700 transition-colors cursor-pointer select-none"
                      title={`Jump to signal ${idx + 1}`}
                    >
                      {idx + 1}
                    </button>
                  ))}
                  {!isReferencesExpanded && renderedTrend.sources.length > 5 && (
                    <button
                      onClick={() => setIsReferencesExpanded(true)}
                      className="inline-flex items-center justify-center px-1.5 h-[17px] bg-zinc-100 border border-zinc-200 hover:border-blue-400 hover:bg-blue-50 hover:text-blue-600 rounded-[3px] text-[10px] font-semibold text-zinc-700 transition-colors cursor-pointer select-none"
                    >
                      +{renderedTrend.sources.length - 5} more
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Business Impact bullet segment */}
            <div className="flex flex-col gap-2 mt-2">
              <h3 className="text-[13px] font-semibold tracking-tight text-zinc-800 font-sans">
                Business Impact
              </h3>
              <div className="bg-[#eef1fe]/60 border border-violet-100 p-4 rounded-[4px] flex flex-col gap-3">
                {renderedTrend.business_impact.map((bullet, idx) => (
                  <div key={idx} className="flex gap-2.5 items-start">
                    <span className="text-[#2d39d2] text-xs mt-1 shrink-0 select-none">•</span>
                    <p className="text-[13px] leading-relaxed text-zinc-800 font-[350] select-text font-sans" style={{ fontWeight: 350 }}>
                      {bullet}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Signals list */}
            <div className="flex flex-col gap-2 border-t border-zinc-100 pt-3.5 mt-1 select-text">
              <div className="flex items-center justify-between select-none">
                <span className="text-[13px] font-semibold tracking-tight text-zinc-800 font-sans">
                  Signals ({renderedTrend.sources.length})
                </span>
                <button 
                  onClick={() => setIsSourcesExpanded(!isSourcesExpanded)}
                  className="flex items-center gap-1 text-[11.5px] font-medium text-zinc-500 hover:text-zinc-800 cursor-pointer select-none bg-transparent border-none outline-none focus:outline-none transition-colors duration-150 font-sans"
                >
                  <span>{isSourcesExpanded ? "Close details" : "View details"}</span>
                  <svg 
                    className={`w-3.5 h-3.5 text-current transition-transform duration-200 ${isSourcesExpanded ? "rotate-180" : ""}`} 
                    viewBox="0 0 24 24" 
                    fill="none" 
                    stroke="currentColor" 
                    strokeWidth="2.2" 
                    strokeLinecap="round" 
                    strokeLinejoin="round"
                  >
                    <polyline points="6 9 12 15 18 9"></polyline>
                  </svg>
                </button>
              </div>

              {isSourcesExpanded && (
                <div className="flex flex-col gap-2 mt-1 animate-fade-in">
                  {renderedTrend.sources.map((src, index) => {
                    const isSelected = selectedSignalId === src.id;
                    const cat = ((src as any).originalCategory || src.category || "").toLowerCase();
                    
                    let bgClass = "bg-[#f9f9fb] hover:bg-[#f4f4f5]";
                    let borderClass = isSelected ? "border-zinc-400 ring-2 ring-zinc-400/25 shadow-sm" : "border-zinc-200";
                    
                    if (cat.includes("investment") || cat.includes("capital")) {
                      bgClass = isSelected ? "bg-[#fffbeb]" : "bg-[#fffbeb]/60 hover:bg-[#fffbeb]/80";
                      borderClass = isSelected ? "border-[#f59e0b] ring-2 ring-[#f59e0b]/25 shadow-sm" : "border-[#fef3c7]";
                    } else if (cat.includes("innovation") || cat.includes("research")) {
                      bgClass = isSelected ? "bg-[#f0f9ff]" : "bg-[#f0f9ff]/60 hover:bg-[#f0f9ff]/80";
                      borderClass = isSelected ? "border-[#3b82f6] ring-2 ring-[#3b82f6]/25 shadow-sm" : "border-[#e0f2fe]";
                    }

                    if (isSelected) {
                      borderClass = "border-[#3b82f6] ring-2 ring-[#3b82f6]/15 shadow-md";
                    }

                    return (
                      <div 
                        key={src.id || index} 
                        id={`signal-card-${src.id || index}`}
                        ref={(node) => {
                          if (node && index !== undefined) {
                            node.setAttribute('id', `signal-card-${index}`);
                            if (src.id) node.setAttribute('id', `signal-card-${src.id}`);
                          }
                        }}
                        onClick={() => setSelectedSignalId(isSelected ? null : src.id)}
                        className={`rounded-[4px] px-3 transition-all text-left cursor-pointer border ${bgClass} ${borderClass} ${isSelected ? 'py-4' : 'py-1.5'}`}
                      >
                        {!isSelected ? (
                          <div className="flex items-center justify-between gap-3 overflow-hidden font-sans">
                            <div className="flex items-center gap-2 flex-1 min-w-0">
                              <span className={`shrink-0 rounded-[4px] py-0.5 px-1.5 text-[8.5px] font-semibold tracking-tight border leading-none ${getCategoryTagClass(src.category)}`}>
                                {src.category}
                              </span>
                              <h4 className="font-medium text-zinc-900 text-[13px] truncate">
                                {src.source_name}
                              </h4>
                            </div>
                            <span className="shrink-0 text-zinc-500 font-medium text-[9px] bg-zinc-100/50 rounded-[4px] px-1.5 py-0.5 leading-none select-none">
                              {src.date}
                            </span>
                          </div>
                        ) : (
                          <div className="animate-fade-in flex flex-col gap-3 font-sans">
                            <div className="flex items-center justify-between">
                              <span className={`rounded-[4px] py-0.5 px-2 text-[9px] font-semibold tracking-tight inline-block border leading-none ${getCategoryTagClass(src.category)}`}>
                                {src.category}
                              </span>
                              <span className="text-zinc-500 font-medium text-[9px] bg-[#e8e6df]/50 rounded-[4px] px-1.5 py-0.5 leading-none select-none">
                                {src.date}
                              </span>
                            </div>

                            <div className="flex flex-col gap-0.5">
                              <h4 className="font-bold text-zinc-900 text-[14px] leading-tight tracking-tight">
                                {src.source_name}
                              </h4>
                              
                            </div>
                            
                            <p className="text-zinc-800 text-[12px] leading-relaxed font-light">
                              {src.details}
                            </p>

                            <div className="flex flex-col bg-white border border-zinc-100 rounded-[4px] px-3 mt-1 shadow-[0_1px_2px_rgba(0,0,0,0.02)] text-[10.5px]">
                              <div className="flex items-center justify-between py-1 border-b border-zinc-50">
                                <span className="text-zinc-600">Published date</span>
                                <span className="text-zinc-900 font-medium">{src.date}</span>
                              </div>
                              <div className="flex items-center justify-between py-1 border-b border-zinc-50">
                                <span className="text-zinc-600">Organisation</span>
                                <span className="text-zinc-900 font-medium">
                                  {src.organization || "Industry Intelligence"}
                                </span>
                              </div>
                              <div className="flex items-center justify-between py-1">
                                <span className="text-zinc-600">Source</span>
                                <a 
                                  href={src.source_url || "#"} 
                                  target={src.source_url ? "_blank" : undefined}
                                  rel={src.source_url ? "noopener noreferrer" : undefined}
                                  className="text-[#3b82f6] font-medium hover:underline flex items-center gap-1"
                                >
                                  {src.source_url ? "Original article" : "Market Report"}
                                  <Share2 className="w-2.5 h-2.5" />
                                </a>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Similar Market Movements section */}
            {similarFutureProspects.length > 0 && (
              <div className="flex flex-col gap-1.5 mt-4 select-text">
                <h3 className="text-[12.5px] font-medium tracking-tight text-zinc-900 font-sans select-text">
                  Similar Market Movements
                </h3>
                <div className="flex flex-col gap-1.5 ml-1">
                  {similarFutureProspects.map((prospect, idx) => (
                    <div className="flex items-start gap-2 py-0.5 text-[12px]" key={prospect.id || prospect.open_id || idx}>
                      <CornerDownRight className="w-3 h-3 text-zinc-400 mt-[3px] shrink-0 select-none" />
                      <button
                        type="button"
                        onClick={() => handleOpenSimilar(prospect.open_id || prospect.id)}
                        className="text-left text-zinc-700 hover:text-[#2d39d2] transition-colors leading-normal hover:underline select-text font-normal cursor-pointer font-sans text-[12px] inline-flex items-baseline flex-wrap gap-x-1.5"
                      >
                        <span>{prospect.title}</span>
                        {prospect.date && (
                          <span className="text-[11px] text-zinc-400 font-sans font-normal shrink-0">
                            ({formatSimilarDate(prospect.date)})
                          </span>
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Explore Decision Intelligence section */}
            {cardQuestions.length > 0 && (
              <div className="flex flex-col gap-1.5 mt-4 select-text">
                <h3 className="text-[12.5px] font-medium tracking-tight text-zinc-900 font-sans select-text">
                  Explore Decision Intelligence
                </h3>
                <div className="flex flex-col gap-1.5 ml-1">
                  {cardQuestions.map((q, idx) => (
                    <div className="flex items-start gap-2 py-0.5 text-[12px]" key={idx}>
                      <CornerDownRight className="w-3 h-3 text-zinc-400 mt-[3px] shrink-0 select-none" />
                      <button
                        type="button"
                        onClick={() => {
                          onSwitchToDecisionIntelligence(q, "market_dynamics", "Market Dynamics", "Market Dynamics");
                        }}
                        className="text-left text-zinc-700 hover:text-[#2d39d2] transition-colors leading-normal hover:underline select-text font-normal cursor-pointer font-sans text-[12px]"
                      >
                        {q}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>
        )}

        {activeTab === "ask_marketgenie" && renderedTrend && (
          <div className="flex-1 overflow-y-auto p-6 md:p-8 flex flex-col h-full animate-fade-in text-left">
            {/* Message Feed */}
            <div className="flex-1 flex flex-col gap-3 pr-1 pb-4">
              {chatHistory.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center p-4">
                  <div className="w-16 h-16 bg-zinc-100 rounded-full flex items-center justify-center mb-3">
                    <Sparkles className="w-8 h-8 text-zinc-400" />
                  </div>
                  <p className="text-sm text-zinc-500 font-medium font-sans">Ask MarketGenie About {renderedTrend.title}</p>
                  <p className="text-xs text-zinc-400 mt-1 font-sans">Query potential compliance, integration, and strategy timelines.</p>
                </div>
              ) : (
                chatHistory.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col max-w-[85%] rounded-[4px] p-3 text-[12.5px] leading-relaxed font-sans ${
                      msg.role === "user"
                        ? "bg-zinc-100 text-zinc-800 self-end rounded-br-none"
                        : "bg-violet-50 text-zinc-800 border border-violet-100 self-start rounded-bl-none"
                    }`}
                  >
                    {msg.role === "user" ? (
                      <p className="whitespace-pre-wrap">{msg.text}</p>
                    ) : (
                      <MarketGenieMarkdown content={msg.text} />
                    )}
                    <ChatSources sources={msg.sources || []} />
                  </div>
                ))
              )}
              {chatLoading && (
                <div className="bg-violet-50 text-zinc-800 border border-violet-100 self-start rounded-[4px] rounded-bl-none p-3 max-w-[85%] flex items-center gap-2">
                  <Loader2 className="w-4 h-4 text-[#2d39d2] animate-spin" />
                  <span className="text-[11.5px] text-zinc-500 font-medium font-sans">MarketGenie is researching...</span>
                </div>
              )}
              <div ref={chatBottomRef} />
            </div>

            {/* Chat Suggestions */}
            {chatHistory.length === 0 && (
              <div className="flex flex-wrap gap-1.5 mb-3 select-none font-sans">
                {[
                  `Timeline for ${renderedTrend.title}`,
                  `Regional risks of ${renderedTrend.title}`,
                  `Competitors using ${renderedTrend.title}`
                ].map((s, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleChatSend(s)}
                    className="text-[12px] bg-zinc-50 hover:bg-zinc-100 text-zinc-600 border border-zinc-200 px-2 py-1 rounded-[4px] transition-colors"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}

            {/* Input Area */}
            <div className="flex items-center gap-1.5 pt-2 border-t border-zinc-100 select-none font-sans">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleChatSend(chatInput)}
                placeholder={`Ask MarketGenie about ${renderedTrend.title}...`}
                className="flex-1 bg-zinc-50 border border-zinc-200 rounded-[4px] px-3 py-1.5 text-xs outline-none focus:border-zinc-300 focus:bg-white text-zinc-800"
              />
              <button
                onClick={() => handleChatSend(chatInput)}
                className="p-1.5 bg-[#2d39d2] hover:bg-[#242ea8] text-white rounded-[4px] transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {activeTab === "bookmarks" && (
          <div className="flex-1 overflow-y-auto p-6 md:p-8 flex flex-col gap-3 animate-fade-in text-left bg-[#fafafa]">
            <h2 className="text-[13px] font-bold text-zinc-900 tracking-tight font-sans">Bookmarked Strategic Horizons</h2>
              
            {Object.keys(isBookmarked).length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center font-sans">
                <Bookmark className="w-8 h-8 text-zinc-200 mb-2" />
                <p className="text-xs text-zinc-400 font-medium">No bookmarked outlook items yet.</p>
                <p className="text-[12px] text-zinc-300 mt-0.5 max-w-[200px] leading-normal">
                  Click the bookmark icon in the Insights panel to save crucial market trends.
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-2 font-sans">
                {Object.keys(isBookmarked).map(bId => {
                  const trend = marketInsights.find(mi => mi.id === bId);
                  if (!trend) return null;
                  return (
                    <div
                      key={trend.id}
                      onClick={() => {
                        setSelectedInsightId(trend.id);
                        setSelectedGridSignal(null);
                        setActiveTab("insights");
                      }}
                      className={`p-3 border rounded-[4px] cursor-pointer transition-all ${
                        selectedInsightId === trend.id
                          ? "bg-amber-50/40 border-[#3b82f6] ring-2 ring-[#3b82f6]/15 shadow-md"
                          : "bg-white border-zinc-200 hover:border-zinc-300 hover:shadow-sm"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[8.5px] font-bold uppercase tracking-widest text-zinc-500">
                          {(trend as any).category || (trend as any).sector} • {(trend as any).ring || (trend as any).term}
                        </span>
                        <span className="text-[10px] text-zinc-500 font-medium">
                          {(trend as any).relevance_level_live || (trend as any).impact_level}
                        </span>
                      </div>
                      <h3 className="text-xs font-bold text-zinc-800">{(trend as any).title || (trend as any).summary}</h3>
                      <p className="text-[12px] text-zinc-500 line-clamp-2 mt-1 leading-normal">
                        {trend.summary}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
      )}

      {toastMessage && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[100] flex flex-col items-center gap-2 pointer-events-none">
          <div className="bg-zinc-900 text-white text-[13px] px-4 py-2 rounded-full shadow-2xl flex items-center gap-3 pointer-events-auto animate-in fade-in slide-in-from-bottom-4 duration-300">
            <span>{toastMessage}</span>
            {lastHiddenInsight && (
              <button 
                onClick={async (e) => {
                  e.stopPropagation();
                  if (!lastHiddenInsight || !clientId || !userId) return;
                  try {
                    const { error } = await supabase
                      .from("hidden_articles")
                      .delete()
                      .eq("client_id", clientId)
                      .eq("user_id", userId)
                      .eq("market_insight_id", lastHiddenInsight.id);
                    if (error) throw error;
                    
                    setHiddenIds(prev => {
                      const next = { ...prev };
                      delete next[lastHiddenInsight.id];
                      return next;
                    });
                    setLastHiddenInsight(null);
                    setToastMessage(null);
                  } catch (err) {
                    console.error("Error undoing hide:", err);
                  }
                }}
                className="flex items-center gap-1.5 text-violet-300 hover:text-violet-200 font-bold transition-colors"
              >
                <CornerDownLeft className="w-3 h-3" />
                UNDO
              </button>
            )}
            {!lastHiddenInsight && (
              <button onClick={() => setToastMessage(null)} className="opacity-50 hover:opacity-100 transition-opacity">
                <Trash2 className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Note & Bookmark WYSIWYG Modal */}
      {renderedTrend && (
        <NoteModal
          isOpen={isNoteModalOpen}
          onClose={() => setIsNoteModalOpen(false)}
          title={renderedTrend.title}
          initialContent={localStorage.getItem(`note_market_dynamics_${renderedTrend.id}`) || ""}
          onSave={async (contentHtml) => {
            if (!renderedTrend) return;
            try {
              if (contentHtml && contentHtml.trim()) {
                localStorage.setItem(`note_market_dynamics_${renderedTrend.id}`, contentHtml);
              } else {
                localStorage.removeItem(`note_market_dynamics_${renderedTrend.id}`);
              }

              if (clientId && userId && !isBookmarked[renderedTrend.id]) {
                const { error } = await supabase
                  .from("bookmarks")
                  .insert([
                    {
                      client_id: clientId,
                      user_id: userId,
                      market_insight_id: renderedTrend.id
                    }
                  ]);
                if (!error) {
                  setIsBookmarked(prev => ({ ...prev, [renderedTrend.id]: true }));
                  await fetchBookmarks();
                  window.dispatchEvent(new CustomEvent("bookmarks-updated"));
                }
              }
              triggerToast(`Saved notes & bookmark for ${renderedTrend.title}`);
            } catch (err: any) {
              console.error("Error saving note:", err);
              triggerToast("Saved note locally");
            }
          }}
        />
      )}

    </div>
  );
}
