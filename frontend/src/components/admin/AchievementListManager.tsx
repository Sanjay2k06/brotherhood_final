import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Award,
  Edit,
  GraduationCap,
  GripVertical,
  Plus,
  Search,
  Star,
  Trash2,
  Trophy,
} from "lucide-react";
import {
  AchievementItem,
  AchievementType,
  getCategoryOfAchievement,
  inferBestStudentWing,
  groupBestStudentsByClassAndSection,
} from "@/lib/achievementsData";
import { resolveGalleryImageSrc } from "@/lib/galleryData";

interface PositionOrderFieldProps {
  value: number;
  onChange: (pos: number) => void;
  categoryItems: AchievementItem[];
  editingItemId?: string | number | null;
  label?: string;
}

/**
 * Interactive display order picker used inside Add/Edit student modals.
 * Lets the admin choose exact 1-based placement (#1 First, #2 After X, ..., Last).
 */
export function PositionOrderField({
  value,
  onChange,
  categoryItems,
  editingItemId,
  label = "Display Order / Position",
}: PositionOrderFieldProps) {
  const isEditing = editingItemId !== null && editingItemId !== undefined;
  const remainingItems = isEditing
    ? categoryItems.filter(
        (item) =>
          String(item.id).toLowerCase() !== String(editingItemId).toLowerCase() &&
          String(item.external_id || "").toLowerCase() !== String(editingItemId).toLowerCase()
      )
    : categoryItems;

  const maxPos = Math.max(1, remainingItems.length + 1);
  const safeValue = Math.max(1, Math.min(value || 1, maxPos));

  const getOptionLabel = (pos: number) => {
    if (maxPos === 1) return "#1 — First (Only record)";
    if (pos === 1) {
      const first = remainingItems[0];
      return first ? `#1 — First / Top (before ${first.name || first.title})` : "#1 — First / Top";
    }
    if (pos === maxPos) {
      const prev = remainingItems[remainingItems.length - 1];
      return prev ? `#${pos} — Last / End (after ${prev.name || prev.title})` : `#${pos} — Last / End`;
    }
    const prev = remainingItems[pos - 2];
    const next = remainingItems[pos - 1];
    return `#${pos} — After ${prev?.name || prev?.title || `#${pos - 1}`}${
      next ? ` (before ${next.name || next.title})` : ""
    }`;
  };

  return (
    <div className="space-y-2 rounded-2xl border border-gold/30 bg-gold/5 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Label className="text-[11px] uppercase tracking-wide text-primary font-bold flex items-center gap-1.5">
          <ArrowUpDown className="h-3.5 w-3.5 text-gold" />
          {label}
        </Label>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onChange(1)}
            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border transition-colors cursor-pointer ${
              safeValue === 1
                ? "bg-primary text-white border-primary"
                : "bg-background text-muted-foreground border-border hover:border-gold"
            }`}
          >
            Place First (#1)
          </button>
          <button
            type="button"
            onClick={() => onChange(maxPos)}
            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border transition-colors cursor-pointer ${
              safeValue === maxPos
                ? "bg-primary text-white border-primary"
                : "bg-background text-muted-foreground border-border hover:border-gold"
            }`}
          >
            Place Last (#{maxPos})
          </button>
        </div>
      </div>

      <Select
        value={String(safeValue)}
        onValueChange={(val) => onChange(Math.max(1, parseInt(val, 10) || 1))}
      >
        <SelectTrigger className="bg-background w-full text-xs font-semibold">
          <SelectValue placeholder="Choose display position" />
        </SelectTrigger>
        <SelectContent className="max-h-60 overflow-y-auto">
          {Array.from({ length: maxPos }, (_, i) => i + 1).map((pos) => (
            <SelectItem key={pos} value={String(pos)} className="text-xs">
              {getOptionLabel(pos)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <p className="text-[11px] text-muted-foreground">
        Appears at position <strong className="text-primary">#{safeValue}</strong> of{" "}
        <strong className="text-primary">{maxPos}</strong> on the public page. You can also drag or reorder anytime.
      </p>
    </div>
  );
}

interface AchievementListManagerProps {
  mode: "board_topper" | "sports" | "best_student" | "students_combined";
  layout?: "responsive_table" | "cards";
  allAchievements: AchievementItem[];
  onAddBestStudent?: () => void;
  onAddBoardTopper?: () => void;
  onAddSports?: () => void;
  onEdit: (item: AchievementItem) => void;
  onDelete: (item: AchievementItem) => void;
  onReorder: (
    category: AchievementType,
    itemId: string | number,
    targetPosition1Based: number
  ) => void;
}

export function AchievementListManager({
  mode,
  layout = "responsive_table",
  allAchievements,
  onAddBestStudent,
  onAddBoardTopper,
  onAddSports,
  onEdit,
  onDelete,
  onReorder,
}: AchievementListManagerProps) {
  const [search, setSearch] = useState("");
  const [gradeFilter, setGradeFilter] = useState("All");
  const [bestWingTab, setBestWingTab] = useState<"all" | "Primary" | "Secondary">("all");
  const [combinedTab, setCombinedTab] = useState<"all" | "best_student" | "sports">("all");
  const [draggedItem, setDraggedItem] = useState<{
    id: string | number;
    type: AchievementType;
  } | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const bestStudents = allAchievements.filter(
    (item) => getCategoryOfAchievement(item) === "best_student"
  );
  const boardToppers = allAchievements.filter(
    (item) => getCategoryOfAchievement(item) === "board_topper"
  );
  const sportsItems = allAchievements.filter(
    (item) => getCategoryOfAchievement(item) === "sports"
  );

  // Build base list & category position lookup
  const getCategoryListForType = (type: AchievementType) => {
    if (type === "board_topper") return boardToppers;
    if (type === "sports") return sportsItems;
    return bestStudents;
  };

  const getGlobalPosition = (item: AchievementItem): { pos: number; total: number; type: AchievementType } => {
    const cat = getCategoryOfAchievement(item);
    const list = getCategoryListForType(cat);
    const idx = list.findIndex((entry) => String(entry.id) === String(item.id));
    return {
      pos: idx >= 0 ? idx + 1 : 1,
      total: Math.max(1, list.length),
      type: cat,
    };
  };

  let baseItems: AchievementItem[] = [];
  if (mode === "board_topper") baseItems = boardToppers;
  else if (mode === "sports") baseItems = sportsItems;
  else if (mode === "best_student") baseItems = bestStudents;
  else {
    baseItems =
      combinedTab === "best_student"
        ? bestStudents
        : combinedTab === "sports"
          ? sportsItems
          : [...bestStudents, ...sportsItems];
  }

  const filteredItems = baseItems.filter((item) => {
    const q = search.toLowerCase().trim();
    const matchSearch =
      !q ||
      (item.name || "").toLowerCase().includes(q) ||
      (item.title || "").toLowerCase().includes(q) ||
      (item.grade || "").toLowerCase().includes(q) ||
      (item.stream || "").toLowerCase().includes(q) ||
      (item.score || "").toLowerCase().includes(q) ||
      (item.award || "").toLowerCase().includes(q) ||
      (item.reason || item.description || "").toLowerCase().includes(q);

    if (!matchSearch) return false;

    if (mode === "best_student" && bestWingTab !== "all") {
      if (inferBestStudentWing(item.grade, item.stream) !== bestWingTab) return false;
    }

    if (mode === "board_topper" && gradeFilter !== "All") {
      const g = (item.grade || item.stream || "").toLowerCase();
      if (gradeFilter === "Class XII") return g.includes("xii");
      if (gradeFilter === "Class X") return g.includes("class x") && !g.includes("xii");
      if (gradeFilter === "Primary Wing") {
        return ["primary", "class i", "class ii", "class iii", "class iv", "class v"].some(
          (w) => g.includes(w)
        );
      }
    }
    return true;
  });

  const handleMoveAdjacent = (item: AchievementItem, direction: -1 | 1) => {
    const { type } = getGlobalPosition(item);
    // Find neighbors within the same category inside filteredItems so arrows feel visual even when filtered
    const sameCategoryVisible = filteredItems.filter(
      (entry) => getCategoryOfAchievement(entry) === type
    );
    const visibleIdx = sameCategoryVisible.findIndex(
      (entry) => String(entry.id) === String(item.id)
    );
    const targetNeighbor = sameCategoryVisible[visibleIdx + direction];
    if (!targetNeighbor) return;
    const neighborGlobalPos = getGlobalPosition(targetNeighbor).pos;
    onReorder(type, item.id, neighborGlobalPos);
  };

  const handleDropOnItem = (targetItem: AchievementItem) => {
    setDragOverId(null);
    if (!draggedItem) return;
    const targetType = getCategoryOfAchievement(targetItem);
    if (draggedItem.type !== targetType) return;
    if (String(draggedItem.id) === String(targetItem.id)) return;
    const targetPos = getGlobalPosition(targetItem).pos;
    onReorder(targetType, draggedItem.id, targetPos);
    setDraggedItem(null);
  };

  const renderPositionControls = (item: AchievementItem, compact = false) => {
    const { pos, total, type } = getGlobalPosition(item);
    const sameCategoryVisible = filteredItems.filter(
      (entry) => getCategoryOfAchievement(entry) === type
    );
    const visibleIdx = sameCategoryVisible.findIndex(
      (entry) => String(entry.id) === String(item.id)
    );
    const isFirst = visibleIdx <= 0;
    const isLast = visibleIdx === -1 || visibleIdx >= sameCategoryVisible.length - 1;

    return (
      <div className="flex items-center gap-1 flex-wrap">
        <span
          title="Drag to reorder"
          className="cursor-grab active:cursor-grabbing text-muted-foreground hover:text-primary p-1 hidden sm:inline-flex"
        >
          <GripVertical className="h-4 w-4" />
        </span>

        <Select
          value={String(pos)}
          onValueChange={(val) => {
            const nextPos = parseInt(val, 10);
            if (!isNaN(nextPos) && nextPos !== pos) {
              onReorder(type, item.id, nextPos);
            }
          }}
        >
          <SelectTrigger
            aria-label={`Order position for ${item.name || item.title}`}
            className={`${
              compact ? "h-7 w-[68px] text-[11px]" : "h-8 w-[74px] text-xs"
            } font-bold bg-background border-gold/40 px-2 rounded-lg`}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="max-h-60 overflow-y-auto">
            {Array.from({ length: total }, (_, idx) => idx + 1).map((num) => (
              <SelectItem key={num} value={String(num)} className="text-xs font-semibold">
                #{num}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Button
          type="button"
          size="icon"
          variant="outline"
          disabled={isFirst}
          onClick={() => handleMoveAdjacent(item, -1)}
          title="Move Up"
          aria-label={`Move ${item.name || item.title} up`}
          className={`${compact ? "h-7 w-7" : "h-8 w-8"} rounded-lg border-border`}
        >
          <ArrowUp className="h-3.5 w-3.5" />
        </Button>

        <Button
          type="button"
          size="icon"
          variant="outline"
          disabled={isLast}
          onClick={() => handleMoveAdjacent(item, 1)}
          title="Move Down"
          aria-label={`Move ${item.name || item.title} down`}
          className={`${compact ? "h-7 w-7" : "h-8 w-8"} rounded-lg border-border`}
        >
          <ArrowDown className="h-3.5 w-3.5" />
        </Button>
      </div>
    );
  };

  const renderHeaderMeta = () => {
    if (mode === "board_topper") {
      return {
        icon: <GraduationCap className="h-5 w-5 text-gold shrink-0" />,
        title: "Board Examination Toppers (/students/achievements)",
        desc: "Manage 10th & 12th state board toppers, ranks, marks, and primary scholars. Choose or drag students to set display order.",
      };
    }
    if (mode === "sports") {
      return {
        icon: <Trophy className="h-5 w-5 text-emerald-600 shrink-0" />,
        title: "Sports Trophies & Athletic Honors (/students/achievements)",
        desc: "Manage zonal championships, district trophies, and athletic awards. Drag or change # position to reorder.",
      };
    }
    if (mode === "best_student") {
      return {
        icon: <Award className="h-5 w-5 text-gold shrink-0" />,
        title: "Best Students Page (/students/best-student)",
        desc: "Nominate Best Students of the month and control their display order on the public showcase.",
      };
    }
    return {
      icon: <Trophy className="h-5 w-5 text-gold shrink-0" />,
      title: "Best Students & Sports Trophies",
      desc: "Manage monthly best students (/students/best-student) and sports championships (/students/achievements) with custom ordering.",
    };
  };

  const meta = renderHeaderMeta();

  const renderHeaderActions = () => {
    if (mode === "board_topper" && onAddBoardTopper) {
      return (
        <Button
          onClick={onAddBoardTopper}
          className="w-full sm:w-auto rounded-full bg-gradient-gold text-navy-deep font-bold hover:opacity-95 gap-1.5 shadow-gold text-xs sm:text-sm"
        >
          <Plus className="h-4 w-4" /> Add Board Exam Topper
        </Button>
      );
    }
    if (mode === "sports" && onAddSports) {
      return (
        <Button
          onClick={onAddSports}
          className="w-full sm:w-auto rounded-full bg-emerald-700 text-white font-bold hover:opacity-95 gap-1.5 shadow-sm text-xs sm:text-sm"
        >
          <Plus className="h-4 w-4" /> Add Sports Trophy
        </Button>
      );
    }
    if (mode === "best_student" && onAddBestStudent) {
      return (
        <Button
          onClick={onAddBestStudent}
          className="w-full sm:w-auto rounded-full bg-primary text-primary-foreground font-bold hover:opacity-95 gap-1.5 text-xs sm:text-sm"
        >
          <Plus className="h-4 w-4" /> Nominate Best Student
        </Button>
      );
    }
    return (
      <div className="flex flex-col sm:flex-row w-full sm:w-auto gap-2">
        {onAddBestStudent && (
          <Button
            onClick={onAddBestStudent}
            className="w-full sm:w-auto rounded-full bg-primary text-primary-foreground font-bold hover:opacity-95 gap-1.5 text-xs"
          >
            <Plus className="h-3.5 w-3.5" /> Best Student
          </Button>
        )}
        {onAddSports && (
          <Button
            onClick={onAddSports}
            className="w-full sm:w-auto rounded-full bg-emerald-700 text-white font-bold hover:opacity-95 gap-1.5 text-xs"
          >
            <Plus className="h-3.5 w-3.5" /> Sports Trophy
          </Button>
        )}
      </div>
    );
  };

  const renderMobileOrGridCard = (item: AchievementItem) => {
    const { pos, type } = getGlobalPosition(item);
    const isSports = type === "sports";
    const isTopper = type === "board_topper";
    const isDragTarget = dragOverId === String(item.id);

    return (
      <div
        key={item.id}
        draggable
        onDragStart={() => setDraggedItem({ id: item.id, type })}
        onDragOver={(e) => {
          e.preventDefault();
          if (draggedItem && draggedItem.type === type) {
            setDragOverId(String(item.id));
          }
        }}
        onDragLeave={() => {
          if (dragOverId === String(item.id)) setDragOverId(null);
        }}
        onDrop={(e) => {
          e.preventDefault();
          handleDropOnItem(item);
        }}
        onDragEnd={() => {
          setDraggedItem(null);
          setDragOverId(null);
        }}
        className={`relative rounded-2xl border bg-card p-4 sm:p-5 shadow-sm flex flex-col justify-between gap-4 transition-all duration-200 ${
          isDragTarget
            ? "border-gold ring-2 ring-gold/40 bg-gold/5"
            : "border-border hover:border-gold/60"
        }`}
      >
        <div className="space-y-3">
          {/* Top bar: Order badge + Category/Title */}
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              {item.image ? (
                <div
                  className="h-12 w-12 rounded-full shrink-0 bg-cover bg-center border border-border shadow-sm"
                  style={{ backgroundImage: `url(${resolveGalleryImageSrc(item.image)})` }}
                />
              ) : (
                <div className="h-12 w-12 rounded-full shrink-0 border border-gold/30 bg-gold/10 flex items-center justify-center text-gold">
                  {isSports ? (
                    <Trophy className="h-6 w-6 text-emerald-600" />
                  ) : isTopper ? (
                    <Star className="h-6 w-6 text-gold" />
                  ) : (
                    <Award className="h-6 w-6 text-gold" />
                  )}
                </div>
              )}

              <div className="min-w-0">
                <span
                  className={`text-[10px] uppercase tracking-wider font-bold px-2.5 py-0.5 rounded-full inline-block mb-1 ${
                    isSports
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-gold/10 text-primary border border-gold/20"
                  }`}
                >
                  {item.title}
                </span>
                <h4 className="font-display font-bold text-base text-primary leading-snug break-words">
                  {isSports ? item.name || item.award || "Trophy Winner" : item.name}
                </h4>
                {isSports && item.award && (
                  <p className="text-xs font-bold text-emerald-700 mt-0.5">{item.award}</p>
                )}
                {item.grade && (
                  <p className="text-xs font-semibold text-muted-foreground">{item.grade}</p>
                )}
              </div>
            </div>

            <span className="shrink-0 inline-flex items-center justify-center px-2.5 py-1 rounded-full bg-primary text-white text-[11px] font-bold">
              #{pos}
            </span>
          </div>

          {/* Highlight Pills */}
          {(item.score || item.stream) && (
            <div className="flex flex-wrap gap-2">
              {item.score && (
                <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 font-bold text-xs border border-emerald-200">
                  {item.score}
                </span>
              )}
              {item.stream && (
                <span className="px-2.5 py-1 rounded-lg bg-muted text-muted-foreground font-medium text-xs">
                  {item.stream}
                </span>
              )}
            </div>
          )}

          {(item.reason || item.description) && (
            <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3">
              {item.reason || item.description}
            </p>
          )}
        </div>

        {/* Footer: Order Controls + Edit/Delete */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-border/60">
          {renderPositionControls(item, true)}

          <div className="flex items-center gap-1 ml-auto">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-7 text-xs text-primary hover:bg-gold/20 gap-1 rounded-full px-2.5"
              onClick={() => onEdit(item)}
            >
              <Edit className="h-3 w-3" /> Edit
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-7 text-xs text-red-600 hover:bg-red-50 gap-1 rounded-full px-2.5"
              onClick={() => onDelete(item)}
            >
              <Trash2 className="h-3 w-3" /> Delete
            </Button>
          </div>
        </div>
      </div>
    );
  };

  const toolbarContent = (
    <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-muted/30 p-3 rounded-2xl border border-border/50">
      <div className="flex flex-col sm:flex-row flex-1 gap-2 sm:items-center">
        {mode === "board_topper" && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {["All", "Class XII", "Class X", "Primary Wing"].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setGradeFilter(tab)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  gradeFilter === tab
                    ? "bg-primary text-white shadow-sm"
                    : "bg-background text-muted-foreground border border-border hover:bg-muted"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        )}

        {mode === "best_student" && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {[
              { id: "all", label: `All Wings (${bestStudents.length})` },
              {
                id: "Primary",
                label: `Primary Wing (${bestStudents.filter((i) => inferBestStudentWing(i.grade, i.stream) === "Primary").length})`,
              },
              {
                id: "Secondary",
                label: `Secondary Wing (${bestStudents.filter((i) => inferBestStudentWing(i.grade, i.stream) === "Secondary").length})`,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setBestWingTab(tab.id as any)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  bestWingTab === tab.id
                    ? "bg-primary text-white shadow-sm"
                    : "bg-background text-muted-foreground border border-border hover:bg-muted"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}

        {mode === "students_combined" && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {[
              { id: "all", label: `All (${bestStudents.length + sportsItems.length})` },
              { id: "best_student", label: `Best Students (${bestStudents.length})` },
              { id: "sports", label: `Sports & Trophies (${sportsItems.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCombinedTab(tab.id as any)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  combinedTab === tab.id
                    ? "bg-primary text-white shadow-sm"
                    : "bg-background text-muted-foreground border border-border hover:bg-muted"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}

        <div className="relative flex-1 sm:max-w-xs ml-auto w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            placeholder="Search student, class, rank..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 h-9 text-xs rounded-full bg-background"
          />
        </div>
      </div>

      <div className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1.5 px-1">
        <ArrowUpDown className="h-3.5 w-3.5 text-gold shrink-0" />
        <span>Drag or use # / ↑↓ to reorder ({filteredItems.length} shown)</span>
      </div>
    </div>
  );

  const renderBestStudentsWingSections = () => {
    const primaryFiltered = filteredItems.filter(
      (item) => inferBestStudentWing(item.grade, item.stream) === "Primary"
    );
    const secondaryFiltered = filteredItems.filter(
      (item) => inferBestStudentWing(item.grade, item.stream) === "Secondary"
    );

    const renderWingBlock = (
      title: string,
      subtitle: string,
      badgeClass: string,
      items: AchievementItem[]
    ) => {
      const groups = groupBestStudentsByClassAndSection(items);
      return (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
            <div className="flex items-center gap-2.5">
              <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider border ${badgeClass}`}>
                {subtitle}
              </span>
              <h4 className="font-display text-base sm:text-lg font-bold text-primary">{title}</h4>
            </div>
            <span className="text-xs font-semibold text-muted-foreground">
              {items.length} Students · {groups.length} Class Sections
            </span>
          </div>

          {groups.length === 0 ? (
            <div className="text-center text-muted-foreground py-8 bg-muted/10 border border-dashed border-border rounded-2xl text-xs">
              No Best Student records in this wing yet.
            </div>
          ) : (
            <div className="space-y-5">
              {groups.map((grp) => (
                <div key={`${grp.className}-${grp.section}`} className="space-y-2.5">
                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1 rounded-full bg-primary/10 text-primary border border-primary/20 text-xs font-bold">
                      {grp.className} · Section {grp.section}
                    </span>
                    <div className="h-[1px] flex-1 bg-border/60" />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {grp.items.map((item) => renderMobileOrGridCard(item))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    };

    return (
      <div className="space-y-8 pt-2">
        {(bestWingTab === "all" || bestWingTab === "Primary") &&
          renderWingBlock(
            "Primary Wing Best Students",
            "Pre-KG – Std V",
            "bg-emerald-50 text-emerald-700 border-emerald-200",
            primaryFiltered
          )}
        {(bestWingTab === "all" || bestWingTab === "Secondary") &&
          renderWingBlock(
            "Secondary Wing Best Students",
            "Classes VI – XII",
            "bg-primary/10 text-primary border-primary/20",
            secondaryFiltered
          )}
      </div>
    );
  };

  const listBody = (
    <div className="space-y-4">
      {toolbarContent}

      {filteredItems.length === 0 ? (
        <div className="text-center text-muted-foreground py-12 bg-muted/10 border border-dashed border-border rounded-2xl text-sm">
          No records match your current filter. Click the Add button above to create one!
        </div>
      ) : mode === "best_student" ? (
        renderBestStudentsWingSections()
      ) : layout === "cards" ? (
        <div
          className={`grid grid-cols-1 ${
            mode === "board_topper" ? "md:grid-cols-2 lg:grid-cols-3" : "md:grid-cols-2"
          } gap-4 sm:gap-5 pt-1`}
        >
          {filteredItems.map((item) => renderMobileOrGridCard(item))}
        </div>
      ) : (
        <>
          {/* Mobile & Small Tablet Cards (< md) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:hidden">
            {filteredItems.map((item) => renderMobileOrGridCard(item))}
          </div>

          {/* Desktop Table (>= md) */}
          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[175px]">Display Order</TableHead>
                  {mode === "board_topper" && (
                    <>
                      <TableHead>Photo</TableHead>
                      <TableHead>Rank / Honor Title</TableHead>
                      <TableHead>Student Name</TableHead>
                      <TableHead>Class / Wing</TableHead>
                      <TableHead>Score</TableHead>
                      <TableHead>Stream</TableHead>
                      <TableHead>Remarks</TableHead>
                    </>
                  )}
                  {mode === "sports" && (
                    <>
                      <TableHead>Type</TableHead>
                      <TableHead>Student Name</TableHead>
                      <TableHead>Championship / Title</TableHead>
                      <TableHead>Award / Trophy</TableHead>
                      <TableHead>Division / Details</TableHead>
                    </>
                  )}
                  {mode === "best_student" && (
                    <>
                      <TableHead>Photo</TableHead>
                      <TableHead>Award Title</TableHead>
                      <TableHead>Student Name</TableHead>
                      <TableHead>Class</TableHead>
                      <TableHead>Reason / Accomplishment</TableHead>
                    </>
                  )}
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredItems.map((item) => {
                  const { type } = getGlobalPosition(item);
                  const isDragTarget = dragOverId === String(item.id);
                  return (
                    <TableRow
                      key={item.id}
                      draggable
                      onDragStart={() => setDraggedItem({ id: item.id, type })}
                      onDragOver={(e) => {
                        e.preventDefault();
                        if (draggedItem && draggedItem.type === type) {
                          setDragOverId(String(item.id));
                        }
                      }}
                      onDragLeave={() => {
                        if (dragOverId === String(item.id)) setDragOverId(null);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        handleDropOnItem(item);
                      }}
                      onDragEnd={() => {
                        setDraggedItem(null);
                        setDragOverId(null);
                      }}
                      className={isDragTarget ? "bg-gold/10 ring-1 ring-inset ring-gold" : ""}
                    >
                      <TableCell>{renderPositionControls(item)}</TableCell>

                      {mode === "board_topper" && (
                        <>
                          <TableCell>
                            {item.image ? (
                              <div
                                className="h-10 w-10 rounded-full bg-cover bg-center border border-border shadow-sm"
                                style={{
                                  backgroundImage: `url(${resolveGalleryImageSrc(item.image)})`,
                                }}
                              />
                            ) : (
                              <div className="h-10 w-10 rounded-full border border-gold/30 bg-gold/10 text-gold flex items-center justify-center">
                                <Star className="h-5 w-5 text-gold" />
                              </div>
                            )}
                          </TableCell>
                          <TableCell>
                            <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-gold/10 text-primary border border-gold/20">
                              {item.title}
                            </span>
                          </TableCell>
                          <TableCell className="font-bold text-foreground">{item.name}</TableCell>
                          <TableCell className="font-semibold text-primary">
                            {item.grade || item.stream}
                          </TableCell>
                          <TableCell className="font-bold text-emerald-700 text-sm">
                            {item.score || "—"}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {item.stream || "General"}
                          </TableCell>
                          <TableCell className="max-w-xs text-xs text-muted-foreground truncate">
                            {item.reason}
                          </TableCell>
                        </>
                      )}

                      {mode === "sports" && (
                        <>
                          <TableCell>
                            <span className="inline-block rounded-full px-2.5 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                              Sports Honor
                            </span>
                          </TableCell>
                          <TableCell className="font-bold text-foreground">
                            {item.name || "—"}
                          </TableCell>
                          <TableCell className="font-semibold">{item.title}</TableCell>
                          <TableCell className="font-semibold text-emerald-700">
                            {item.award || "Winner"}
                          </TableCell>
                          <TableCell className="text-muted-foreground text-xs max-w-xs truncate">
                            {item.reason || item.description || "Zonal Championship"}
                          </TableCell>
                        </>
                      )}

                      {mode === "best_student" && (
                        <>
                          <TableCell>
                            {item.image ? (
                              <div
                                className="h-10 w-10 rounded-full bg-cover bg-center border border-border shadow-sm"
                                style={{
                                  backgroundImage: `url(${resolveGalleryImageSrc(item.image)})`,
                                }}
                              />
                            ) : (
                              <div className="h-10 w-10 rounded-full border border-gold/30 bg-gold/10 text-gold flex items-center justify-center">
                                <Award className="h-5 w-5 text-gold" />
                              </div>
                            )}
                          </TableCell>
                          <TableCell className="font-semibold">{item.title}</TableCell>
                          <TableCell className="font-medium">{item.name}</TableCell>
                          <TableCell className="font-semibold text-primary">{item.grade}</TableCell>
                          <TableCell className="max-w-xs truncate text-xs text-muted-foreground">
                            {item.reason || item.description}
                          </TableCell>
                        </>
                      )}

                      <TableCell className="text-right space-x-1 whitespace-nowrap">
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 hover:bg-gold/10 hover:text-gold"
                          onClick={() => onEdit(item)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 hover:bg-red-50 hover:text-red-600"
                          onClick={() => onDelete(item)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </>
      )}
    </div>
  );

  if (layout === "cards") {
    return (
      <div className="space-y-6 text-left animate-fade-in">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-border pb-4 gap-4">
          <div>
            <h3 className="font-display text-xl font-bold text-primary flex items-center gap-2">
              {meta.icon}
              <span>{meta.title}</span>
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">{meta.desc}</p>
          </div>
          {renderHeaderActions()}
        </div>
        {listBody}
      </div>
    );
  }

  return (
    <Card className="bg-card border border-border rounded-3xl p-4 sm:p-6 shadow-sm">
      <CardHeader className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 px-0 pt-0 pb-5 border-b border-border">
        <div>
          <CardTitle className="font-display text-lg sm:text-xl text-primary font-bold flex items-center gap-2">
            {meta.icon}
            <span>{meta.title}</span>
          </CardTitle>
          <CardDescription className="text-xs sm:text-sm mt-1">{meta.desc}</CardDescription>
        </div>
        {renderHeaderActions()}
      </CardHeader>
      <CardContent className="px-0 pt-5 pb-0">{listBody}</CardContent>
    </Card>
  );
}
