"use client"

import { useState, useMemo } from "react"
import { formatDistanceToNow } from "date-fns"
import {
  ArrowLeft,
  ChevronRight,
  Dumbbell,
  Search,
  Settings,
  Plus,
  Star,
  MoreVertical,
  Edit,
  Trash2,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
} from "@/components/ui/sheet"
import { Checkbox } from "@/components/ui/checkbox"
import { Slider } from "@/components/ui/slider"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { useToast } from "@/hooks/use-toast"
import BottomNav from "@/components/bottom-nav"

// Types
interface Category {
  id: string
  name: string
  emoji?: string
  color?: string
  workoutCount: number
}

interface Workout {
  id: string
  categoryId: string
  name: string
  notes?: string
  isFavorite: boolean
  trackingFields: {
    sets: boolean
    reps: boolean
    weight: boolean
    time: boolean
    distance: boolean
    rpe: boolean
  }
  lastLog?: {
    date: Date
    sets?: number
    reps?: number
    weight?: number
    time?: number
    distance?: number
    rpe?: number
  }
}

interface WorkoutLog {
  id: string
  workoutId: string
  date: Date
  sets?: Array<{ reps?: number; weight?: number }>
  time?: number
  distance?: number
  rpe?: number
}

// Default categories
const defaultCategories: Category[] = [
  { id: "1", name: "Chest", emoji: "💪", workoutCount: 3 },
  { id: "2", name: "Back", emoji: "🏋️", workoutCount: 5 },
  { id: "3", name: "Shoulders", emoji: "🤸", workoutCount: 4 },
  { id: "4", name: "Legs", emoji: "🦵", workoutCount: 6 },
  { id: "5", name: "Arms", emoji: "💪", workoutCount: 4 },
  { id: "6", name: "Core", emoji: "🔥", workoutCount: 3 },
  { id: "7", name: "Full Body", emoji: "⚡", workoutCount: 2 },
  { id: "8", name: "Cardio", emoji: "🏃", workoutCount: 2 },
]

// Mock workouts
const mockWorkouts: Workout[] = [
  {
    id: "w1",
    categoryId: "1",
    name: "Bench Press",
    isFavorite: true,
    trackingFields: { sets: true, reps: true, weight: true, time: false, distance: false, rpe: true },
    lastLog: {
      date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
      sets: 3,
      reps: 8,
      weight: 135,
      rpe: 7,
    },
  },
  {
    id: "w2",
    categoryId: "1",
    name: "Incline Dumbbell Press",
    isFavorite: false,
    trackingFields: { sets: true, reps: true, weight: true, time: false, distance: false, rpe: false },
    lastLog: {
      date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
      sets: 4,
      reps: 10,
      weight: 50,
    },
  },
  {
    id: "w3",
    categoryId: "2",
    name: "Deadlift",
    isFavorite: true,
    trackingFields: { sets: true, reps: true, weight: true, time: false, distance: false, rpe: true },
    lastLog: {
      date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
      sets: 5,
      reps: 5,
      weight: 225,
      rpe: 8,
    },
  },
]

// Reusable Components
function CategoryCard({
  category,
  onClick,
}: {
  category: Category
  onClick: () => void
}) {
  return (
    <Card
      className="rounded-2xl cursor-pointer transition-all hover:shadow-lg active:scale-[0.98] min-h-[120px]"
      onClick={onClick}
    >
      <CardContent className="p-4 flex flex-col items-center justify-center gap-2 h-full">
        <div className="text-4xl mb-1">{category.emoji || "💪"}</div>
        <div className="text-center">
          <h3 className="font-semibold text-base">{category.name}</h3>
          <p className="text-xs text-muted-foreground mt-1">
            {category.workoutCount} {category.workoutCount === 1 ? "workout" : "workouts"}
          </p>
        </div>
      </CardContent>
    </Card>
  )
}

function WorkoutRow({
  workout,
  onFavoriteToggle,
  onQuickLog,
  onWorkoutClick,
}: {
  workout: Workout
  onFavoriteToggle: () => void
  onQuickLog: () => void
  onWorkoutClick: () => void
}) {
  const formatLastLog = () => {
    if (!workout.lastLog) return "Never logged"
    const { sets, reps, weight, time, distance, rpe } = workout.lastLog
    const parts: string[] = []
    if (sets && reps && weight) {
      parts.push(`${sets}×${reps} @ ${weight} lb`)
    } else if (sets && reps) {
      parts.push(`${sets}×${reps}`)
    }
    if (time) parts.push(`${time} min`)
    if (distance) parts.push(`${distance} mi`)
    if (rpe) parts.push(`RPE ${rpe}`)
    const logText = parts.length > 0 ? parts.join(" • ") : "Logged"
    const timeAgo = formatDistanceToNow(workout.lastLog.date, { addSuffix: true })
    return `Last: ${logText} • ${timeAgo}`
  }

  return (
    <Card className="rounded-2xl mb-3">
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <div className="flex-1 min-w-0" onClick={onWorkoutClick}>
            <div className="flex items-center gap-2 mb-1">
              <h3 className="font-semibold text-base">{workout.name}</h3>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  onFavoriteToggle()
                }}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center"
                aria-label={workout.isFavorite ? "Remove from favorites" : "Add to favorites"}
              >
                <Star
                  size={18}
                  className={workout.isFavorite ? "fill-accent text-accent" : "text-muted-foreground"}
                />
              </button>
            </div>
            <p className="text-xs text-muted-foreground">{formatLastLog()}</p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={(e) => {
                e.stopPropagation()
                onQuickLog()
              }}
              className="min-h-[44px] px-3"
            >
              <Plus size={16} className="mr-1" />
              Log
            </Button>
            <button
              onClick={onWorkoutClick}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center text-muted-foreground"
              aria-label="View workout details"
            >
              <ChevronRight size={20} />
            </button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string
  description?: string
  actionLabel: string
  onAction: () => void
}) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-6 text-center min-h-[300px]">
      <div className="w-20 h-20 bg-secondary rounded-2xl flex items-center justify-center mb-4">
        <Dumbbell size={32} className="text-muted-foreground" />
      </div>
      <h3 className="text-lg font-semibold mb-2">{title}</h3>
      {description && <p className="text-sm text-muted-foreground mb-6 max-w-xs">{description}</p>}
      <Button onClick={onAction} className="min-h-[44px] px-6">
        {actionLabel}
      </Button>
    </div>
  )
}

function SkeletonList({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <Card key={i} className="rounded-2xl">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <Skeleton className="h-12 w-12 rounded-xl" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-48" />
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

// Main Component
export default function WorkoutsScreen({ onNavigate }: { onNavigate?: (tab: string) => void }) {
  const { toast } = useToast()
  const [categories, setCategories] = useState<Category[]>(defaultCategories)
  const [workouts, setWorkouts] = useState<Workout[]>(mockWorkouts)
  const [currentView, setCurrentView] = useState<"home" | "category">("home")
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [filter, setFilter] = useState<"all" | "favorites" | "recent">("all")
  const [isLoading, setIsLoading] = useState(false)

  // Dialogs state
  const [addCategoryOpen, setAddCategoryOpen] = useState(false)
  const [addWorkoutOpen, setAddWorkoutOpen] = useState(false)
  const [quickLogOpen, setQuickLogOpen] = useState(false)
  const [editCategoryOpen, setEditCategoryOpen] = useState(false)

  // Form states
  const [newCategoryName, setNewCategoryName] = useState("")
  const [newCategoryEmoji, setNewCategoryEmoji] = useState("")
  const [newCategoryColor, setNewCategoryColor] = useState("")
  const [categoryError, setCategoryError] = useState("")

  const [newWorkoutName, setNewWorkoutName] = useState("")
  const [newWorkoutNotes, setNewWorkoutNotes] = useState("")
  const [newWorkoutFields, setNewWorkoutFields] = useState({
    sets: true,
    reps: true,
    weight: true,
    time: false,
    distance: false,
    rpe: false,
  })
  const [workoutError, setWorkoutError] = useState("")

  const [quickLogWorkout, setQuickLogWorkout] = useState<Workout | null>(null)
  const [quickLogDate, setQuickLogDate] = useState(new Date())
  const [quickLogSets, setQuickLogSets] = useState<Array<{ reps?: number; weight?: number }>>([
    { reps: undefined, weight: undefined },
  ])
  const [quickLogTime, setQuickLogTime] = useState<number | undefined>(undefined)
  const [quickLogDistance, setQuickLogDistance] = useState<number | undefined>(undefined)
  const [quickLogRPE, setQuickLogRPE] = useState<number[]>([5])

  // Filtered categories
  const filteredCategories = useMemo(() => {
    if (!searchQuery) return categories
    return categories.filter((cat) =>
      cat.name.toLowerCase().includes(searchQuery.toLowerCase())
    )
  }, [categories, searchQuery])

  // Filtered workouts
  const filteredWorkouts = useMemo(() => {
    if (!selectedCategory) return []
    let filtered = workouts.filter((w) => w.categoryId === selectedCategory.id)

    if (filter === "favorites") {
      filtered = filtered.filter((w) => w.isFavorite)
    } else if (filter === "recent") {
      filtered = filtered.filter((w) => w.lastLog).sort((a, b) => {
        if (!a.lastLog || !b.lastLog) return 0
        return b.lastLog.date.getTime() - a.lastLog.date.getTime()
      })
    }

    return filtered
  }, [workouts, selectedCategory, filter])

  const handleCategoryClick = (category: Category) => {
    setSelectedCategory(category)
    setCurrentView("category")
  }

  const handleBack = () => {
    setCurrentView("home")
    setSelectedCategory(null)
    setFilter("all")
  }

  const handleAddCategory = () => {
    setCategoryError("")
    if (!newCategoryName.trim()) {
      setCategoryError("Category name is required")
      return
    }

    const newCategory: Category = {
      id: Date.now().toString(),
      name: newCategoryName.trim(),
      emoji: newCategoryEmoji || "💪",
      color: newCategoryColor || undefined,
      workoutCount: 0,
    }

    setCategories([...categories, newCategory])
    setNewCategoryName("")
    setNewCategoryEmoji("")
    setNewCategoryColor("")
    setAddCategoryOpen(false)
    toast({
      title: "Category created",
      description: `${newCategory.name} has been added.`,
    })
  }

  const handleAddWorkout = () => {
    setWorkoutError("")
    if (!newWorkoutName.trim()) {
      setWorkoutError("Workout name is required")
      return
    }

    if (!selectedCategory) return

    const newWorkout: Workout = {
      id: `w${Date.now()}`,
      categoryId: selectedCategory.id,
      name: newWorkoutName.trim(),
      notes: newWorkoutNotes.trim() || undefined,
      isFavorite: false,
      trackingFields: newWorkoutFields,
    }

    setWorkouts([...workouts, newWorkout])
    setCategories(
      categories.map((cat) =>
        cat.id === selectedCategory.id
          ? { ...cat, workoutCount: cat.workoutCount + 1 }
          : cat
      )
    )
    setNewWorkoutName("")
    setNewWorkoutNotes("")
    setNewWorkoutFields({
      sets: true,
      reps: true,
      weight: true,
      time: false,
      distance: false,
      rpe: false,
    })
    setAddWorkoutOpen(false)
    toast({
      title: "Workout added",
      description: `${newWorkout.name} has been added to ${selectedCategory.name}.`,
    })
  }

  const handleQuickLog = (workout: Workout) => {
    setQuickLogWorkout(workout)
    setQuickLogDate(new Date())
    setQuickLogSets([{ reps: undefined, weight: undefined }])
    setQuickLogTime(undefined)
    setQuickLogDistance(undefined)
    setQuickLogRPE([5])
    setQuickLogOpen(true)
  }

  const handleSaveLog = () => {
    if (!quickLogWorkout) return

    const hasSets = quickLogWorkout.trackingFields.sets && quickLogSets.length > 0
    const hasTime = quickLogWorkout.trackingFields.time && quickLogTime !== undefined
    const hasDistance = quickLogWorkout.trackingFields.distance && quickLogDistance !== undefined

    if (!hasSets && !hasTime && !hasDistance) {
      toast({
        title: "Invalid log",
        description: "Please fill in at least one tracking field.",
        variant: "destructive",
      })
      return
    }

    // Update workout with last log
    const updatedWorkout: Workout = {
      ...quickLogWorkout,
      lastLog: {
        date: quickLogDate,
        sets: hasSets ? quickLogSets.length : undefined,
        reps: hasSets && quickLogSets[0]?.reps ? quickLogSets[0].reps : undefined,
        weight: hasSets && quickLogSets[0]?.weight ? quickLogSets[0].weight : undefined,
        time: hasTime ? quickLogTime : undefined,
        distance: hasDistance ? quickLogDistance : undefined,
        rpe: quickLogWorkout.trackingFields.rpe ? quickLogRPE[0] : undefined,
      },
    }

    setWorkouts(workouts.map((w) => (w.id === quickLogWorkout.id ? updatedWorkout : w)))
    setQuickLogOpen(false)

    toast({
      title: "Logged successfully",
      description: `Logged to ${selectedCategory?.name} • ${quickLogWorkout.name}`,
    })
  }

  const handleFavoriteToggle = (workoutId: string) => {
    setWorkouts(
      workouts.map((w) => (w.id === workoutId ? { ...w, isFavorite: !w.isFavorite } : w))
    )
  }

  const handleDeleteCategory = () => {
    if (!selectedCategory) return
    setCategories(categories.filter((c) => c.id !== selectedCategory.id))
    setWorkouts(workouts.filter((w) => w.categoryId !== selectedCategory.id))
    handleBack()
    toast({
      title: "Category deleted",
      description: `${selectedCategory.name} has been removed.`,
    })
  }

  // Workouts Home Screen
  if (currentView === "home") {
    return (
      <div className="flex flex-col h-screen bg-background max-w-[390px] mx-auto pb-24">
        {/* Header */}
        <header className="sticky top-0 z-10 bg-background border-b border-border pt-safe pb-4 px-4">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-2xl font-bold">Workouts</h1>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setAddCategoryOpen(true)}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-muted-foreground hover:text-foreground"
                aria-label="Add category"
              >
                <Plus size={20} />
              </button>
              <button
                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-muted-foreground hover:text-foreground"
                aria-label="Settings"
              >
                <Settings size={20} />
              </button>
            </div>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              placeholder="Search categories"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 min-h-[44px]"
            />
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto px-4 pb-24 [&::-webkit-scrollbar]:hidden">
          {isLoading ? (
            <div className="grid grid-cols-2 gap-4 mt-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-32 rounded-2xl" />
              ))}
            </div>
          ) : filteredCategories.length === 0 ? (
            <EmptyState
              title="No categories yet"
              description="Create your first workout category to get started"
              actionLabel="Add Category"
              onAction={() => setAddCategoryOpen(true)}
            />
          ) : (
            <div className="grid grid-cols-2 gap-4 mt-4">
              {filteredCategories.map((category) => (
                <CategoryCard
                  key={category.id}
                  category={category}
                  onClick={() => handleCategoryClick(category)}
                />
              ))}
            </div>
          )}
        </main>

        <BottomNav activeTab="workouts" onNavigate={onNavigate} />

        {/* Add Category Dialog */}
        <Dialog open={addCategoryOpen} onOpenChange={setAddCategoryOpen}>
          <DialogContent className="max-w-[calc(100%-2rem)] sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Add Category</DialogTitle>
              <DialogDescription>Create a new workout category</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Name *</label>
                <Input
                  placeholder="e.g., Chest, Back, Cardio"
                  value={newCategoryName}
                  onChange={(e) => {
                    setNewCategoryName(e.target.value)
                    setCategoryError("")
                  }}
                  className="min-h-[44px]"
                  aria-invalid={!!categoryError}
                />
                {categoryError && (
                  <p className="text-xs text-destructive mt-1">{categoryError}</p>
                )}
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block">Emoji (optional)</label>
                <Input
                  placeholder="💪"
                  value={newCategoryEmoji}
                  onChange={(e) => setNewCategoryEmoji(e.target.value)}
                  className="min-h-[44px]"
                  maxLength={2}
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block">Color (optional)</label>
                <Input
                  type="color"
                  value={newCategoryColor || "#72E0A8"}
                  onChange={(e) => setNewCategoryColor(e.target.value)}
                  className="min-h-[44px] h-12"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setAddCategoryOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleAddCategory}>Create</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    )
  }

  // Category Detail Screen
  return (
    <div className="flex flex-col h-screen bg-background max-w-[390px] mx-auto pb-24">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-background border-b border-border pt-safe pb-4 px-4">
        <div className="flex items-center gap-3 mb-4">
          <button
            onClick={handleBack}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center"
            aria-label="Back"
          >
            <ArrowLeft size={20} />
          </button>
          <div className="flex-1 flex items-center gap-2">
            <span className="text-2xl">{selectedCategory?.emoji || "💪"}</span>
            <h1 className="text-xl font-bold">{selectedCategory?.name}</h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setAddWorkoutOpen(true)}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center text-muted-foreground hover:text-foreground"
              aria-label="Add workout"
            >
              <Plus size={20} />
            </button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center"
                  aria-label="Category options"
                >
                  <MoreVertical size={20} />
                </button>
              </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setEditCategoryOpen(true)}>
                <Edit size={16} className="mr-2" />
                Edit category
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleDeleteCategory} className="text-destructive">
                <Trash2 size={16} className="mr-2" />
                Delete category
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          </div>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 [&::-webkit-scrollbar]:hidden">
          <Button
            variant={filter === "all" ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter("all")}
            className="min-h-[44px] whitespace-nowrap"
          >
            All
          </Button>
          <Button
            variant={filter === "favorites" ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter("favorites")}
            className="min-h-[44px] whitespace-nowrap"
          >
            Favorites
          </Button>
          <Button
            variant={filter === "recent" ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter("recent")}
            className="min-h-[44px] whitespace-nowrap"
          >
            Recent
          </Button>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 overflow-y-auto px-4 pb-24 pt-4 [&::-webkit-scrollbar]:hidden">
        {isLoading ? (
          <SkeletonList count={3} />
        ) : filteredWorkouts.length === 0 ? (
          <EmptyState
            title={`No workouts in ${selectedCategory?.name} yet`}
            description="Add your first workout to start tracking"
            actionLabel="Add Workout"
            onAction={() => setAddWorkoutOpen(true)}
          />
        ) : (
          <div>
            {filteredWorkouts.map((workout) => (
              <WorkoutRow
                key={workout.id}
                workout={workout}
                onFavoriteToggle={() => handleFavoriteToggle(workout.id)}
                onQuickLog={() => handleQuickLog(workout)}
                onWorkoutClick={() => {
                  // Could navigate to workout detail screen
                  toast({
                    title: workout.name,
                    description: "Workout detail screen coming soon",
                  })
                }}
              />
            ))}
          </div>
        )}
      </main>

      <BottomNav activeTab="workouts" onNavigate={onNavigate} />

      {/* Add Workout Dialog */}
      <Dialog open={addWorkoutOpen} onOpenChange={setAddWorkoutOpen}>
        <DialogContent className="max-w-[calc(100%-2rem)] sm:max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add Workout</DialogTitle>
            <DialogDescription>Create a new workout for {selectedCategory?.name}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Workout Name *</label>
              <Input
                placeholder="e.g., Bench Press"
                value={newWorkoutName}
                onChange={(e) => {
                  setNewWorkoutName(e.target.value)
                  setWorkoutError("")
                }}
                className="min-h-[44px]"
                aria-invalid={!!workoutError}
              />
              {workoutError && (
                <p className="text-xs text-destructive mt-1">{workoutError}</p>
              )}
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Notes (optional)</label>
              <Textarea
                placeholder="Add any notes about this workout"
                value={newWorkoutNotes}
                onChange={(e) => setNewWorkoutNotes(e.target.value)}
                className="min-h-[100px]"
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-3 block">Tracking Fields</label>
              <div className="space-y-3">
                <div className="flex items-center gap-3 min-h-[44px]">
                  <Checkbox
                    checked={newWorkoutFields.sets}
                    onCheckedChange={(checked) =>
                      setNewWorkoutFields({ ...newWorkoutFields, sets: !!checked })
                    }
                  />
                  <label className="text-sm">Sets</label>
                </div>
                <div className="flex items-center gap-3 min-h-[44px]">
                  <Checkbox
                    checked={newWorkoutFields.reps}
                    onCheckedChange={(checked) =>
                      setNewWorkoutFields({ ...newWorkoutFields, reps: !!checked })
                    }
                  />
                  <label className="text-sm">Reps</label>
                </div>
                <div className="flex items-center gap-3 min-h-[44px]">
                  <Checkbox
                    checked={newWorkoutFields.weight}
                    onCheckedChange={(checked) =>
                      setNewWorkoutFields({ ...newWorkoutFields, weight: !!checked })
                    }
                  />
                  <label className="text-sm">Weight</label>
                </div>
                <div className="flex items-center gap-3 min-h-[44px]">
                  <Checkbox
                    checked={newWorkoutFields.time}
                    onCheckedChange={(checked) =>
                      setNewWorkoutFields({ ...newWorkoutFields, time: !!checked })
                    }
                  />
                  <label className="text-sm">Time</label>
                </div>
                <div className="flex items-center gap-3 min-h-[44px]">
                  <Checkbox
                    checked={newWorkoutFields.distance}
                    onCheckedChange={(checked) =>
                      setNewWorkoutFields({ ...newWorkoutFields, distance: !!checked })
                    }
                  />
                  <label className="text-sm">Distance</label>
                </div>
                <div className="flex items-center gap-3 min-h-[44px]">
                  <Checkbox
                    checked={newWorkoutFields.rpe}
                    onCheckedChange={(checked) =>
                      setNewWorkoutFields({ ...newWorkoutFields, rpe: !!checked })
                    }
                  />
                  <label className="text-sm">RPE (Rate of Perceived Exertion)</label>
                </div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddWorkoutOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleAddWorkout}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Quick Log Sheet */}
      <Sheet open={quickLogOpen} onOpenChange={setQuickLogOpen}>
        <SheetContent side="bottom" className="max-h-[90vh] overflow-y-auto">
          <SheetHeader>
            <SheetTitle>{quickLogWorkout?.name}</SheetTitle>
          </SheetHeader>
          <div className="space-y-6 py-6">
            {/* Date */}
            <div>
              <label className="text-sm font-medium mb-2 block">Date</label>
              <Input
                type="date"
                value={quickLogDate.toISOString().split("T")[0]}
                onChange={(e) => setQuickLogDate(new Date(e.target.value))}
                className="min-h-[44px]"
              />
            </div>

            {/* Sets/Reps/Weight */}
            {quickLogWorkout?.trackingFields.sets && quickLogWorkout.trackingFields.reps && (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <label className="text-sm font-medium">Sets</label>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setQuickLogSets([...quickLogSets, { reps: undefined, weight: undefined }])
                    }
                    className="min-h-[44px]"
                  >
                    <Plus size={16} className="mr-1" />
                    Add Set
                  </Button>
                </div>
                <div className="space-y-3">
                  {quickLogSets.map((set, index) => (
                    <Card key={index} className="p-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 text-sm font-medium text-muted-foreground">
                          {index + 1}
                        </div>
                        {quickLogWorkout.trackingFields.reps && (
                          <div className="flex-1">
                            <label className="text-xs text-muted-foreground mb-1 block">Reps</label>
                            <Input
                              type="number"
                              placeholder="0"
                              value={set.reps || ""}
                              onChange={(e) => {
                                const newSets = [...quickLogSets]
                                newSets[index].reps = e.target.value
                                  ? parseInt(e.target.value)
                                  : undefined
                                setQuickLogSets(newSets)
                              }}
                              className="min-h-[44px]"
                            />
                          </div>
                        )}
                        {quickLogWorkout.trackingFields.weight && (
                          <div className="flex-1">
                            <label className="text-xs text-muted-foreground mb-1 block">Weight (lb)</label>
                            <Input
                              type="number"
                              placeholder="0"
                              value={set.weight || ""}
                              onChange={(e) => {
                                const newSets = [...quickLogSets]
                                newSets[index].weight = e.target.value
                                  ? parseFloat(e.target.value)
                                  : undefined
                                setQuickLogSets(newSets)
                              }}
                              className="min-h-[44px]"
                            />
                          </div>
                        )}
                        {quickLogSets.length > 1 && (
                          <button
                            onClick={() => {
                              setQuickLogSets(quickLogSets.filter((_, i) => i !== index))
                            }}
                            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-muted-foreground"
                            aria-label="Remove set"
                          >
                            <X size={18} />
                          </button>
                        )}
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {/* Time */}
            {quickLogWorkout?.trackingFields.time && (
              <div>
                <label className="text-sm font-medium mb-2 block">Time (minutes)</label>
                <Input
                  type="number"
                  placeholder="0"
                  value={quickLogTime || ""}
                  onChange={(e) =>
                    setQuickLogTime(e.target.value ? parseInt(e.target.value) : undefined)
                  }
                  className="min-h-[44px]"
                />
              </div>
            )}

            {/* Distance */}
            {quickLogWorkout?.trackingFields.distance && (
              <div>
                <label className="text-sm font-medium mb-2 block">Distance (miles)</label>
                <Input
                  type="number"
                  placeholder="0"
                  value={quickLogDistance || ""}
                  onChange={(e) =>
                    setQuickLogDistance(e.target.value ? parseFloat(e.target.value) : undefined)
                  }
                  className="min-h-[44px]"
                />
              </div>
            )}

            {/* RPE */}
            {quickLogWorkout?.trackingFields.rpe && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium">RPE: {quickLogRPE[0]}/10</label>
                </div>
                <Slider
                  value={quickLogRPE}
                  onValueChange={setQuickLogRPE}
                  min={1}
                  max={10}
                  step={1}
                  className="w-full"
                />
              </div>
            )}
          </div>
          <SheetFooter className="gap-2">
            <Button variant="outline" onClick={() => setQuickLogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveLog}>Save Log</Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  )
}

