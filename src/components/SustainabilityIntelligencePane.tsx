import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  Search,
  Bookmark,
  Check,
  X,
  Plus,
  Minus,
  Filter,
  Info,
  CornerDownRight
} from "lucide-react";
import { API_URL, SUSTAINABILITY_MODULE_ID } from "../constants";
import { supabase } from "../lib/supabase";
import { listBookmarks, saveBookmark, savedItemIds } from "../lib/bookmarksApi";
import { handleCustomSourceLinkClick } from "../lib/customSource";
import NoteModal from "./NoteModal";

interface SustainabilityIntelligencePaneProps {
  onReturn?: () => void;
  clientId?: string;
  industry?: string;
  userId?: string;
  clientName?: string;
  navigatedItemId?: string | null;
  onClearNavigatedItem?: () => void;
  onSwitchToDecisionIntelligence?: (query: string, tab: string, label: string, returnLabel: string) => void;
}

export interface SustainabilitySignal {
  id: string;
  signal_title: string;
  category: string;
  summary: string;
  impact_level: "Critical" | "High" | "Medium" | "Low";
  source_published_date: string;
  source_article_url?: string;
  source_type?: string;
  country?: string;
  business_impact: string[];
  industry?: string;
  article_id?: string;
}

interface SimilarItem {
  id: string;
  open_id: string;
  title: string;
  date?: string;
  score?: number;
}

const TAGS = [
  "All",
  "Climate & Emissions",
  "Energy Transition",
  "Water Management",
  "Waste Management",
  "Biodiversity & Nature",
  "Sustainable Supply Chains",
  "Workforce Sustainability",
  "Social Impact",
  "Sustainable Innovation",
  "Green Investments",
  "ESG Governance"
];

// "2026-11-12T08:51:58Z" -> "2026-11-12" (we only care about the day)
const toDay = (s?: string | null) => (s ? String(s).slice(0, 10) : "");

const formatDateHuman = (dateStr?: string | null): string => {
  const day = toDay(dateStr);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return "N/A";
  const d = new Date(`${day}T00:00:00Z`);
  if (isNaN(d.getTime())) return "N/A";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
};

const formatDateToHeader = (dateStr?: string | null): string => {
  const day = toDay(dateStr);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return "RECENT SIGNALS";
  const d = new Date(`${day}T00:00:00Z`);
  if (isNaN(d.getTime())) return "RECENT SIGNALS";
  const todayUtc = new Date(`${new Date().toISOString().slice(0, 10)}T00:00:00Z`);
  const diffDays = Math.round((todayUtc.getTime() - d.getTime()) / (1000 * 60 * 60 * 24));
  const formatted = d
    .toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })
    .toUpperCase();
  if (diffDays === 0) return `TODAY • ${formatted}`;
  if (diffDays === 1) return `YESTERDAY • ${formatted}`;
  return formatted;
};

const parseBusinessImpact = (value: unknown): string[] => {
  if (Array.isArray(value)) return value.map((v) => String(v));
  if (typeof value === "string" && value.trim()) {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed.map((v) => String(v)) : [];
    } catch {
      return [value];
    }
  }
  return [];
};

export default function SustainabilityIntelligencePane({
  clientId,
  userId,
  clientName,
  navigatedItemId,
  onClearNavigatedItem,
  onSwitchToDecisionIntelligence
}: SustainabilityIntelligencePaneProps) {
  const [signals, setSignals] = useState<SustainabilitySignal[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<string[]>(["All"]);
  const [impactFilter, setImpactFilter] = useState<"All" | "Critical" | "High" | "Medium" | "Low">("All");
  const [selectedSignal, setSelectedSignal] = useState<SustainabilitySignal | null>(null);

  // Filter panel state
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
  const [selectedTimeframe, setSelectedTimeframe] = useState<string>("All time");

  // Bookmarks, notes and hidden signals (saved in this browser, per client + user)
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set());
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [hiddenIds, setHiddenIds] = useState<Record<string, boolean>>({});
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Similar movements for the open signal
  const [similar, setSimilar] = useState<SimilarItem[]>([]);
  const [isFetchingSimilar, setIsFetchingSimilar] = useState(false);
  const [cardQuestions, setCardQuestions] = useState<string[]>([]);

  const detailsViewportRef = useRef<HTMLDivElement>(null);

  const storageKey = (name: string) => `sustainability_${name}_${clientId || "none"}_${userId || "none"}`;

  // ── Load the real signals from Supabase ────────────────────────────────────
  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      if (!clientId) {
        setSignals([]);
        setIsLoading(false);
        return;
      }
      setIsLoading(true);
      setErrorMsg(null);
      try {
        const { data, error } = await supabase
          .from("sustainability_signals")
          .select("*")
          .eq("client_id", clientId)
          .eq("module_id", SUSTAINABILITY_MODULE_ID)
          .order("source_published_date", { ascending: false });

        if (error) throw error;
        if (cancelled) return;

        const parsed = (data || []).map((d: any) => ({
          ...d,
          business_impact: parseBusinessImpact(d.business_impact)
        })) as SustainabilitySignal[];
        setSignals(parsed);
      } catch (err) {
        console.error("Failed to load sustainability signals:", err);
        if (!cancelled) setErrorMsg("Unable to load sustainability signals");
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    loadData();
    return () => {
      cancelled = true;
    };
  }, [clientId]);

  const fetchBookmarks = async () => {
    try {
      const [idMap, items] = await Promise.all([
        savedItemIds("sustainability"),
        listBookmarks("sustainability"),
      ]);
      const nextIds = new Set<string>();
      idMap.forEach((_bmId, itemId) => {
        nextIds.add(itemId);
      });
      const nextNotes: Record<string, string> = {};
      items.forEach((b) => {
        if (b.itemId) {
          nextIds.add(b.itemId);
          if (b.note) {
            nextNotes[b.itemId] = b.note;
          }
        }
      });
      setBookmarkedIds(nextIds);
      setNotes(nextNotes);
    } catch (e) {
      console.error("Error fetching sustainability bookmarks:", e);
    }
  };

  // ── Load bookmarks/notes from backend and hidden signals from localStorage ───
  useEffect(() => {
    fetchBookmarks();
    const handleUpdate = () => {
      fetchBookmarks();
    };
    window.addEventListener("bookmarks-updated", handleUpdate);

    try {
      const savedHidden = localStorage.getItem(storageKey("hidden"));
      setHiddenIds(savedHidden ? JSON.parse(savedHidden) : {});
    } catch (e) {
      console.warn("Error reading sustainability hidden state from localStorage", e);
    }

    return () => window.removeEventListener("bookmarks-updated", handleUpdate);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId, userId]);

  // ── Similar movements ─────────────────────
  useEffect(() => {
    const signalId = selectedSignal?.id;
    if (!signalId) {
      setSimilar([]);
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
        const res = await fetch(
          `${API_URL}/similar-items/sustainability/${encodeURIComponent(signalId as string)}`,
          {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
          }
        );
        if (!res.ok) {
          if (!cancelled) setSimilar([]);
          return;
        }
        const data = await res.json();
        if (!cancelled) {
          if (data && Array.isArray(data.similar)) {
            setSimilar(data.similar);
          } else {
            setSimilar([]);
          }
        }
      } catch (err) {
        console.warn("Similar movements error:", err);
        if (!cancelled) setSimilar([]);
      } finally {
        if (!cancelled) setIsFetchingSimilar(false);
      }
    }

    async function fetchQuestions() {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        const token = session?.access_token;
        const res = await fetch(`${API_URL}/card-questions/sustainability/${encodeURIComponent(signalId as string)}`, {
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
  }, [selectedSignal?.id]);

  const handleOpenSimilar = (openId: string) => {
    if (!openId) return;
    let target = filteredSignals.find((s) => s.id === openId);
    if (!target) {
      clearFilters();
      target = signals.find((s) => s.id === openId);
    }
    if (!target) {
      supabase
        .from("sustainability_signals")
        .select("*")
        .eq("id", openId)
        .maybeSingle()
        .then(({ data }) => {
          if (data) {
            const dateKey = formatDateToHeader(data.source_published_date);
            setExpandedDates((prev) => ({ ...prev, [dateKey]: true }));
            setSelectedSignal(data as SustainabilitySignal);
          }
        });
      return;
    }
    const dateKey = formatDateToHeader(target.source_published_date);
    setExpandedDates((prev) => ({ ...prev, [dateKey]: true }));
    setSelectedSignal(target);
  };

  // Scroll the detail pane back to the top when another signal opens
  useEffect(() => {
    if (detailsViewportRef.current) detailsViewportRef.current.scrollTop = 0;
  }, [selectedSignal?.id]);

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2500);
  };

  const handleSaveNote = async (htmlContent: string) => {
    if (!selectedSignal) return;
    const prevNotes = { ...notes };
    const prevSet = new Set(bookmarkedIds);
    const updatedNotes = { ...notes, [selectedSignal.id]: htmlContent };
    const nextSet = new Set(bookmarkedIds);
    nextSet.add(selectedSignal.id);
    setNotes(updatedNotes);
    setBookmarkedIds(nextSet);

    try {
      await saveBookmark("sustainability", selectedSignal.id, htmlContent || "");
      triggerToast(`Saved notes & bookmark for ${selectedSignal.signal_title}`);
    } catch (e) {
      console.error("Error saving sustainability bookmark/note:", e);
      setNotes(prevNotes);
      setBookmarkedIds(prevSet);
      triggerToast("Could not save. Please try again.");
    }
  };

  const handleHideSignal = (signal: SustainabilitySignal) => {
    const next = { ...hiddenIds, [signal.id]: true };
    setHiddenIds(next);
    try {
      localStorage.setItem(storageKey("hidden"), JSON.stringify(next));
    } catch (e) {
      console.warn("Error saving hidden signals", e);
    }
    triggerToast(`Hidden: ${signal.signal_title}`);
    setSelectedSignal(null);
  };

  const handleCategoryToggle = (cat: string) => {
    if (cat === "All") {
      setSelectedCategories(["All"]);
    } else {
      setSelectedCategories((prev) => {
        const withoutAll = prev.filter((c) => c !== "All");
        if (withoutAll.includes(cat)) {
          const next = withoutAll.filter((c) => c !== cat);
          return next.length === 0 ? ["All"] : next;
        } else {
          return [...withoutAll, cat];
        }
      });
    }
  };

  // ── Tabs: "All" + only the categories that have at least one signal ───────
  // (kept in the usual order; a category with no signals is not shown)
  const availableCategories = useMemo(() => {
    const present = new Set<string>();
    signals.forEach((s) => {
      if (hiddenIds[s.id]) return;
      const c = (s.category || "").trim();
      if (c) present.add(c);
    });
    const ordered = TAGS.filter((t) => t !== "All" && present.has(t));
    const extra = Array.from(present).filter((c) => !TAGS.includes(c)).sort();
    return ["All", ...ordered, ...extra];
  }, [signals, hiddenIds]);

  // If a selected tab disappears (for example the last signal in it was hidden), drop it
  useEffect(() => {
    setSelectedCategories((prev) => {
      if (prev.includes("All")) return prev;
      const kept = prev.filter((c) => availableCategories.includes(c));
      if (kept.length === 0) return ["All"];
      return kept.length === prev.length ? prev : kept;
    });
  }, [availableCategories]);

  // ── Filter signals ─────────────────────────────────────────────────────────
  const filteredSignals = useMemo(() => {
    let cutoffDateStr: string | null = null;
    if (selectedTimeframe !== "All time") {
      const match = selectedTimeframe.match(/\d+/);
      if (match) {
        const days = parseInt(match[0], 10);
        if (!isNaN(days) && days > 0) {
          const d = new Date();
          d.setUTCDate(d.getUTCDate() - days);
          cutoffDateStr = d.toISOString().split("T")[0];
        }
      }
    }

    const q = searchQuery.trim().toLowerCase();

    return signals.filter((sig) => {
      if (hiddenIds[sig.id]) return false;

      const matchCategory =
        selectedCategories.includes("All") ||
        selectedCategories.some((c) => c.toLowerCase() === (sig.category || "").toLowerCase());

      const matchSearch =
        !q ||
        (sig.signal_title || "").toLowerCase().includes(q) ||
        (sig.summary || "").toLowerCase().includes(q) ||
        (sig.category || "").toLowerCase().includes(q);

      const matchImpact =
        impactFilter === "All" || (sig.impact_level || "").toLowerCase() === impactFilter.toLowerCase();

      const matchDate = !cutoffDateStr || toDay(sig.source_published_date) >= cutoffDateStr;

      return matchCategory && matchSearch && matchImpact && matchDate;
    });
  }, [signals, searchQuery, selectedCategories, impactFilter, selectedTimeframe, hiddenIds]);

  const { groupedSignals, orderedGroupDates } = useMemo(() => {
    const groups: Record<string, SustainabilitySignal[]> = {};
    const dates: string[] = [];

    filteredSignals.forEach((sig) => {
      const dateKey = formatDateToHeader(sig.source_published_date);
      if (!groups[dateKey]) {
        groups[dateKey] = [];
        dates.push(dateKey);
      }
      groups[dateKey].push(sig);
    });

    return { groupedSignals: groups, orderedGroupDates: dates };
  }, [filteredSignals]);

  const [expandedDates, setExpandedDates] = useState<Record<string, boolean>>({});

  const toggleDateGroup = (dateGroup: string, gIdx: number) => {
    setExpandedDates((prev) => {
      const current = prev[dateGroup] !== undefined ? prev[dateGroup] : gIdx === 0;
      return { ...prev, [dateGroup]: !current };
    });
  };

  useEffect(() => {
    if (!navigatedItemId || isLoading) return;
    const target = signals.find((s) => s.id === navigatedItemId);
    if (target) {
      clearFilters();
      const dateKey = formatDateToHeader(target.source_published_date);
      setExpandedDates((prev) => ({ ...prev, [dateKey]: true }));
      setSelectedSignal(target);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          document.getElementById(`sustainability-card-${target.id}`)?.scrollIntoView({
            behavior: "smooth",
            block: "center",
          });
        });
      });
    }
    onClearNavigatedItem?.();
  }, [navigatedItemId, isLoading, signals]);

  const getAlertImpactScore = (impact: string): number => {
    const imp = (impact || "").toLowerCase();
    if (imp === "critical") return 4;
    if (imp === "high") return 3;
    if (imp === "medium") return 2;
    if (imp === "low") return 1;
    return 0;
  };

  const getUnifiedImpactBarClass = (sig: SustainabilitySignal, index: number) => {
    const score = getAlertImpactScore(sig.impact_level);
    if (index >= score) return "bg-zinc-200/80";

    switch (sig.impact_level) {
      case "Critical": return "bg-rose-500";
      case "High": return "bg-amber-500";
      case "Medium": return "bg-blue-500";
      case "Low": return "bg-emerald-500";
      default: return "bg-zinc-400";
    }
  };

  const getCategoryTagColor = (category: string) => {
    switch ((category || "").trim()) {
      case "Climate & Emissions": return "emerald";
      case "Energy Transition": return "amber";
      case "Water Management": return "cyan";
      case "Waste Management": return "orange";
      case "Biodiversity & Nature": return "green";
      case "Sustainable Supply Chains": return "blue";
      case "Workforce Sustainability": return "indigo";
      case "Social Impact": return "violet";
      case "Sustainable Innovation": return "purple";
      case "Green Investments": return "teal";
      case "ESG Governance": return "slate";
      default: return "blue";
    }
  };

  const getTagStyles = (tagColor: string) => {
    switch (tagColor) {
      case "rose": return "bg-[#fff0f0] border border-[#fecaca] text-[#821c1c]";
      case "amber": return "bg-[#fffbeb] border border-[#fde68a] text-[#78350f]";
      case "blue": return "bg-[#e0f2fe] border border-[#bae6fd] text-[#0369a1]";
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
      case "green": return "bg-green-50 border border-green-200 text-green-800";
      default: return "bg-zinc-100 border border-zinc-200 text-zinc-650";
    }
  };

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    impactFilter !== "All" ||
    selectedTimeframe !== "All time" ||
    (selectedCategories.length > 0 && !(selectedCategories.length === 1 && selectedCategories[0] === "All"));

  const clearFilters = () => {
    setSearchQuery("");
    setImpactFilter("All");
    setSelectedTimeframe("All time");
    setSelectedCategories(["All"]);
  };

  return (
    <div id="sustainability-intelligence-dashboard" className="flex-1 h-full flex bg-white overflow-hidden relative justify-center">

      {/* Toast notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-[200] bg-zinc-900 text-white px-4 py-2.5 rounded-[6px] text-xs font-sans shadow-xl border border-zinc-800 flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2 duration-200">
          <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Main column (same layout as Policy & Risk Monitor) */}
      <div id="sustainability-roadmap-column" className="w-full max-w-[1178px] mx-auto h-full flex flex-col bg-white flex-shrink-0 animate-fade-in border-x border-zinc-200">

        {/* Header section */}
        <div id="sustainability-header" className="h-[53px] px-4 border-b border-zinc-100 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-4">
            <h2
              id="sustainability-heading-title"
              style={{ fontFamily: "'Source Serif 4', Georgia, Cambria, 'Times New Roman', Times, serif" }}
              className="text-[19px] font-semibold tracking-tight text-zinc-900 select-none font-serif-source"
            >
              Sustainability Intelligence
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
                onClick={clearFilters}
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
                  onClick={clearFilters}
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
                placeholder="Search Sustainability Intelligence..."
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
              {/* Timeframe Buttons */}
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider font-sans">
                  Timeframe
                </span>
                <div className="flex items-center gap-1">
                  {["All time", "Last 14 days", "Last 30 days", "Last 60 days", "Last 90 days"].map((tf) => (
                    <button
                      key={tf}
                      type="button"
                      onClick={() => setSelectedTimeframe(tf)}
                      className={`px-2 py-0.5 text-[10px] font-medium rounded-[4px] border transition-all cursor-pointer ${
                        selectedTimeframe === tf
                          ? "bg-zinc-800 text-white border-zinc-800 shadow-xs font-semibold"
                          : "bg-white text-zinc-500 border-zinc-200 hover:text-zinc-800 hover:bg-zinc-100"
                      }`}
                    >
                      {tf}
                    </button>
                  ))}
                </div>
              </div>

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
                    onClick={() => setImpactFilter((prev) => (prev === "Critical" ? "All" : "Critical"))}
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
                        impactFilter === "High" ? "accent-amber-500" :
                        impactFilter === "Medium" ? "accent-blue-500" :
                        impactFilter === "Low" ? "accent-emerald-500" :
                        "accent-zinc-400"
                      }`}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => setImpactFilter((prev) => (prev === "Low" ? "All" : "Low"))}
                    className={`text-[9.5px] font-semibold tracking-tight cursor-pointer transition-colors ${
                      impactFilter === "Low" ? "text-emerald-600 font-bold" : "text-zinc-400 hover:text-zinc-600"
                    }`}
                    title="Filter by Low impact"
                  >
                    Low
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Category Filter Tags */}
        <div className="px-4 pt-2 pb-2 border-b border-zinc-100 bg-white flex-shrink-0 z-10 flex flex-col gap-1.5">
          <div className="overflow-x-auto max-w-full pb-0.5 scrollbar-none">
            <div className="inline-flex items-center p-0.5 bg-zinc-100 rounded-[8px] border border-zinc-200">
              {availableCategories.map((cat) => {
                const isSelected = selectedCategories.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => handleCategoryToggle(cat)}
                    className={`px-4 py-1.5 text-[12px] font-medium rounded-[6px] whitespace-nowrap transition-all cursor-pointer ${
                      isSelected
                        ? "bg-white text-zinc-900 shadow-sm font-semibold"
                        : "text-zinc-500 hover:text-zinc-800"
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Signals list workspace */}
        <div
          id="sustainability-signals-area"
          className={`relative flex-1 overflow-y-auto px-0 py-3 flex flex-col gap-4 transition-all duration-300 ${selectedSignal ? "blur-sm" : ""}`}
        >
          {selectedSignal && (
            <div
              className="absolute inset-0 z-50 bg-transparent cursor-pointer"
              onClick={() => setSelectedSignal(null)}
            />
          )}

          {isLoading ? (
            <div className="flex-1 flex items-center justify-center text-sm text-zinc-400">
              <div className="w-5 h-5 border-2 border-[#2d39d2] border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : errorMsg ? (
            <div className="flex-1 flex items-center justify-center text-sm text-rose-500 font-medium tracking-tight">
              {errorMsg}
            </div>
          ) : signals.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-sm text-zinc-500 font-medium tracking-tight">
              No data available
            </div>
          ) : filteredSignals.length === 0 ? (
            <div className="p-8 text-center text-zinc-400 text-xs font-sans">
              No matching sustainability signals for your filter parameters.
            </div>
          ) : (
            <div className="flex flex-col gap-4 animate-in fade-in duration-300 w-full">
              {orderedGroupDates.map((dateGroup, gIdx) => {
                const signalsInGroup = groupedSignals[dateGroup] || [];
                const isExpanded = expandedDates[dateGroup] !== undefined ? !!expandedDates[dateGroup] : gIdx === 0;

                return (
                  <div key={dateGroup} className="flex flex-col w-full font-sans">
                    {/* Date Header for Signals */}
                    <div
                      onClick={() => toggleDateGroup(dateGroup, gIdx)}
                      className="flex items-center justify-between py-1.5 px-4 cursor-pointer hover:bg-zinc-100/70 transition-colors select-none group/date w-full"
                    >
                      <div className="flex items-center gap-2">
                        <h3 className="text-[10px] font-bold text-zinc-600 tracking-wider uppercase group-hover/date:text-zinc-900 transition-colors">
                          {dateGroup}
                        </h3>
                        <span className="text-[9.5px] font-medium text-zinc-400 bg-zinc-100 px-1.5 py-0.5 rounded">
                          {signalsInGroup.length} {signalsInGroup.length === 1 ? "signal" : "signals"}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleDateGroup(dateGroup, gIdx);
                        }}
                        className="p-1 text-zinc-400 group-hover/date:text-zinc-700 hover:bg-zinc-200/60 transition-colors flex items-center justify-center rounded cursor-pointer"
                        title={isExpanded ? "Collapse" : "Expand"}
                      >
                        {isExpanded ? (
                          <Minus className="w-3.5 h-3.5 text-zinc-500" />
                        ) : (
                          <Plus className="w-3.5 h-3.5 text-zinc-500" />
                        )}
                      </button>
                    </div>

                    {/* List of cards in this date group */}
                    {isExpanded && (
                      <div className="w-full flex flex-col border-y border-zinc-200/80 divide-y divide-zinc-200/80 animate-in fade-in duration-150">
                        {signalsInGroup.map((sig) => {
                          const isSelected = selectedSignal?.id === sig.id;
                          const tagBadgeClass = getTagStyles(getCategoryTagColor(sig.category));
                          const selectedBorderClass = isSelected
                            ? "border-l-[3.5px] border-l-[#2d39d2]"
                            : "border-l-[3.5px] border-l-transparent";

                          return (
                            <div
                              key={sig.id}
                              id={`sustainability-card-${sig.id}`}
                              onClick={() => setSelectedSignal(sig)}
                              className={`w-full px-4 py-2 cursor-pointer transition-all flex items-start gap-3 justify-between hover:bg-zinc-50/70 ${selectedBorderClass} text-zinc-900 bg-white`}
                            >
                              {/* Left contents block */}
                              <div className="flex-1 flex flex-col items-start select-none">
                                <p className="text-[13px] font-semibold leading-snug text-zinc-900 font-sans">
                                  {sig.signal_title}
                                </p>
                                <div className={`mt-1 rounded-[3px] py-0.5 px-2 text-[9px] font-semibold tracking-tight inline-block font-sans ${tagBadgeClass}`}>
                                  {sig.category}
                                </div>
                              </div>

                              {/* Right impact indicator block */}
                              <div className="flex flex-col items-end flex-shrink-0 min-w-[65px] select-none pt-0.5">
                                <span className="text-[8.5px] font-bold tracking-wider text-zinc-400 mb-0.5 uppercase font-sans">
                                  IMPACT
                                </span>
                                <div className="flex gap-1 items-center">
                                  {Array.from({ length: 4 }).map((_, i) => {
                                    const colorCls = getUnifiedImpactBarClass(sig, i);
                                    return (
                                      <div
                                        key={i}
                                        className={`w-3 h-1 rounded-[0.5px] ${colorCls}`}
                                      />
                                    );
                                  })}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* RIGHT COLUMN: details of the selected signal */}
      {selectedSignal && (
        <div
          id="sustainability-content-pane"
          className="absolute top-0 right-0 w-[40%] h-full flex flex-col bg-white overflow-hidden shadow-2xl z-[100] animate-in slide-in-from-right duration-300 font-sans"
        >
          {/* Top header with Close button */}
          <div className="px-5 border-b border-zinc-100 flex items-center justify-end h-11 flex-shrink-0">
            <button
              onClick={() => setSelectedSignal(null)}
              className="w-6 h-6 flex items-center justify-center rounded hover:bg-zinc-100 text-zinc-400 hover:text-zinc-700 transition-colors cursor-pointer"
              title="Close details"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Details Viewport */}
          <div
            id="sustainability-details-viewport"
            ref={detailsViewportRef}
            className="flex-1 overflow-y-auto p-6 md:p-8 flex flex-col gap-5 animate-fade-in bg-[#fafafa]/30 select-text relative font-sans"
          >
            <div className="flex flex-col gap-2">
              <h1 className="text-xl sm:text-[22px] font-semibold leading-tight tracking-tight text-[#111827] font-sans">
                {selectedSignal.signal_title}
              </h1>

              {/* Category Pill and Action Icons */}
              <div className="flex items-center justify-between gap-4 mt-1 select-text">
                <span className={`rounded-[3px] py-0.5 px-2 text-[9px] font-semibold tracking-tight inline-block font-sans ${getTagStyles(getCategoryTagColor(selectedSignal.category))}`}>
                  {selectedSignal.category}
                </span>

                <div className="flex items-center gap-1.5 shrink-0 select-none">
                  <div className="relative group/btn flex items-center justify-center">
                    <button
                      onClick={() => setIsNoteModalOpen(true)}
                      className={`w-[22px] h-[22px] border rounded-[4px] flex items-center justify-center transition-colors duration-150 cursor-pointer ${
                        bookmarkedIds.has(selectedSignal.id)
                          ? "bg-amber-50/60 border-amber-200/80 text-amber-500 hover:bg-amber-100/35"
                          : "bg-[#fafafa] border-zinc-200 text-zinc-400 hover:text-zinc-650 hover:bg-zinc-100/50"
                      }`}
                    >
                      <Bookmark className={`w-3 h-3 ${bookmarkedIds.has(selectedSignal.id) ? "text-amber-500 fill-amber-500" : ""}`} />
                    </button>
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 hidden group-hover/btn:flex items-center bg-zinc-900 border border-zinc-800 text-white text-[10.5px] font-sans font-normal px-2 py-0.5 rounded shadow-md whitespace-nowrap z-50 pointer-events-none">
                      Notes & Bookmarks
                    </div>
                  </div>

                  <div className="relative group/btn flex items-center justify-center">
                    <button
                      onClick={() => handleHideSignal(selectedSignal)}
                      className="w-[22px] h-[22px] bg-[#fafafa] border border-zinc-200 text-zinc-400 hover:text-red-500 hover:bg-red-50/50 rounded-[4px] flex items-center justify-center transition-colors cursor-pointer"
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

            {/* Meta values and Impact bar row */}
            <div className="flex flex-col sm:flex-row justify-between items-start gap-4 border border-zinc-200 rounded-[4px] p-4 bg-zinc-50/30 select-text font-sans">
              <div className="flex flex-col gap-1 text-[12.5px] text-zinc-600 font-sans">
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-zinc-800 font-sans">Reported on:</span>{" "}
                  <span className="text-zinc-600 font-sans">{formatDateHuman(selectedSignal.source_published_date)}</span>
                  <div
                    className="relative group/info inline-flex items-center cursor-help ml-0.5"
                    title={`Source Type: ${selectedSignal.source_type || "News Report"}`}
                  >
                    <Info className="w-3.5 h-3.5 text-zinc-400 hover:text-zinc-600 transition-colors" />
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 hidden group-hover/info:flex items-center bg-zinc-900 border border-zinc-800 text-white text-[11px] font-sans font-normal px-2 py-0.5 rounded shadow-md whitespace-nowrap z-50 pointer-events-none">
                      {`Source Type: ${selectedSignal.source_type || "News Report"}`}
                    </div>
                  </div>
                </div>
                <div>
                  <span className="font-semibold text-zinc-800 font-sans">Region:</span>{" "}
                  <span className="text-zinc-600 font-sans">{selectedSignal.country || "Global"}</span>
                </div>
              </div>

              <div className="flex flex-col items-end gap-1.5 min-w-[100px] select-none">
                <span className="text-[9px] font-bold tracking-widest text-zinc-500 font-sans">IMPACT</span>
                <div className="flex items-center gap-1">
                  {Array.from({ length: 4 }).map((_, i) => {
                    const colorCls = getUnifiedImpactBarClass(selectedSignal, i);
                    return (
                      <div
                        key={i}
                        className={`w-3.5 h-1.5 rounded-[1.5px] transition-all ${colorCls}`}
                      />
                    );
                  })}
                </div>
                <span className="text-[12.5px] font-bold text-zinc-700 tracking-tight font-sans">
                  {selectedSignal.impact_level || "N/A"}
                </span>
              </div>
            </div>

            {/* Narrative summary and citation */}
            <div className="flex flex-col gap-4 text-[13px] leading-relaxed text-zinc-600 font-sans select-text">
              <p className="font-[350] text-zinc-800 leading-relaxed text-left" style={{ fontWeight: 350 }}>
                {selectedSignal.summary}
              </p>

              <div className="flex items-start gap-1.5 select-none text-[11px] text-zinc-600 mt-1">
                <span className="font-normal text-zinc-600 mt-[3px]">Reference:</span>
                {selectedSignal.source_article_url ? (
                  <a
                    href={selectedSignal.source_article_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => handleCustomSourceLinkClick(e, selectedSignal.source_article_url)}
                    className="group inline-flex items-center justify-center px-1.5 h-[17px] bg-zinc-100 border border-zinc-200 hover:border-blue-400 hover:bg-blue-50 hover:text-blue-600 rounded-[3px] text-[10px] font-semibold text-zinc-700 transition-colors cursor-pointer select-none"
                    title="Primary Source"
                  >
                    1
                  </a>
                ) : (
                  <span
                    className="group inline-flex items-center justify-center px-1.5 h-[17px] bg-zinc-100 border border-zinc-200 rounded-[3px] text-[10px] font-semibold text-zinc-700 select-none"
                    title="Primary Source"
                  >
                    1
                  </span>
                )}
              </div>
            </div>

            {/* Business Impact bullet section */}
            {selectedSignal.business_impact.length > 0 && (
              <div className="flex flex-col gap-2 mt-2">
                <h3 className="text-[13px] font-semibold tracking-tight text-zinc-800 font-sans">
                  Business Impact
                </h3>
                <div className="bg-[#eef1fe]/60 border border-violet-100 p-4 rounded-[4px] flex flex-col gap-3">
                  {selectedSignal.business_impact.map((bullet, idx) => (
                    <div key={idx} className="flex gap-2.5 items-start">
                      <span className="text-[#2d39d2] text-xs mt-1 shrink-0 select-none">•</span>
                      <p className="text-[13px] leading-relaxed text-zinc-800 font-[350] select-text font-sans" style={{ fontWeight: 350 }}>
                        {bullet}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Similar Sustainability Movements */}
            {similar.length > 0 && (
              <div className="flex flex-col gap-1.5 mt-4 select-text">
                <h3 className="text-[12.5px] font-medium tracking-tight text-zinc-900 font-sans select-text">
                  Similar Sustainability Movements
                </h3>
                <div className="flex flex-col gap-1.5 ml-1">
                  {similar.map((item, idx) => (
                    <div className="flex items-start gap-2 py-0.5 text-[12px]" key={item.id || item.open_id || idx}>
                      <CornerDownRight className="w-3 h-3 text-zinc-400 mt-[3px] shrink-0 select-none" />
                      <button
                        type="button"
                        onClick={() => handleOpenSimilar(item.open_id)}
                        className="text-left text-zinc-700 hover:text-[#2d39d2] transition-colors leading-normal hover:underline select-text font-normal cursor-pointer font-sans text-[12px] inline-flex items-baseline flex-wrap gap-x-1.5"
                      >
                        <span>{item.title}</span>
                        {item.date && (
                          <span className="text-[11px] text-zinc-400 font-sans font-normal shrink-0">
                            ({formatSimilarDate(item.date)})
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
                          if (onSwitchToDecisionIntelligence) {
                            onSwitchToDecisionIntelligence(q, "sustainability_intelligence", "Sustainability Intelligence", "Sustainability Intelligence");
                          }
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
        </div>
      )}

      {/* Note modal for saving notes/bookmarks */}
      {selectedSignal && (
        <NoteModal
          isOpen={isNoteModalOpen}
          onClose={() => setIsNoteModalOpen(false)}
          title={selectedSignal.signal_title}
          initialContent={notes[selectedSignal.id] || ""}
          onSave={handleSaveNote}
        />
      )}

    </div>
  );
}