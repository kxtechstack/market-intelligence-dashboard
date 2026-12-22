import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  Bookmark,
  Briefcase,
  Building,
  Building2,
  Car,
  Check,
  Code2,
  Cog,
  Compass,
  Cpu,
  Dna,
  Filter,
  FlaskConical,
  HardHat,
  HeartPulse,
  Landmark,
  Loader2,
  Minus,
  Mountain,
  Package,
  Pill,
  Plane,
  Plus,
  Radio,
  Search,
  Shield,
  ShieldCheck,
  Ship,
  ShoppingBag,
  ShoppingCart,
  Sprout,
  TrainFront,
  Truck,
  Wind,
  X,
  Zap,
} from "lucide-react";
import { API_URL } from "../constants";
import { supabase } from "../lib/supabase";

interface FindOpportunitiesPaneProps {
  onReturn?: () => void;
  clientId?: string;
  userId?: string;
  navigatedItemId?: string | null;
  onClearNavigatedItem?: () => void;
}

interface OpportunityItem {
  id: string;
  date: string; // YYYY-MM-DD
  company: string;
  industry: string | null;
  country: string | null;
  category: string;
  headline: string;
  summary?: string | null;
  fitReason?: string | null;
  signalCount?: number | null;
  status: "new" | "unread" | "opened" | string;
}

interface SignalEntry {
  id?: string;
  date: string;
  tag: string | null;
  title: string;
  description: string | null;
  url?: string | null;
  source?: string | null;
  moreLinks?: any[];
}

interface SimilarCompany {
  id?: string;
  name: string;
  industry?: string | null;
  country?: string | null;
  reason?: string | null;
  opportunityId?: string | null;
}

interface OpportunityDetail {
  id: string;
  kind?: "opportunity" | "company";
  status: "new" | "unread" | "opened" | string;
  company: {
    name: string;
    overview: string | null;
  };
  opportunity: {
    tag: string | null;
    detectedDate: string | null;
    headline: string | null;
    summary: string | null;
    fitReason: string | null;
    advice: string | null;
    signalCount?: number | null;
  };
  about: {
    hq?: string | null;
    revenue?: string | null;
    employees?: string | null;
    ceo?: string | null;
    website?: string | null;
    founded?: string | null;
    industry?: string | null;
    companyType?: string | null;
  } | null;
  signals: SignalEntry[];
  similarCompanies: SimilarCompany[];
}

const OPPORTUNITY_CATEGORIES = [
  "Leadership & Hiring",
  "Investments & Funding",
  "M&A Activity",
  "Product Launches",
  "Geographic Expansion",
  "Partnerships & Alliances",
  "Contracts & Business Wins",
  "Technology Adoption",
  "Facility Expansion",
  "Procurement & Tenders",
  "Strategic Initiatives",
  "Business Performance",
];

const TIMEFRAME_OPTIONS: Array<{ label: string; days: string }> = [
  { label: "All time", days: "all" },
  { label: "Last 14 days", days: "14" },
  { label: "Last 30 days", days: "30" },
  { label: "Last 60 days", days: "60" },
  { label: "Last 90 days", days: "90" },
];

const DEFAULT_TIMEFRAME = "Last 90 days";

function getIndustryIcon(industry: string | null | undefined) {
  const cls = "w-3.5 h-3.5 text-zinc-500";
  switch (industry) {
    case "Mining":
    case "Metals & Mining":
      return <Mountain className={cls} />;
    case "Software":
      return <Code2 className={cls} />;
    case "Healthcare":
      return <HeartPulse className={cls} />;
    case "Energy & Utilities":
      return <Zap className={cls} />;
    case "Retail & E-Commerce":
      return <ShoppingBag className={cls} />;
    case "Supply Chain":
      return <Truck className={cls} />;
    case "Industrial Automation":
    case "Semiconductors":
      return <Cpu className={cls} />;
    case "Financial Services":
    case "Banking":
      return <Landmark className={cls} />;
    case "Chemicals & Materials":
      return <FlaskConical className={cls} />;
    case "Telecommunications":
      return <Radio className={cls} />;
    case "Maritime & Freight":
      return <Ship className={cls} />;
    case "Aerospace & Defense":
      return <Plane className={cls} />;
    case "Biotechnology":
      return <Dna className={cls} />;
    case "Heavy Machinery":
      return <Cog className={cls} />;
    case "Engineering & Construction":
      return <HardHat className={cls} />;
    case "Automotive & EV":
      return <Car className={cls} />;
    case "Asset Management":
      return <Briefcase className={cls} />;
    case "Agriculture":
      return <Sprout className={cls} />;
    case "Forestry & Packaging":
      return <Package className={cls} />;
    case "Transportation":
      return <TrainFront className={cls} />;
    case "Cybersecurity":
      return <ShieldCheck className={cls} />;
    case "Insurance":
      return <Shield className={cls} />;
    case "Travel & Hospitality":
      return <Building className={cls} />;
    case "Pharmaceuticals":
      return <Pill className={cls} />;
    case "Clean Energy":
      return <Wind className={cls} />;
    case "Civil Engineering":
      return <Compass className={cls} />;
    case "Consumer Goods":
      return <ShoppingCart className={cls} />;
    case "MedTech":
      return <Activity className={cls} />;
    default:
      return <Building2 className={cls} />;
  }
}

function getSignalTagClass(tag: string | null | undefined) {
  switch (tag) {
    case "Fundraising":
    case "Investments & Funding":
      return "bg-emerald-50 border border-emerald-200 text-emerald-800";
    case "Key hire":
    case "Leadership & Hiring":
      return "bg-indigo-50 border border-indigo-200 text-indigo-800";
    case "Expansion":
    case "Geographic Expansion":
    case "Facility Expansion":
      return "bg-amber-50 border border-amber-200 text-amber-800";
    case "Partnership":
    case "Partnerships & Alliances":
      return "bg-zinc-100 border border-zinc-200 text-zinc-700";
    case "Product":
    case "Product Launches":
      return "bg-violet-50 border border-violet-200 text-violet-800";
    default:
      return "bg-zinc-100 border border-zinc-200 text-zinc-700";
  }
}

function isPresentFact(val: unknown): val is string {
  if (val === null || val === undefined) return false;
  const s = String(val).trim();
  if (!s) return false;
  const lower = s.toLowerCase();
  if (
    s === "-" ||
    s === "—" ||
    lower === "n/a" ||
    lower === "na" ||
    lower === "unknown" ||
    lower === "null"
  ) {
    return false;
  }
  return true;
}

function formatShortDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "";
  const match = dateStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return dateStr;
  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const m = months[monthIdx];
  if (!m || !day || !year) return dateStr;
  return `${day} ${m} ${year}`;
}

function formatDetectedDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "";
  const trimmed = dateStr.trim();
  if (/^detected\s+/i.test(trimmed)) return trimmed;
  const formatted = formatShortDate(trimmed);
  return formatted ? `Detected ${formatted}` : "";
}

export default function FindOpportunitiesPane({
  userId,
  navigatedItemId,
  onClearNavigatedItem,
}: FindOpportunitiesPaneProps) {
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedTimeframe, setSelectedTimeframe] = useState<string>(DEFAULT_TIMEFRAME);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>("All");

  const [opportunities, setOpportunities] = useState<OpportunityItem[]>([]);
  const [listLoading, setListLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [selectedOpportunity, setSelectedOpportunity] = useState<OpportunityItem | null>(null);
  const [detailItem, setDetailItem] = useState<OpportunityDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState<boolean>(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(() => new Set());
  const [bookmarkUpdatingId, setBookmarkUpdatingId] = useState<string | null>(null);

  const [showAllSignals, setShowAllSignals] = useState(false);
  const [restorePromptItem, setRestorePromptItem] = useState<OpportunityItem | null>(null);
  const [restoring, setRestoring] = useState(false);
  const [expandedDates, setExpandedDates] = useState<Record<string, boolean>>({});

  const detailsViewportRef = useRef<HTMLDivElement | null>(null);
  const listReqSeqRef = useRef(0);
  const detailReqSeqRef = useRef(0);

  const oppFetch = useCallback(async (path: string, options: RequestInit = {}) => {
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession();
    if (error || !session || !session.access_token) {
      throw new Error("User not authenticated or session expired.");
    }
    const res = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${session.access_token}`,
        "Content-Type": "application/json",
        ...((options.headers as Record<string, string>) || {}),
      },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.ok === false) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data;
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const activeDaysParam = useMemo(() => {
    const found = TIMEFRAME_OPTIONS.find((tf) => tf.label === selectedTimeframe);
    return found ? found.days : "90";
  }, [selectedTimeframe]);

  const activeTypeParam = useMemo(() => {
    return selectedCategoryFilter === "All" ? "all" : selectedCategoryFilter;
  }, [selectedCategoryFilter]);

  const fetchList = useCallback(async () => {
    const seq = ++listReqSeqRef.current;
    setListLoading(true);
    setErrorMessage(null);
    try {
      const params = new URLSearchParams({
        days: activeDaysParam,
        type: activeTypeParam,
        search: debouncedSearch,
      });
      const data = await oppFetch(`/find-opportunities/list?${params.toString()}`);
      if (listReqSeqRef.current !== seq) return;
      setOpportunities(Array.isArray(data.items) ? data.items : []);
    } catch (err: any) {
      if (listReqSeqRef.current !== seq) return;
      setOpportunities([]);
      setErrorMessage(err?.message || "Failed to load opportunities.");
    } finally {
      if (listReqSeqRef.current === seq) {
        setListLoading(false);
      }
    }
  }, [activeDaysParam, activeTypeParam, debouncedSearch, oppFetch]);

  useEffect(() => {
    fetchList();
  }, [fetchList, userId]);

  const fetchBookmarks = useCallback(async () => {
    try {
      const data = await oppFetch(`/bookmarks?module=opportunities&idsOnly=1`);
      const next = new Set<string>();
      if (Array.isArray(data.itemIds)) {
        for (const entry of data.itemIds) {
          if (entry && entry.itemId) {
            next.add(String(entry.itemId));
          }
        }
      }
      setBookmarkedIds(next);
    } catch (err: any) {
      console.error("Failed to fetch opportunity bookmarks:", err);
    }
  }, [oppFetch]);

  useEffect(() => {
    fetchBookmarks();
    const handleUpdate = () => {
      fetchBookmarks();
    };
    window.addEventListener("bookmarks-updated", handleUpdate);
    return () => window.removeEventListener("bookmarks-updated", handleUpdate);
  }, [fetchBookmarks, userId]);

  const hasActiveFilters = Boolean(
    searchQuery.trim() !== "" ||
      selectedCategoryFilter !== "All" ||
      selectedTimeframe !== DEFAULT_TIMEFRAME
  );

  const resetFilters = () => {
    setSearchQuery("");
    setDebouncedSearch("");
    setSelectedTimeframe(DEFAULT_TIMEFRAME);
    setSelectedCategoryFilter("All");
  };

  const filteredOpportunities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return opportunities.filter((item) => {
      if (selectedCategoryFilter !== "All" && item.category !== selectedCategoryFilter) return false;
      if (q) {
        const hay = `${item.company || ""} ${item.industry || ""} ${item.country || ""} ${item.category || ""} ${item.headline || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [opportunities, searchQuery, selectedCategoryFilter]);

  const formatDateHeader = (dateStr: string) => {
    const parts = (dateStr || "").split("-");
    if (parts.length !== 3) return dateStr;
    const d = new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])));
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    });
  };

  const { groupedOpportunities, orderedDates } = useMemo(() => {
    const groups: Record<string, OpportunityItem[]> = {};
    const dates: string[] = [];

    filteredOpportunities.forEach((item) => {
      const label = formatDateHeader(item.date);
      if (!groups[label]) {
        groups[label] = [];
        dates.push(label);
      }
      groups[label].push(item);
    });

    return { groupedOpportunities: groups, orderedDates: dates };
  }, [filteredOpportunities]);

  const toggleDateGroup = (dateGroup: string) => {
    setExpandedDates((prev) => {
      const current = prev[dateGroup] !== undefined ? prev[dateGroup] : true;
      return { ...prev, [dateGroup]: !current };
    });
  };

  const openItemById = useCallback(async (id: string, rowItem?: OpportunityItem) => {
    const seq = ++detailReqSeqRef.current;
    const matchedInList = rowItem || opportunities.find((o) => o.id === id);
    setSelectedOpportunity(
      matchedInList || {
        id,
        date: "",
        company: "",
        industry: null,
        country: null,
        category: "",
        headline: "",
        status: "opened",
      }
    );
    setDetailItem(null);
    setDetailError(null);
    setDetailLoading(true);
    setShowAllSignals(false);

    try {
      await oppFetch(`/find-opportunities/item/${encodeURIComponent(id)}/opened`, {
        method: "POST",
      });

      setOpportunities((prev) =>
        prev.map((row) => (row.id === id ? { ...row, status: "opened" } : row))
      );
      setSelectedOpportunity((prev) =>
        prev && prev.id === id ? { ...prev, status: "opened" } : prev
      );
    } catch (err: any) {
      setErrorMessage(err?.message || "Failed to mark opportunity as opened.");
    }

    try {
      const data = await oppFetch(`/find-opportunities/item/${encodeURIComponent(id)}`);
      if (detailReqSeqRef.current !== seq) return;
      const loadedItem: OpportunityDetail | null = data.item || null;
      setDetailItem(loadedItem);
      if (loadedItem) {
        setSelectedOpportunity((prev) =>
          prev && prev.id === id
            ? {
                ...prev,
                company: prev.company || loadedItem.company?.name || "",
                headline: prev.headline || loadedItem.opportunity?.headline || "",
                status: "opened",
              }
            : prev
        );
      }
    } catch (err: any) {
      if (detailReqSeqRef.current !== seq) return;
      setDetailError(err?.message || "Failed to load opportunity details.");
    } finally {
      if (detailReqSeqRef.current === seq) {
        setDetailLoading(false);
      }
    }
  }, [oppFetch, opportunities]);

  const openSimilarCompany = useCallback(async (comp: SimilarCompany) => {
    if (comp.opportunityId) { openItemById(comp.opportunityId); detailsViewportRef.current?.scrollTo({ top: 0 }); return; }
    if (!comp.id) return;
    const seq = ++detailReqSeqRef.current;
    setSelectedOpportunity({ id: comp.id, date: "", company: comp.name, industry: comp.industry || null, country: comp.country || null, category: "", headline: "", status: "opened" });
    setDetailItem(null);
    setDetailError(null);
    setDetailLoading(true);
    setShowAllSignals(false);
    try {
      const data = await oppFetch(`/find-opportunities/company/${encodeURIComponent(comp.id)}`);
      if (detailReqSeqRef.current !== seq) return;
      setDetailItem(data.item || null);
    } catch (err: any) {
      if (detailReqSeqRef.current !== seq) return;
      setDetailError(err?.message || "Failed to load company details.");
    } finally {
      if (detailReqSeqRef.current === seq) setDetailLoading(false);
    }
    detailsViewportRef.current?.scrollTo({ top: 0 });
  }, [oppFetch, openItemById]);

  const handleRowClick = (item: OpportunityItem) => {
    openItemById(item.id, item);
  };

  useEffect(() => {
    if (!navigatedItemId) return;
    const targetId = navigatedItemId;
    onClearNavigatedItem?.();
    openItemById(targetId);
  }, [navigatedItemId, onClearNavigatedItem, openItemById]);

  const handleClosePane = () => {
    detailReqSeqRef.current += 1;
    setSelectedOpportunity(null);
    setDetailItem(null);
    setDetailError(null);
    setDetailLoading(false);
  };

  const handleConfirmRestore = async () => {
    if (!restorePromptItem || restoring) return;
    const idToRestore = restorePromptItem.id;
    setRestoring(true);
    setErrorMessage(null);
    try {
      const data = await oppFetch(
        `/find-opportunities/item/${encodeURIComponent(idToRestore)}/opened`,
        { method: "DELETE" }
      );
      const nextStatus = data.status || data.item?.status || "unread";
      setOpportunities((prev) =>
        prev.map((row) => (row.id === idToRestore ? { ...row, status: nextStatus } : row))
      );
      if (selectedOpportunity?.id === idToRestore) {
        handleClosePane();
      }
      setRestorePromptItem(null);
    } catch (err: any) {
      setErrorMessage(err?.message || "Failed to restore opportunity status.");
    } finally {
      setRestoring(false);
    }
  };

  const toggleBookmark = async (rowId: string) => {
    if (!rowId || bookmarkUpdatingId === rowId) return;
    const currentlyBookmarked = bookmarkedIds.has(rowId);
    setBookmarkUpdatingId(rowId);
    setErrorMessage(null);

    setBookmarkedIds((prev) => {
      const next = new Set(prev);
      if (currentlyBookmarked) next.delete(rowId);
      else next.add(rowId);
      return next;
    });

    try {
      if (currentlyBookmarked) {
        await oppFetch(`/bookmarks/item`, {
          method: "DELETE",
          body: JSON.stringify({
            module: "opportunities",
            itemType: "opportunity",
            itemId: rowId,
          }),
        });
      } else {
        await oppFetch(`/bookmarks`, {
          method: "POST",
          body: JSON.stringify({
            module: "opportunities",
            itemType: "opportunity",
            itemId: rowId,
          }),
        });
      }
      window.dispatchEvent(new CustomEvent("bookmarks-updated"));
    } catch (err: any) {
      setBookmarkedIds((prev) => {
        const next = new Set(prev);
        if (currentlyBookmarked) next.add(rowId);
        else next.delete(rowId);
        return next;
      });
      setErrorMessage(err?.message || "Failed to update bookmark.");
    } finally {
      setBookmarkUpdatingId(null);
    }
  };

  const aboutFacts = useMemo(() => {
    if (!detailItem?.about) return [];
    const candidates: Array<{ label: string; value: unknown }> = [
      { label: "HQ", value: detailItem.about.hq },
      { label: "Revenue (est.)", value: detailItem.about.revenue },
      { label: "Employees", value: detailItem.about.employees },
      { label: "CEO", value: detailItem.about.ceo },
      { label: "Website", value: detailItem.about.website },
      { label: "Founded", value: detailItem.about.founded },
      { label: "Industry", value: detailItem.about.industry },
      { label: "Company type", value: detailItem.about.companyType },
    ];
    return candidates.filter((f): f is { label: string; value: string } =>
      isPresentFact(f.value)
    );
  }, [detailItem]);

  const signalsList = detailItem?.signals || [];
  const visibleSignals = showAllSignals ? signalsList : signalsList.slice(0, 10);
  const similarCompaniesList = detailItem?.similarCompanies || [];
  const isCompanyOnly = detailItem?.kind === "company";
  const activeBookmarkId = isCompanyOnly ? "" : (detailItem?.id || selectedOpportunity?.id || "");

  return (
    <div id="find-opportunities-dashboard" className="flex-1 h-full flex bg-white overflow-hidden relative justify-center font-sans">
      {/* Main Column */}
      <div id="find-opportunities-column" className="w-full max-w-[1178px] mx-auto h-full flex flex-col bg-white flex-shrink-0 animate-fade-in border-x border-zinc-200">
        
        {/* Header section */}
        <div id="find-opportunities-header" className="h-[53px] px-4 border-b border-zinc-100 flex items-center justify-between flex-shrink-0 bg-white">
          <div className="flex items-center gap-4">
            <h2 
              id="find-opportunities-heading-title" 
              style={{ fontFamily: "'Source Serif 4', Georgia, Cambria, 'Times New Roman', Times, serif" }}
              className="text-[19px] font-semibold tracking-tight text-zinc-900 select-none font-serif-source"
            >
              Find Opportunities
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
                onClick={resetFilters}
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
                  onClick={resetFilters}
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
                placeholder="Search Find Opportunities..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full text-xs bg-transparent text-zinc-800 outline-none placeholder:text-zinc-400"
              />
              {searchQuery && (
                <button
                  type="button"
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
                  {TIMEFRAME_OPTIONS.map((tf) => (
                    <button
                      key={tf.label}
                      type="button"
                      onClick={() => setSelectedTimeframe(tf.label)}
                      className={`px-2 py-0.5 text-[10px] font-medium rounded-[4px] border transition-all cursor-pointer ${
                        selectedTimeframe === tf.label
                          ? "bg-zinc-800 text-white border-zinc-800 shadow-xs font-semibold"
                          : "bg-white text-zinc-500 border-zinc-200 hover:text-zinc-800 hover:bg-zinc-100"
                      }`}
                    >
                      {tf.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Category Filter Dropdown */}
              <div className="flex items-center gap-2 select-none">
                <span className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider font-sans">
                  Category
                </span>
                <select
                  value={selectedCategoryFilter}
                  onChange={(e) => setSelectedCategoryFilter(e.target.value)}
                  className="text-[10px] border border-zinc-200 bg-white rounded-[4px] px-2 py-1 text-zinc-700 outline-none focus:border-zinc-300 cursor-pointer"
                >
                  <option value="All">All Categories</option>
                  {OPPORTUNITY_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Small error message */}
        {errorMessage && (
          <div className="px-4 py-2 bg-rose-50 border-b border-rose-200 flex items-center justify-between gap-2 text-[11.5px] text-rose-700 flex-shrink-0">
            <span>{errorMessage}</span>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              className="text-rose-500 hover:text-rose-800 cursor-pointer p-0.5"
              title="Dismiss"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Opportunity Cards List */}
        <div
          className={`relative flex-1 overflow-y-auto py-3 flex flex-col gap-4 bg-white transition-all duration-300 ${
            selectedOpportunity ? "blur-sm" : ""
          }`}
        >
          {selectedOpportunity && (
            <div
              className="absolute inset-0 z-50 bg-transparent cursor-pointer"
              onClick={handleClosePane}
            />
          )}

          {listLoading ? (
            <div className="p-12 flex flex-col items-center justify-center gap-2 text-zinc-400 text-xs">
              <Loader2 className="w-5 h-5 animate-spin text-zinc-400" />
              <span>Loading opportunities…</span>
            </div>
          ) : filteredOpportunities.length === 0 ? (
            <div className="p-8 text-center text-zinc-400 text-xs">
              No opportunities found for this period.
            </div>
          ) : (
            <div className="flex flex-col gap-4 w-full animate-in fade-in duration-200">
              {orderedDates.map((dateLabel) => {
                const itemsInGroup = groupedOpportunities[dateLabel] || [];
                const isExpanded = expandedDates[dateLabel] !== undefined ? !!expandedDates[dateLabel] : true;

                return (
                  <div key={dateLabel} className="flex flex-col w-full">
                    {/* Date Header with slight yellowish background */}
                    <div
                      onClick={() => toggleDateGroup(dateLabel)}
                      className="flex items-center justify-between py-1.5 px-4 cursor-pointer bg-[#fefce8]/80 hover:bg-[#fef9c3]/50 transition-colors select-none group/date w-full"
                    >
                      <div className="flex items-center gap-2">
                        <h3 className="text-[10px] font-bold text-zinc-600 tracking-wider uppercase group-hover/date:text-zinc-900 transition-colors">
                          {dateLabel}
                        </h3>
                        <span className="text-[9.5px] font-medium text-zinc-500 bg-amber-100/60 px-1.5 py-0.5 rounded">
                          {itemsInGroup.length} {itemsInGroup.length === 1 ? "Opportunity" : "Opportunities"}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleDateGroup(dateLabel);
                        }}
                        className="p-1 text-zinc-400 group-hover/date:text-zinc-700 hover:bg-amber-200/40 transition-colors flex items-center justify-center rounded cursor-pointer"
                        title={isExpanded ? "Collapse" : "Expand"}
                      >
                        {isExpanded ? (
                          <Minus className="w-3.5 h-3.5 text-zinc-500" />
                        ) : (
                          <Plus className="w-3.5 h-3.5 text-zinc-500" />
                        )}
                      </button>
                    </div>

                    {/* 5-Column Borderless Rows (no vertical lines, no table header) */}
                    {isExpanded && (
                      <div className="w-full flex flex-col border-y border-zinc-200/80 divide-y divide-zinc-200/80">
                        {itemsInGroup.map((item) => {
                          const isOpened = item.status === "opened";
                          const isNew = item.status === "new";
                          const isSelected = selectedOpportunity?.id === item.id;
                          const industryAndCountry = [item.industry, item.country]
                            .filter((v): v is string => Boolean(v && v.trim()))
                            .join(" · ");

                          return (
                            <div
                              key={item.id}
                              onClick={() => handleRowClick(item)}
                              className={`w-full px-4 py-1.5 cursor-pointer transition-colors grid grid-cols-[20px_1.2fr_1fr_1.35fr_1.6fr_64px] items-center gap-3 border-l-[3.5px] ${
                                isSelected
                                  ? "border-l-[#2d39d2] bg-[#eef1fe]/30"
                                  : "border-l-transparent bg-white hover:bg-zinc-50/70"
                              }`}
                            >
                              {/* Column 0: Industry Icon */}
                              <div
                                className="flex items-center justify-center select-none"
                                title={item.industry || undefined}
                              >
                                {getIndustryIcon(item.industry)}
                              </div>

                              {/* Column 1: Company */}
                              <div className="text-[12.5px] font-medium text-zinc-900 truncate select-none">
                                {item.company}
                              </div>

                              {/* Column 2: Industry / Country */}
                              <div className="text-[12px] text-zinc-600 truncate select-none">
                                {industryAndCountry}
                              </div>

                              {/* Column 3: Category */}
                              <div className="text-[12px] text-zinc-700 truncate select-none">
                                {item.category}
                              </div>

                              {/* Column 4: Headline */}
                              <div className="text-[12.5px] font-medium text-zinc-800 truncate select-none">
                                {item.headline}
                              </div>

                              {/* Column 5: Status ("new" -> New label, "unread" -> Unread label, "opened" -> tick box) */}
                              <div className="flex items-center justify-end select-none">
                                {isOpened ? (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setRestorePromptItem(item);
                                    }}
                                    className="inline-flex items-center justify-center w-5 h-5 rounded-[3px] hover:bg-zinc-100 transition-colors cursor-pointer"
                                    title="Restore status"
                                  >
                                    <span className="inline-flex items-center justify-center w-4 h-4 rounded-[3px] border border-zinc-700 bg-white text-zinc-900">
                                      <Check className="w-3 h-3 stroke-[2.5]" />
                                    </span>
                                  </button>
                                ) : (
                                  <span
                                    className={`inline-flex items-center px-1.5 py-0.5 rounded-[3px] text-[9.5px] font-semibold border ${
                                      isNew
                                        ? "bg-[#eef1fe] text-[#2d39d2] border-[#c7d2fe]"
                                        : "bg-zinc-100 text-zinc-600 border-zinc-200"
                                    }`}
                                  >
                                    {isNew ? "New" : "Unread"}
                                  </span>
                                )}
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

      {/* RIGHT COLUMN: Expanded Pane */}
      {selectedOpportunity && (
        <div
          id="opportunity-content-pane"
          className="absolute top-0 right-0 w-[48%] h-full flex flex-col bg-white overflow-hidden shadow-2xl z-[100] animate-in slide-in-from-right duration-300 font-sans border-l border-zinc-200"
        >
          {/* Top header with Close button */}
          <div className="px-5 border-b border-zinc-100 flex items-center justify-between h-11 flex-shrink-0">
            <div />
            <button
              type="button"
              onClick={handleClosePane}
              className="w-6 h-6 flex items-center justify-center rounded hover:bg-zinc-100 text-zinc-400 hover:text-zinc-700 transition-colors cursor-pointer"
              title="Close details"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Details Viewport */}
          <div
            ref={detailsViewportRef}
            key={selectedOpportunity.id}
            id="opportunity-details-viewport"
            className="flex-1 overflow-y-auto overflow-x-hidden py-4 md:py-5 flex flex-col gap-4 animate-fade-in bg-[#fafafa]/30 select-text relative font-sans"
          >
            {/* Company Overview Block */}
            <div className="px-6 md:px-8 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-6 h-6 rounded-[4px] border border-zinc-200 bg-zinc-50 flex items-center justify-center shrink-0">
                    <Landmark className="w-3.5 h-3.5 text-zinc-700" />
                  </div>
                  <h1 className="text-xl sm:text-[22px] font-semibold leading-tight tracking-tight text-[#111827] font-sans truncate">
                    {detailItem?.company?.name || selectedOpportunity.company}
                  </h1>
                </div>

                {activeBookmarkId && (
                  <button
                    type="button"
                    onClick={() => toggleBookmark(activeBookmarkId)}
                    disabled={bookmarkUpdatingId === activeBookmarkId}
                    className={`w-[24px] h-[24px] border rounded-[4px] flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                      bookmarkedIds.has(activeBookmarkId)
                        ? "bg-amber-50/60 border-amber-200/80 text-amber-500 hover:bg-amber-100/35"
                        : "bg-[#fafafa] border-zinc-200 text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100/50"
                    }`}
                    title="Bookmark"
                  >
                    <Bookmark
                      className={`w-3.5 h-3.5 ${
                        bookmarkedIds.has(activeBookmarkId) ? "text-amber-500 fill-amber-500" : ""
                      }`}
                    />
                  </button>
                )}
              </div>

              {isCompanyOnly && (
                <p className="text-[12px] text-zinc-500">
                  No signal right now. This company is in the same space as your leads. Worth watching.
                </p>
              )}

              {detailItem?.company?.overview && (
                <p
                  className="text-[13px] leading-[1.45] text-zinc-800 font-[350] font-sans text-left"
                  style={{ fontWeight: 350 }}
                >
                  {detailItem.company.overview}
                </p>
              )}
            </div>

            {detailLoading ? (
              <div className="px-6 md:px-8 py-10 flex items-center justify-center gap-2 text-xs text-zinc-400">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Loading opportunity details…</span>
              </div>
            ) : detailError ? (
              <div className="px-6 md:px-8 py-4">
                <div className="px-3 py-2 rounded-[4px] bg-rose-50 border border-rose-200 text-[12px] text-rose-700">
                  {detailError}
                </div>
              </div>
            ) : detailItem ? (
              <>
                {!isCompanyOnly && (
                  <>
                    <div className="border-t border-zinc-200/80 w-full" />

                    {/* About the opportunity */}
                    <div className="px-6 md:px-8 flex flex-col gap-1.5">
                      <div className="flex items-center">
                        <h2 className="text-[13px] font-semibold tracking-tight text-zinc-900 font-sans">
                          About the opportunity
                        </h2>
                      </div>

                      {(detailItem.opportunity.tag || detailItem.opportunity.detectedDate) && (
                        <div className="flex items-center gap-2">
                          {detailItem.opportunity.tag && (
                            <span
                              className={`rounded-[3px] py-0.5 px-2 text-[9px] font-semibold tracking-tight inline-block font-sans ${getSignalTagClass(
                                detailItem.opportunity.tag
                              )}`}
                            >
                              {detailItem.opportunity.tag}
                            </span>
                          )}
                          {detailItem.opportunity.detectedDate && (
                            <span className="text-[11.5px] text-zinc-500 font-sans">
                              {formatDetectedDate(detailItem.opportunity.detectedDate)}
                            </span>
                          )}
                        </div>
                      )}

                      {detailItem.opportunity.headline && (
                        <h3 className="text-[16px] font-semibold leading-tight tracking-tight text-[#111827] font-sans">
                          {detailItem.opportunity.headline}
                        </h3>
                      )}

                      {detailItem.opportunity.summary && (
                        <p
                          className="text-[13px] leading-[1.45] text-zinc-800 font-[350] font-sans"
                          style={{ fontWeight: 350 }}
                        >
                          {detailItem.opportunity.summary}
                        </p>
                      )}

                      {detailItem.opportunity.fitReason && (
                        <p
                          className="text-[12.5px] leading-[1.45] text-zinc-800 font-[350] font-sans pt-0.5"
                          style={{ fontWeight: 350 }}
                        >
                          <span className="font-semibold text-zinc-900">Why it fits you: </span>
                          {detailItem.opportunity.fitReason}
                        </p>
                      )}

                      {detailItem.opportunity.advice && (
                        <p
                          className="text-[12.5px] leading-[1.45] text-zinc-800 font-[350] font-sans"
                          style={{ fontWeight: 350 }}
                        >
                          <span className="font-semibold text-zinc-900">Next step: </span>
                          {detailItem.opportunity.advice}
                        </p>
                      )}
                    </div>
                  </>
                )}

                {/* About the company (hidden if all facts are null) */}
                {aboutFacts.length > 0 && (
                  <>
                    <div className="border-t border-zinc-200/80 w-full" />

                    <div className="px-6 md:px-8 flex flex-col gap-2">
                      <div className="flex items-center">
                        <h2 className="text-[13px] font-semibold tracking-tight text-zinc-900 font-sans">
                          About the company
                        </h2>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-y-2.5 gap-x-4 border border-zinc-200 rounded-[4px] p-3 bg-zinc-50/30">
                        {aboutFacts.map((fact) => (
                          <div key={fact.label} className="flex flex-col gap-0.5">
                            <span className="text-[11px] leading-tight text-zinc-500 font-normal font-sans">
                              {fact.label}
                            </span>
                            <span className="text-[12.5px] leading-tight font-semibold text-zinc-900 font-sans break-words">
                              {fact.value}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {!isCompanyOnly && (
                  <>
                    <div className="border-t border-zinc-200/80 w-full" />

                    {/* Latest signals */}
                    <div className="px-6 md:px-8 flex flex-col gap-2">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <h2 className="text-[13px] font-semibold tracking-tight text-zinc-900 font-sans">
                          Latest signals
                        </h2>
                        <span className="text-[11.5px] text-zinc-500 font-sans">
                          {signalsList.length} {signalsList.length === 1 ? "signal" : "signals"}. Context for your outreach.
                        </span>
                      </div>

                      {signalsList.length > 0 ? (
                        <>
                          <div className="flex flex-col border-y border-zinc-200/80 divide-y divide-zinc-200/80 bg-white">
                            {visibleSignals.map((sig, idx) => (
                              <div
                                key={sig.id || idx}
                                className="py-2 px-2 flex flex-col gap-1 hover:bg-zinc-50/60 transition-colors"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-[11.5px] leading-none text-zinc-500 font-sans">
                                      {formatShortDate(sig.date)}
                                    </span>
                                    {sig.tag && (
                                      <span
                                        className={`rounded-[3px] py-0.5 px-2 text-[9px] font-semibold tracking-tight inline-block font-sans ${getSignalTagClass(
                                          sig.tag
                                        )}`}
                                      >
                                        {sig.tag}
                                      </span>
                                    )}
                                    {sig.source && (
                                      <span className="text-[10.5px] leading-none text-zinc-400 font-sans">
                                        {sig.source}
                                      </span>
                                    )}
                                  </div>
                                  {sig.url && (
                                    <a
                                      href={sig.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="w-5 h-5 rounded-[4px] border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-500 hover:text-zinc-900 flex items-center justify-center shrink-0 cursor-pointer"
                                      title="Open signal source"
                                    >
                                      <ArrowUpRight className="w-3 h-3" />
                                    </a>
                                  )}
                                </div>
                                <div className="w-full flex flex-col gap-0.5">
                                  <h4 className="text-[13px] font-semibold text-zinc-900 leading-tight font-sans">
                                    {sig.title}
                                  </h4>
                                  {sig.description && (
                                    <p
                                      className="text-[11.5px] leading-[1.4] text-zinc-700 font-[350] font-sans"
                                      style={{ fontWeight: 350 }}
                                    >
                                      {sig.description}
                                    </p>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>

                          <div className="flex items-center justify-between pt-0.5">
                            <span className="text-[11.5px] text-zinc-500 font-sans">
                              Showing {visibleSignals.length} of {signalsList.length} signals
                            </span>
                            {signalsList.length > 10 && (
                              <button
                                type="button"
                                onClick={() => setShowAllSignals((prev) => !prev)}
                                className="px-3 py-1 text-[11.5px] font-medium text-zinc-700 bg-white border border-zinc-200 rounded-[4px] hover:bg-zinc-50 transition-colors cursor-pointer font-sans"
                              >
                                {showAllSignals ? "Show fewer" : `Show all ${signalsList.length}`}
                              </button>
                            )}
                          </div>
                        </>
                      ) : (
                        <div className="text-[12px] text-zinc-400 py-2">
                          No signals available.
                        </div>
                      )}
                    </div>
                  </>
                )}

                {/* Similar companies (hidden when empty) */}
                {similarCompaniesList.length > 0 && (
                  <>
                    <div className="border-t border-zinc-200/80 w-full" />

                    <div className="px-6 md:px-8 flex flex-col gap-2 pb-1">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <h2 className="text-[13px] font-semibold tracking-tight text-zinc-900 font-sans">
                          Similar companies
                        </h2>
                        <span className="text-[11.5px] text-zinc-500 font-sans">
                          Same space, but no clear signal right now. Worth watching.
                        </span>
                      </div>

                      <div className="flex flex-col bg-white border-b border-zinc-200/80">
                        <div className="py-2 px-1 grid grid-cols-[1.15fr_0.9fr_1.6fr] items-center gap-3 border-b border-zinc-200/80">
                          <span className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider font-sans">
                            Company
                          </span>
                          <span className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider font-sans">
                            Industry
                          </span>
                          <span className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider font-sans">
                            Reason
                          </span>
                        </div>

                        <div className="divide-y divide-zinc-200/80">
                          {similarCompaniesList.map((comp) => (
                            <div
                              key={comp.id || comp.name}
                              onClick={() => openSimilarCompany(comp)}
                              className="py-2.5 px-1 grid grid-cols-[1.15fr_0.9fr_1.6fr] items-start gap-3 hover:bg-zinc-50/60 transition-colors cursor-pointer"
                            >
                              <div className="text-[12.5px] font-semibold text-zinc-900 break-words font-sans">
                                {comp.name}
                              </div>

                              <div className="text-[12px] text-zinc-700 break-words font-sans">
                                {comp.industry || ""}
                              </div>

                              <div className="text-[12px] text-zinc-600 break-words font-sans">
                                {comp.reason || ""}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </>
            ) : null}
          </div>
        </div>
      )}

      {/* Restore Status Confirmation Modal */}
      {restorePromptItem && (
        <div
          className="fixed inset-0 bg-black/30 backdrop-blur-2xs z-50 flex items-center justify-center p-4"
          onClick={() => !restoring && setRestorePromptItem(null)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-[8px] border border-zinc-200 shadow-xl p-5 animate-in fade-in duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3 mb-3">
              <h3 className="text-[14.5px] font-semibold text-zinc-900">Restore Status</h3>
              <button
                type="button"
                disabled={restoring}
                onClick={() => setRestorePromptItem(null)}
                className="p-1 text-zinc-400 hover:text-zinc-700 rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[12.5px] text-zinc-600 leading-relaxed mb-5">
              Do you want to restore the status of{" "}
              <span className="font-medium text-zinc-900">{restorePromptItem.headline}</span>?
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={restoring}
                onClick={() => setRestorePromptItem(null)}
                className="px-3 py-1.5 text-[12px] font-medium text-zinc-600 bg-white border border-zinc-200 rounded-[4px] hover:bg-zinc-50 transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={restoring}
                onClick={handleConfirmRestore}
                className="px-3 py-1.5 text-[12px] font-medium bg-zinc-900 text-white rounded-[4px] hover:bg-black transition-colors cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
              >
                {restoring && <Loader2 className="w-3 h-3 animate-spin" />}
                <span>Restore status</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
