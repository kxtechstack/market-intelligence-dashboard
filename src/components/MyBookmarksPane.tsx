import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import {
  Bookmark,
  Loader2,
  Search,
  ArrowUpDown,
  Shield,
  BarChart2,
  Telescope,
  ExternalLink,
  ChevronDown,
  Check,
  X,
  Plus,
  FileText,
  Pencil,
  Trash2,
  Crosshair,
  Leaf,
  MessageSquare,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import NoteModal from "./NoteModal";
import {
  BookmarkItem,
  BookmarkModule,
  listBookmarks,
  bookmarkModules,
  removeBookmark,
  setBookmarkNote,
  addGeneralNote,
} from "../lib/bookmarksApi";

interface MyBookmarksPaneProps {
  clientId: string;
  userId: string;
  onNavigate: (module: string, id: string) => void;
}

const stripHtml = (html: string): string =>
  html
    .replace(/<br\s*[/]?>/gi, "\n")
    .replace(/<\/(p|div|li|h1|h2|h3|h4|h5|h6)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();

const getFirstLineOfNote = (html: string) => {
  if (!html) return "Untitled Note";
  const text = stripHtml(html);
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  return lines[0] || "Untitled Note";
};

const getModuleIcon = (module: string) => {
  switch (module) {
    case "policy":
      return <Shield className="w-3 h-3" />;
    case "market":
      return <BarChart2 className="w-3 h-3" />;
    case "outlook":
      return <Telescope className="w-3 h-3" />;
    case "competitor":
      return <Crosshair className="w-3 h-3" />;
    case "sustainability":
      return <Leaf className="w-3 h-3" />;
    case "vom":
      return <MessageSquare className="w-3 h-3" />;
    default:
      return <Bookmark className="w-3 h-3" />;
  }
};

const getBookmarkTitle = (b: BookmarkItem): string => {
  if (b.module === "note") {
    return b.title || getFirstLineOfNote(b.note || "");
  }
  return (
    b.title ||
    b.item?.signal_title ||
    b.item?.title ||
    b.item?.trend_name ||
    b.item?.name ||
    b.itemId ||
    "Untitled Insight"
  );
};

const getBookmarkSummary = (b: BookmarkItem): string => {
  if (b.module === "note") {
    return b.note || "";
  }
  const base = b.summary || "";
  const itemSummary =
    b.item?.write_up?.summary ||
    b.item?.summary ||
    b.item?.description ||
    "";
  if (itemSummary && itemSummary.length > base.length) {
    return itemSummary;
  }
  return base || itemSummary;
};

const parseBusinessImpact = (raw: unknown): string[] => {
  if (Array.isArray(raw)) return raw.map((x) => String(x)).filter(Boolean);
  if (typeof raw === "string" && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.map((x) => String(x)).filter(Boolean);
    } catch {
      return [raw];
    }
  }
  return [];
};

const formatSavedDate = (iso?: string | null): string => {
  if (!iso) return "N/A";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "N/A";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
};

const BookmarkCard = React.memo(({
  bookmark,
  moduleLabel,
  onSelect,
  onUnbookmark,
  onDeleteNote,
}: {
  bookmark: BookmarkItem;
  moduleLabel: string;
  onSelect: (b: BookmarkItem) => void;
  onUnbookmark: (b: BookmarkItem) => void;
  onDeleteNote: (b: BookmarkItem) => void;
}) => {
  const isGeneralNote = bookmark.module === "note";
  const title = getBookmarkTitle(bookmark);
  const category = bookmark.category || bookmark.item?.category || bookmark.item?.sector || bookmark.itemType || "Insight";
  const savedDate = formatSavedDate(bookmark.savedAt);

  return (
    <div
      onClick={() => onSelect(bookmark)}
      className={`w-full px-6 md:px-8 py-2.5 flex items-center justify-between gap-4 cursor-pointer transition-colors ${
        isGeneralNote
          ? "bg-amber-50/40 hover:bg-amber-50/70 border-l-2 border-l-amber-400/70"
          : "bg-white hover:bg-zinc-50"
      }`}
    >
      <div className="flex-1 flex flex-col gap-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="text-[9px] font-bold uppercase tracking-widest text-zinc-600">
            {isGeneralNote ? "General Notes" : `${category} • ${moduleLabel.toUpperCase()}`}
          </span>
        </div>
        <h3 className="text-[12.5px] font-normal text-zinc-800 truncate hover:text-violet-600 transition-colors">
          {title}
        </h3>
        <span className="text-[11px] text-zinc-400 font-medium">Saved {savedDate}</span>
      </div>
      <div className="flex items-center gap-3 shrink-0">
        {isGeneralNote ? (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDeleteNote(bookmark);
            }}
            className="p-1.5 text-zinc-600 hover:text-red-600 hover:bg-zinc-100 rounded-[4px] transition-colors cursor-pointer"
            title="Delete note"
          >
            <Trash2 className="w-4 h-4 text-zinc-600 hover:text-red-600" />
          </button>
        ) : (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onUnbookmark(bookmark);
            }}
            className="p-1.5 text-violet-600 hover:bg-violet-50 rounded-[4px] transition-colors cursor-pointer"
            title="Remove bookmark"
          >
            <Bookmark className="w-4 h-4 fill-violet-600" />
          </button>
        )}
      </div>
    </div>
  );
});

export default function MyBookmarksPane({ onNavigate }: MyBookmarksPaneProps) {
  const [loading, setLoading] = useState(true);
  const [allBookmarks, setAllBookmarks] = useState<BookmarkItem[]>([]);
  const [modules, setModules] = useState<BookmarkModule[]>([]);
  const [editingGeneralNote, setEditingGeneralNote] = useState<BookmarkItem | null>(null);
  const [bookmarkToRemove, setBookmarkToRemove] = useState<BookmarkItem | null>(null);
  const [noteToDelete, setNoteToDelete] = useState<BookmarkItem | null>(null);
  const [bookmarkNoteToDeleteId, setBookmarkNoteToDeleteId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"recent" | "oldest">("recent");
  const [activeFilter, setActiveFilter] = useState<string>("all");
  const [selectedBookmarkId, setSelectedBookmarkId] = useState<string | null>(null);
  const [isSortOpen, setIsSortOpen] = useState(false);
  const [isAddNoteOpen, setIsAddNoteOpen] = useState(false);
  const [isEditBookmarkNoteOpen, setIsEditBookmarkNoteOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const sortRef = useRef<HTMLDivElement>(null);
  const sidePanelRef = useRef<HTMLDivElement>(null);

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (sortRef.current && !sortRef.current.contains(target)) {
        setIsSortOpen(false);
      }
      if (sidePanelRef.current && !sidePanelRef.current.contains(target)) {
        const isModalClick = (target as HTMLElement)?.closest?.('.fixed, [role="dialog"]');
        if (!isModalClick) {
          setSelectedBookmarkId(null);
        }
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const resetFilters = () => {
    setSearchQuery("");
    setActiveFilter("all");
    setSortBy("recent");
  };

  const fetchAll = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [items, mods] = await Promise.all([
        listBookmarks(),
        bookmarkModules(),
      ]);
      setAllBookmarks(items);
      setModules(mods);
    } catch (err) {
      console.error("Error fetching bookmarks:", err);
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll(false);
    const handleUpdate = () => {
      fetchAll(true);
    };
    window.addEventListener("bookmarks-updated", handleUpdate);
    return () => window.removeEventListener("bookmarks-updated", handleUpdate);
  }, [fetchAll]);

  const moduleMap = useMemo(() => {
    const map = new Map<string, BookmarkModule>();
    modules.forEach((m) => map.set(m.module, m));
    return map;
  }, [modules]);

  const moduleCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    allBookmarks.forEach((b) => {
      counts[b.module] = (counts[b.module] || 0) + 1;
    });
    return counts;
  }, [allBookmarks]);

  const selectedBookmark = useMemo(
    () => (selectedBookmarkId ? allBookmarks.find((b) => b.id === selectedBookmarkId) || null : null),
    [allBookmarks, selectedBookmarkId]
  );

  const handleUnbookmark = async (b: BookmarkItem) => {
    const prev = allBookmarks;
    setAllBookmarks((cur) => cur.filter((item) => item.id !== b.id));
    if (selectedBookmarkId === b.id) {
      setSelectedBookmarkId(null);
    }
    try {
      await removeBookmark(b.id);
    } catch (err) {
      console.error("Error removing bookmark:", err);
      setAllBookmarks(prev);
      triggerToast("Could not save. Please try again.");
    }
  };

  const handleDeleteGeneralNote = async (b: BookmarkItem) => {
    const prev = allBookmarks;
    setAllBookmarks((cur) => cur.filter((item) => item.id !== b.id));
    if (selectedBookmarkId === b.id) {
      setSelectedBookmarkId(null);
    }
    try {
      await setBookmarkNote(b.id, "");
    } catch (err) {
      console.error("Error deleting general note:", err);
      setAllBookmarks(prev);
      triggerToast("Could not save. Please try again.");
    }
  };

  const allFilteredSortedBookmarks = useMemo(() => {
    let list = [...allBookmarks];

    if (activeFilter !== "all") {
      list = list.filter((b) => b.module === activeFilter);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter((b) => {
        const title = getBookmarkTitle(b).toLowerCase();
        const summary = stripHtml(getBookmarkSummary(b)).toLowerCase();
        const noteText = stripHtml(b.note || "").toLowerCase();
        return title.includes(q) || summary.includes(q) || noteText.includes(q);
      });
    }

    list.sort((a, b) => {
      const timeA = a.savedAt ? new Date(a.savedAt).getTime() : 0;
      const timeB = b.savedAt ? new Date(b.savedAt).getTime() : 0;
      if (sortBy === "recent") return timeB - timeA;
      return timeA - timeB;
    });

    return list;
  }, [allBookmarks, activeFilter, searchQuery, sortBy]);

  if (loading) {
    return (
      <div className="flex-1 h-full bg-[#fafafa] flex items-center justify-center p-8">
        <Loader2 className="w-6 h-6 text-violet-500 animate-spin" />
      </div>
    );
  }

  const totalCount = allBookmarks.length;
  const generalNotesCount = moduleCounts["note"] || 0;
  const visibleModules = modules.filter((m) => m.module !== "note");

  return (
    <div className="flex-1 h-full flex bg-white overflow-hidden relative justify-center select-none">
      <div className="w-full max-w-[1178px] mx-auto h-full flex flex-col bg-white flex-shrink-0 animate-fade-in border-x border-zinc-200 overflow-y-auto">
        {/* Header Section */}
        <div className="h-[53px] px-4 border-b border-zinc-100 flex items-center justify-between flex-shrink-0 bg-white">
          <div className="flex items-center gap-4">
            <h2
              style={{ fontFamily: "'Source Serif 4', Georgia, Cambria, 'Times New Roman', Times, serif" }}
              className="text-[19px] font-semibold tracking-tight text-zinc-900 select-none font-serif-source"
            >
              My Notes & Bookmarks
            </h2>
          </div>
        </div>

        <div className="px-6 md:px-8 py-4 md:py-5 flex flex-col gap-4">
          <div className="flex flex-col gap-3">
            {/* Search, Sort, and Add Note row */}
            <div className="flex items-center gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                <input
                  type="text"
                  placeholder="Search bookmarks & notes..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-white border border-zinc-200 rounded-[4px] py-2 pl-10 pr-4 text-[13px] focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500/50 transition-all placeholder:text-zinc-400"
                />
              </div>

              {/* Sort Dropdown */}
              <div className="relative" ref={sortRef}>
                <button
                  onClick={() => setIsSortOpen(!isSortOpen)}
                  className="shrink-0 flex items-center gap-2 px-3.5 py-2 bg-white border border-zinc-200 rounded-[6px] text-[12px] font-medium text-zinc-700 hover:bg-zinc-50 transition-colors shadow-2xs cursor-pointer"
                >
                  <ArrowUpDown className="w-3.5 h-3.5 text-zinc-400" />
                  <span className="whitespace-nowrap">
                    Sort: {sortBy === "recent" ? "Recently saved" : "Oldest first"}
                  </span>
                  <ChevronDown className={`w-3.5 h-3.5 text-zinc-400 transition-transform ${isSortOpen ? "rotate-180" : ""}`} />
                </button>

                {isSortOpen && (
                  <div className="absolute right-0 mt-1.5 w-52 bg-white border border-zinc-200 rounded-[4px] shadow-lg py-1 z-50">
                    <div className="px-3 py-2 border-b border-zinc-100">
                      <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Sort Order</span>
                    </div>
                    {[
                      { id: "recent", label: "Recently saved" },
                      { id: "oldest", label: "Oldest first" },
                    ].map((option) => (
                      <button
                        key={option.id}
                        onClick={() => {
                          setSortBy(option.id as "recent" | "oldest");
                          setIsSortOpen(false);
                        }}
                        className="w-full flex items-center justify-between px-3 py-2 text-[13px] text-zinc-700 hover:bg-zinc-50 transition-colors text-left"
                      >
                        <span>{option.label}</span>
                        {sortBy === option.id && <Check className="w-3.5 h-3.5 text-violet-600" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Add Note transparent button next to Sort button */}
              <button
                onClick={() => {
                  setEditingGeneralNote(null);
                  setIsAddNoteOpen(true);
                }}
                className="shrink-0 flex items-center gap-1.5 px-3.5 py-2 bg-transparent hover:bg-zinc-100 text-zinc-700 hover:text-zinc-900 border border-zinc-300 hover:border-zinc-400 text-[12px] font-medium rounded-[6px] transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-zinc-500" />
                <span className="whitespace-nowrap">Add Note</span>
              </button>

              {/* Reset Button */}
              {(searchQuery || activeFilter !== "all" || sortBy !== "recent") && (
                <button
                  onClick={resetFilters}
                  className="text-[12px] font-bold text-zinc-400 hover:text-violet-600 transition-colors whitespace-nowrap ml-1 cursor-pointer"
                >
                  Reset filters
                </button>
              )}
            </div>

            {/* Module Filter Pills */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              <button
                onClick={() => setActiveFilter("all")}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-[4px] border text-[10px] font-medium transition-all whitespace-nowrap cursor-pointer ${
                  activeFilter === "all"
                    ? "bg-zinc-900 border-zinc-900 text-white shadow-sm shadow-zinc-200"
                    : "bg-white border-zinc-200 text-zinc-600 hover:border-zinc-300 hover:bg-zinc-50"
                }`}
              >
                All ({totalCount})
              </button>

              {visibleModules.map((mod) => (
                <button
                  key={mod.module}
                  onClick={() => setActiveFilter(mod.module)}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-[4px] border text-[10px] font-medium transition-all whitespace-nowrap cursor-pointer ${
                    activeFilter === mod.module
                      ? "bg-zinc-900 border-zinc-900 text-white shadow-sm shadow-zinc-200"
                      : "bg-white border-zinc-200 text-zinc-600 hover:border-zinc-300 hover:bg-zinc-50"
                  }`}
                >
                  {getModuleIcon(mod.module)}
                  {mod.label} ({moduleCounts[mod.module] || 0})
                </button>
              ))}

              <button
                onClick={() => setActiveFilter("note")}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-[4px] border text-[10px] font-medium transition-all whitespace-nowrap cursor-pointer ${
                  activeFilter === "note"
                    ? "bg-zinc-900 border-zinc-900 text-white shadow-sm shadow-zinc-200"
                    : "bg-white border-zinc-200 text-zinc-600 hover:border-zinc-300 hover:bg-zinc-50"
                }`}
              >
                <FileText className="w-3 h-3" />
                General Notes ({generalNotesCount})
              </button>
            </div>

            {allFilteredSortedBookmarks.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-center font-sans bg-white border border-dashed border-zinc-200 rounded-xl">
                <Bookmark className="w-8 h-8 text-zinc-200 mb-2" />
                <p className="text-xs text-zinc-400 font-medium">
                  {searchQuery || activeFilter !== "all"
                    ? "No bookmarks match your filters."
                    : "No bookmarked items or notes found."}
                </p>
              </div>
            ) : (
              <div className="w-auto flex flex-col border-y border-zinc-200 divide-y divide-zinc-200 bg-white mb-20 -mx-6 md:-mx-8">
                {allFilteredSortedBookmarks.map((b) => {
                  const label = b.label || moduleMap.get(b.module)?.label || b.module;
                  return (
                    <BookmarkCard
                      key={b.id}
                      bookmark={b}
                      moduleLabel={label}
                      onSelect={(item) => {
                        setIsEditBookmarkNoteOpen(false);
                        setSelectedBookmarkId(item.id);
                      }}
                      onUnbookmark={(item) => setBookmarkToRemove(item)}
                      onDeleteNote={(item) => setNoteToDelete(item)}
                    />
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Side Panel Overlay */}
      <AnimatePresence>
        {selectedBookmark && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/25 backdrop-blur-sm z-[99] transition-all"
            />

            <motion.div
              ref={sidePanelRef}
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
              className="fixed top-0 right-0 h-full w-[540px] max-w-[92vw] bg-white shadow-2xl z-[100] flex flex-col border-l border-zinc-200 select-text"
            >
              {/* Header - Top Actions & Saved Date */}
              <div className="px-6 pt-3.5 pb-2.5 flex items-center justify-between gap-2 border-b border-zinc-100 select-text">
                <span className="text-[11px] font-normal text-zinc-700 select-text">
                  Saved {formatSavedDate(selectedBookmark.savedAt)}
                </span>
                <div className="flex items-center gap-2 select-none">
                  {selectedBookmark.module === "note" ? (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setNoteToDelete(selectedBookmark);
                      }}
                      className="p-1.5 hover:bg-zinc-100 rounded-full transition-colors text-zinc-600 hover:text-red-600 cursor-pointer"
                      title="Delete note"
                    >
                      <Trash2 className="w-4 h-4 text-zinc-600 hover:text-red-600" />
                    </button>
                  ) : (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setBookmarkToRemove(selectedBookmark);
                      }}
                      className="p-1.5 hover:bg-zinc-100 rounded-full transition-colors text-black cursor-pointer"
                      title="Remove bookmark"
                    >
                      <Bookmark className="w-4 h-4 fill-black" />
                    </button>
                  )}
                  <button
                    onClick={() => setSelectedBookmarkId(null)}
                    className="p-1.5 hover:bg-zinc-100 rounded-full transition-colors text-black cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Content - Scrollable & Selectable */}
              {selectedBookmark.module === "note" ? (
                <div className="flex-1 overflow-y-auto px-6 py-5 font-sans flex flex-col gap-4 select-text">
                  <div className="flex items-center gap-1.5 select-text">
                    <span className="text-[9px] font-bold uppercase tracking-widest text-zinc-600 select-text">
                      General Notes
                    </span>
                  </div>

                  <h2 className="text-[15px] font-bold text-zinc-950 leading-snug select-text">
                    {getBookmarkTitle(selectedBookmark)}
                  </h2>

                  <div className="bg-amber-50/50 border border-amber-200/80 rounded-[6px] p-4 flex flex-col gap-2.5 select-text mt-1">
                    <div className="flex items-center justify-between select-none border-b border-amber-200/60 pb-2">
                      <div className="flex items-center gap-1.5 text-[#2e5f7f] font-semibold text-[11px] uppercase tracking-wider">
                        <FileText className="w-3.5 h-3.5" />
                        <span>Note Content</span>
                      </div>
                      <button
                        onClick={() => {
                          setEditingGeneralNote(selectedBookmark);
                          setIsAddNoteOpen(true);
                        }}
                        className="text-[11px] font-medium text-[#2e5f7f] hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>Edit Note</span>
                      </button>
                    </div>

                    <div
                      className="note-wysiwyg-content text-[13px] text-zinc-800 leading-relaxed font-sans pt-1 select-text"
                      dangerouslySetInnerHTML={{ __html: selectedBookmark.note || "" }}
                    />
                  </div>
                </div>
              ) : (
                (() => {
                  const moduleLabel =
                    selectedBookmark.label ||
                    moduleMap.get(selectedBookmark.module)?.label ||
                    selectedBookmark.module;
                  const category =
                    selectedBookmark.category ||
                    selectedBookmark.item?.category ||
                    selectedBookmark.item?.sector ||
                    selectedBookmark.itemType ||
                    "Insight";
                  const title = getBookmarkTitle(selectedBookmark);
                  const summary = getBookmarkSummary(selectedBookmark);
                  const impacts = parseBusinessImpact(
                    selectedBookmark.item?.business_impact ||
                      selectedBookmark.item?.write_up?.business_impact
                  );
                  const savedNote = selectedBookmark.note || "";
                  const hasNote = Boolean(savedNote && savedNote.trim());

                  return (
                    <div className="flex-1 overflow-y-auto px-6 py-5 font-sans flex flex-col gap-4 select-text">
                      {/* Category • Module */}
                      <div className="flex items-center gap-1.5 select-text">
                        <span className="text-[9px] font-bold uppercase tracking-widest text-zinc-600 select-text">
                          {category} • {moduleLabel.toUpperCase()}
                        </span>
                      </div>

                      {/* Title */}
                      <h2 className="text-[15px] font-bold text-zinc-950 leading-snug select-text">
                        {title}
                      </h2>

                      {/* Description & Impact */}
                      <div className="flex flex-col gap-3 pt-1 select-text">
                        {summary && (
                          <p className="text-[13px] font-light text-zinc-900 leading-relaxed select-text">
                            {summary}
                          </p>
                        )}

                        {impacts.length > 0 && (
                          <div className="bg-zinc-50 border border-zinc-200 rounded-[4px] p-3.5 flex flex-col gap-2 select-text">
                            <h3 className="text-[10px] font-bold text-zinc-800 uppercase tracking-widest select-text">
                              Business Impact
                            </h3>
                            <div className="flex flex-col gap-1.5 select-text">
                              <div className="flex gap-2 select-text">
                                <div className="w-1.5 h-1.5 rounded-full bg-zinc-800 mt-1.5 shrink-0 select-none" />
                                <p className="text-[11.5px] text-zinc-900 leading-snug font-medium select-text">
                                  {impacts[0]}
                                </p>
                              </div>
                              {impacts.length > 1 && (
                                <span className="text-[10px] font-bold text-zinc-700 ml-3.5 select-text">
                                  +{impacts.length - 1} more in full insight
                                </span>
                              )}
                            </div>
                          </div>
                        )}

                        {/* My Note Section */}
                        <div className="bg-amber-50/50 border border-amber-200/80 rounded-[6px] p-3.5 flex flex-col gap-2 select-text mt-1">
                          <div className="flex items-center justify-between select-none">
                            <div className="flex items-center gap-1.5 text-[#2e5f7f] font-semibold text-[11px] uppercase tracking-wider">
                              <FileText className="w-3.5 h-3.5" />
                              <span>My Note</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => setIsEditBookmarkNoteOpen(true)}
                                className="text-[11px] font-medium text-[#2e5f7f] hover:underline flex items-center gap-1 cursor-pointer"
                              >
                                <Pencil className="w-3 h-3" />
                                <span>{hasNote ? "Edit Note" : "Add Note"}</span>
                              </button>
                              {hasNote && (
                                <button
                                  onClick={() => setBookmarkNoteToDeleteId(selectedBookmark.id)}
                                  className="text-[11px] font-medium text-red-600 hover:underline flex items-center gap-1 cursor-pointer ml-1"
                                  title="Delete Note"
                                >
                                  <Trash2 className="w-3 h-3 text-red-600" />
                                  <span>Delete Note</span>
                                </button>
                              )}
                            </div>
                          </div>

                          {hasNote ? (
                            <div
                              className="note-wysiwyg-content text-[12.5px] text-zinc-800 leading-relaxed font-sans pt-1 select-text"
                              dangerouslySetInnerHTML={{ __html: savedNote }}
                            />
                          ) : (
                            <p className="text-[12px] italic text-zinc-400 font-sans select-text">
                              No note added yet for this bookmark. Click &quot;Add Note&quot; to write one.
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })()
              )}

              {/* Footer Actions */}
              {selectedBookmark.module !== "note" && (
                <div className="px-6 py-4 border-t border-zinc-200 flex justify-start bg-white select-none">
                  <button
                    onClick={() => {
                      const targetTab =
                        selectedBookmark.tab ||
                        moduleMap.get(selectedBookmark.module)?.tab;
                      if (targetTab && selectedBookmark.itemId) {
                        onNavigate(targetTab, selectedBookmark.itemId);
                        setSelectedBookmarkId(null);
                      }
                    }}
                    className="flex items-center gap-2 px-5 py-2 bg-black text-white rounded-[4px] text-[12px] font-bold hover:bg-zinc-800 transition-all shadow-sm w-fit cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Open full insight
                  </button>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Remove Bookmark Confirmation Modal */}
      <AnimatePresence>
        {bookmarkToRemove && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-[150] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-lg shadow-xl border border-zinc-200 max-w-sm w-full p-5 flex flex-col gap-4 font-sans select-none"
            >
              <div className="flex items-start gap-3">
                <div className="p-2 bg-red-50 text-red-600 rounded-full shrink-0">
                  <Bookmark className="w-5 h-5 fill-red-600 text-red-600" />
                </div>
                <div className="flex flex-col gap-1">
                  <h3 className="text-[14px] font-bold text-zinc-900">Remove Bookmark?</h3>
                  <p className="text-[12px] text-zinc-600 leading-relaxed">
                    Are you sure you want to remove this bookmark?
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-100">
                <button
                  onClick={() => setBookmarkToRemove(null)}
                  className="px-3.5 py-1.5 text-[12px] font-medium text-zinc-700 hover:bg-zinc-100 rounded-[4px] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={async () => {
                    if (bookmarkToRemove) {
                      const target = bookmarkToRemove;
                      setBookmarkToRemove(null);
                      await handleUnbookmark(target);
                    }
                  }}
                  className="px-3.5 py-1.5 text-[12px] font-medium text-white bg-red-600 hover:bg-red-700 rounded-[4px] transition-colors cursor-pointer shadow-2xs"
                >
                  Remove
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete General Note Confirmation Modal */}
      <AnimatePresence>
        {noteToDelete && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-[160] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-lg shadow-xl border border-zinc-200 max-w-sm w-full p-5 flex flex-col gap-4 font-sans select-none"
            >
              <div className="flex items-start gap-3">
                <div className="p-2 bg-red-50 text-red-600 rounded-full shrink-0">
                  <Trash2 className="w-5 h-5 text-red-600" />
                </div>
                <div className="flex flex-col gap-1">
                  <h3 className="text-[14px] font-bold text-zinc-900">Delete Note?</h3>
                  <p className="text-[12px] text-zinc-600 leading-relaxed">
                    Are you sure you want to delete this note? This action cannot be undone.
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-100">
                <button
                  onClick={() => setNoteToDelete(null)}
                  className="px-3.5 py-1.5 text-[12px] font-medium text-zinc-700 hover:bg-zinc-100 rounded-[4px] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={async () => {
                    if (noteToDelete) {
                      const target = noteToDelete;
                      setNoteToDelete(null);
                      await handleDeleteGeneralNote(target);
                    }
                  }}
                  className="px-3.5 py-1.5 text-[12px] font-medium text-white bg-red-600 hover:bg-red-700 rounded-[4px] transition-colors cursor-pointer shadow-2xs"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Bookmark Note Confirmation Modal */}
      <AnimatePresence>
        {bookmarkNoteToDeleteId && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-[160] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-lg shadow-xl border border-zinc-200 max-w-sm w-full p-5 flex flex-col gap-4 font-sans select-none"
            >
              <div className="flex items-start gap-3">
                <div className="p-2 bg-red-50 text-red-600 rounded-full shrink-0">
                  <Trash2 className="w-5 h-5 text-red-600" />
                </div>
                <div className="flex flex-col gap-1">
                  <h3 className="text-[14px] font-bold text-zinc-900">Delete Note?</h3>
                  <p className="text-[12px] text-zinc-600 leading-relaxed">
                    Are you sure you want to delete the note added to this bookmark?
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-100">
                <button
                  onClick={() => setBookmarkNoteToDeleteId(null)}
                  className="px-3.5 py-1.5 text-[12px] font-medium text-zinc-700 hover:bg-zinc-100 rounded-[4px] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={async () => {
                    if (bookmarkNoteToDeleteId) {
                      const targetId = bookmarkNoteToDeleteId;
                      setBookmarkNoteToDeleteId(null);
                      try {
                        await setBookmarkNote(targetId, "");
                      } catch (err) {
                        console.error("Error deleting bookmark note:", err);
                        triggerToast("Could not save. Please try again.");
                      }
                    }
                  }}
                  className="px-3.5 py-1.5 text-[12px] font-medium text-white bg-red-600 hover:bg-red-700 rounded-[4px] transition-colors cursor-pointer shadow-2xs"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add / Edit General Note WYSIWYG Modal */}
      <NoteModal
        isOpen={isAddNoteOpen}
        onClose={() => {
          setIsAddNoteOpen(false);
          setEditingGeneralNote(null);
        }}
        title={editingGeneralNote ? "Edit General Note" : "Add a Note"}
        initialContent={editingGeneralNote ? editingGeneralNote.note || "" : ""}
        onSave={async (contentHtml) => {
          try {
            if (editingGeneralNote) {
              await setBookmarkNote(editingGeneralNote.id, contentHtml || "");
            } else if (contentHtml && contentHtml.trim()) {
              await addGeneralNote(contentHtml);
            }
          } catch (err) {
            console.error("Error saving general note:", err);
            triggerToast("Could not save. Please try again.");
          } finally {
            setEditingGeneralNote(null);
            setIsAddNoteOpen(false);
          }
        }}
      />

      {/* Edit Note Modal for Selected Bookmark */}
      {selectedBookmark && selectedBookmark.module !== "note" && (
        <NoteModal
          isOpen={isEditBookmarkNoteOpen}
          onClose={() => setIsEditBookmarkNoteOpen(false)}
          title={getBookmarkTitle(selectedBookmark)}
          initialContent={selectedBookmark.note || ""}
          onSave={async (contentHtml) => {
            try {
              await setBookmarkNote(selectedBookmark.id, contentHtml || "");
            } catch (err) {
              console.error("Error updating bookmark note:", err);
              triggerToast("Could not save. Please try again.");
            }
          }}
        />
      )}

      {toastMessage && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[200] flex flex-col items-center gap-2 pointer-events-none">
          <div className="bg-zinc-900 text-white text-[13px] px-4 py-2 rounded-full shadow-2xl flex items-center gap-3 pointer-events-auto animate-in fade-in slide-in-from-bottom-4 duration-300">
            <span>{toastMessage}</span>
          </div>
        </div>
      )}
    </div>
  );
}
