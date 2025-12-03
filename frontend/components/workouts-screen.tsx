"use client"

import { useState, useMemo, useEffect, useRef } from "react"
import { formatDistanceToNow, format } from "date-fns"
import {
  ArrowLeft,
  ChevronRight,
  Dumbbell,
  Search,
  Plus,
  Star,
  X,
  Play,
  Pause,
  Square,
  History,
  MoreVertical,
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Checkbox } from "@/components/ui/checkbox"
import { Slider } from "@/components/ui/slider"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import BottomNav from "@/components/bottom-nav"
import { supabase } from "@/lib/supabase"
import { MusicPlayer } from "@/components/music-player"
import { useSpotify } from "@/hooks/use-spotify"
import WorkoutChatbot from "@/components/workout-chatbot"

// Types
interface WorkoutsScreenProps {
  onNavigate?: (tab: string) => void
  onMobileCameraCapture?: (file: File) => void
  hasPostedToday?: boolean
}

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

interface WorkoutLogEntry {
  logId: number
  logDate: Date
  workoutId?: number
  workoutName?: string
  categoryId?: string
  categoryName?: string
  categoryEmoji?: string
  trackingFields?: {
    sets: boolean
    reps: boolean
    weight: boolean
    time: boolean
    distance: boolean
    rpe: boolean
  }
  sets: Array<{
    setNumber: number
    reps?: number
    weight?: number
    time?: number
    distance?: number
    rpe?: number
  }>
}

// Helper functions for time conversion (time stored in seconds)
function secondsToMinutesSeconds(totalSeconds: number): { minutes: number; seconds: number } {
  return {
    minutes: Math.floor(totalSeconds / 60),
    seconds: totalSeconds % 60,
  }
}

function minutesSecondsToSeconds(minutes: number, seconds: number): number {
  return minutes * 60 + seconds
}

function formatTimeDisplay(totalSeconds: number): string {
  const { minutes, seconds } = secondsToMinutesSeconds(totalSeconds)
  return `${minutes}:${seconds.toString().padStart(2, "0")}`
}

// Reusable Components
function CategoryCard({
  category,
  onClick,
  onEdit,
}: {
  category: Category
  onClick: () => void
  onEdit: (e: React.MouseEvent) => void
}) {
  return (
    <Card
      className="rounded-2xl cursor-pointer transition-all hover:shadow-lg active:scale-[0.98] min-h-[120px] relative overflow-hidden"
      onClick={onClick}
    >
      <CardContent className="p-4 flex flex-col items-center justify-center gap-2 h-full">
        <button
          onClick={(e) => {
            e.stopPropagation()
            onEdit(e)
          }}
          className="absolute top-2 right-2 min-w-[32px] min-h-[32px] flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors z-10"
          aria-label="Edit category"
        >
          <MoreVertical size={16} />
        </button>
        <div className="text-4xl mb-1">{category.emoji || "💪"}</div>
        <div className="text-center">
          <h3 className="font-semibold text-base">{category.name}</h3>
          <p className="text-xs text-muted-foreground mt-1">
            {category.workoutCount} {category.workoutCount === 1 ? "workout" : "workouts"}
          </p>
        </div>
      </CardContent>
      {category.color && (
        <div
          className="absolute bottom-0 left-0 right-0 h-1.5 rounded-b-2xl"
          style={{ backgroundColor: category.color }}
        />
      )}
    </Card>
  )
}

function WorkoutRow({
  workout,
  onFavoriteToggle,
  onWorkoutClick,
  onEditWorkout,
}: {
  workout: Workout
  onFavoriteToggle: () => void
  onWorkoutClick: () => void
  onEditWorkout: () => void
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
    if (time !== undefined) parts.push(formatTimeDisplay(time))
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
          <div className="flex items-center gap-1">
            <button
              onClick={(e) => {
                e.stopPropagation()
                onEditWorkout()
              }}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
              aria-label="Edit workout"
            >
              <MoreVertical size={18} />
            </button>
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

// Allowed category colors
const ALLOWED_CATEGORY_COLORS = [
  "#72e0a8",
  "#00c7c0",
  "#ffb400",
  "#ff6f61",
  "#0088ff",
  "#ff3b70",
  "#27e6ff",
  "#7dff5a",
  "#ff9e00",
  "#a855f7",
]

// Main Component
export default function WorkoutsScreen({ onNavigate, onMobileCameraCapture, hasPostedToday }: WorkoutsScreenProps) {
  const { toast } = useToast()
  const { userId, isConnected } = useSpotify()
  const [categories, setCategories] = useState<Category[]>([])
  const [workouts, setWorkouts] = useState<Workout[]>([])
  const [currentView, setCurrentView] = useState<"home" | "category" | "workoutDetails" | "workoutHistory">("home")
  const [previousView, setPreviousView] = useState<"home" | "category" | "workoutDetails" | null>(null)
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null)
  const [selectedWorkout, setSelectedWorkout] = useState<Workout | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [filter, setFilter] = useState<"all" | "favorites" | "recent">("all")
  const [isLoading, setIsLoading] = useState(false)

  // Dialogs state
  const [addCategoryOpen, setAddCategoryOpen] = useState(false)
  const [addWorkoutOpen, setAddWorkoutOpen] = useState(false)
  const [editCategoryOpen, setEditCategoryOpen] = useState(false)
  const [deleteWorkoutDialogOpen, setDeleteWorkoutDialogOpen] = useState(false)
  const [workoutToDelete, setWorkoutToDelete] = useState<Workout | null>(null)
  const [editWorkoutOpen, setEditWorkoutOpen] = useState(false)
  const [workoutToEdit, setWorkoutToEdit] = useState<Workout | null>(null)
  const [editWorkoutName, setEditWorkoutName] = useState("")
  const [editWorkoutNotes, setEditWorkoutNotes] = useState("")
  const [editWorkoutError, setEditWorkoutError] = useState("")
  const [deleteCategoryDialogOpen, setDeleteCategoryDialogOpen] = useState(false)
  const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(null)
  const [categoryToEdit, setCategoryToEdit] = useState<Category | null>(null)
  const [editCategoryName, setEditCategoryName] = useState("")
  const [editCategoryEmoji, setEditCategoryEmoji] = useState("")
  const [editCategoryColor, setEditCategoryColor] = useState("")
  const [editCategoryError, setEditCategoryError] = useState("")
  
  // History state
  const [workoutHistory, setWorkoutHistory] = useState<WorkoutLogEntry[]>([])
  const [isLoadingHistory, setIsLoadingHistory] = useState(false)
  const [historyFilterCategory, setHistoryFilterCategory] = useState<string | null>(null)
  const [historyFilterWorkout, setHistoryFilterWorkout] = useState<string | null>(null)
  const [historySortBy, setHistorySortBy] = useState<"date-asc" | "date-desc">("date-desc")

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

  const [logDate, setLogDate] = useState(new Date())
  const [logSets, setLogSets] = useState<Array<{ 
    setId?: number // Database ID if set exists in DB
    setNumber?: number // Set number in the database
    reps?: number
    weight?: number
    time?: number // Stored in seconds for saving
    timeMinutes?: number // For input field display (only populated when loading saved data)
    timeSeconds?: number // For input field display (only populated when loading saved data)
    distance?: number
    rpe?: number
  }>>([
    { reps: undefined, weight: undefined, time: 0, timeMinutes: 0, timeSeconds: 0, distance: undefined, rpe: undefined },
  ])
  const [existingSetsCount, setExistingSetsCount] = useState(0) // Track how many sets already exist in DB
  const [currentLogId, setCurrentLogId] = useState<number | null>(null) // Track the current log ID
  
  // Timer state
  const [timerRunning, setTimerRunning] = useState(false)
  const [timerSeconds, setTimerSeconds] = useState(0)
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null)

  // Load categories and workouts from database
  useEffect(() => {
    const loadData = async () => {
      try {
        setIsLoading(true)

        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
          setCategories([])
          setWorkouts([])
          setIsLoading(false)
          return
        }

        // Load categories (categories have userId)
        const { data: categoriesData, error: categoriesError } = await supabase
          .from("workout_categories")
          .select("*")
          .eq("userId", user.id)
          .order("createdAt", { ascending: true })

        if (categoriesError) {
          console.error("Error loading categories:", categoriesError)
          setCategories([])
          setWorkouts([])
          setIsLoading(false)
          return
        }

        const categoryIds = (categoriesData || []).map((cat: any) => cat.categoryId)

        // Load workouts (workouts don't have userId, they have categoryId)
        // Get workouts for all of the user's categories
        let workoutsData: any[] = []
        if (categoryIds.length > 0) {
          const { data, error: workoutsError } = await supabase
            .from("workouts")
            .select("*")
            .in("categoryId", categoryIds)
            .order("createdAt", { ascending: true })

          if (workoutsError) {
            console.error("Error loading workouts:", workoutsError)
            // Continue with empty workouts array
          } else {
            workoutsData = data || []
          }
        }

        // Load latest workout logs for each workout to get lastLog info
        const workoutIds = workoutsData.map((w: any) => w.workoutId)
        let lastLogsMap = new Map<number, any>()
        
        if (workoutIds.length > 0) {
          try {
            const { data: logsData, error: logsError } = await supabase
              .from("workout_logs")
              .select("logId, workoutId, logDate, time, distance, rpe, createdAt")
              .eq("userId", user.id)
              .in("workoutId", workoutIds)
              .order("logDate", { ascending: false })
              .order("createdAt", { ascending: false })

            if (logsError) {
              console.warn("Could not load workout logs (this is optional):", logsError)
            } else if (logsData) {
              // Group logs by workoutId, keeping only the most recent log per workout
              // Since logsData is already ordered by logDate descending, 
              // we only need to store the first log we encounter for each workout
              const mostRecentLogByWorkout = new Map<number, any>()
              logsData.forEach((log: any) => {
                // Only store the log if we haven't seen this workout yet
                // or if this log is more recent than the one we have
                if (!mostRecentLogByWorkout.has(log.workoutId)) {
                  mostRecentLogByWorkout.set(log.workoutId, log)
                } else {
                  const existingLog = mostRecentLogByWorkout.get(log.workoutId)!
                  const existingDate = new Date(existingLog.logDate).getTime()
                  const currentDate = new Date(log.logDate).getTime()
                  const existingCreatedAt = existingLog.createdAt ? new Date(existingLog.createdAt).getTime() : 0
                  const currentCreatedAt = log.createdAt ? new Date(log.createdAt).getTime() : 0
                  
                  // If current log date is more recent, or same date but created later, replace it
                  if (currentDate > existingDate || 
                      (currentDate === existingDate && currentCreatedAt > existingCreatedAt) ||
                      (currentDate === existingDate && currentCreatedAt === existingCreatedAt && log.logId > existingLog.logId)) {
                    mostRecentLogByWorkout.set(log.workoutId, log)
                  }
                }
              })

              // For each workout, get sets from the most recent log
              for (const [workoutId, mostRecentLog] of mostRecentLogByWorkout.entries()) {
                try {
                  const { data: setsData, error: setsError } = await supabase
                    .from("workout_log_sets")
                    .select("reps, weight, time, distance, rpe")
                    .eq("logId", mostRecentLog.logId)
                    .order("setNumber", { ascending: true })

                  if (setsError) {
                    console.warn("Could not load sets for log:", setsError)
                  }

                  const firstSet = setsData?.[0]
                  // Get time/distance/rpe from first set (per set basis)
                  // Handle backward compatibility: if time < 60, assume it's in minutes (old format) and convert to seconds
                  const rawTime = firstSet?.time !== null && firstSet?.time !== undefined ? Number(firstSet.time) : 
                                 (mostRecentLog.time ? Number(mostRecentLog.time) : undefined)
                  const timeInSeconds = rawTime !== undefined ? (rawTime < 60 ? rawTime * 60 : rawTime) : undefined

                  lastLogsMap.set(workoutId, {
                    ...mostRecentLog,
                    sets: setsData?.length ?? 0,
                    reps: firstSet?.reps,
                    weight: firstSet?.weight ? parseFloat(firstSet.weight) : undefined,
                    time: timeInSeconds,
                    distance: firstSet?.distance !== null && firstSet?.distance !== undefined ? parseFloat(firstSet.distance) : 
                             (mostRecentLog.distance ? parseFloat(mostRecentLog.distance) : undefined),
                    rpe: firstSet?.rpe !== null && firstSet?.rpe !== undefined ? Number(firstSet.rpe) : 
                         (mostRecentLog.rpe ? Number(mostRecentLog.rpe) : undefined),
                  })
                } catch (setError) {
                  console.warn("Error loading sets for workout:", workoutId, setError)
                  lastLogsMap.set(workoutId, {
                    ...mostRecentLog,
                    sets: 0,
                  })
                }
              }
            }
          } catch (logsError) {
            console.warn("Error loading workout logs (continuing without lastLog info):", logsError)
          }
        }

        // Transform categories
        const loadedCategories: Category[] =
          (categoriesData || []).map((row: any) => ({
            id: String(row.categoryId),
            name: row.name,
            emoji: row.emoji ?? undefined,
            color: row.color ?? undefined,
            workoutCount: 0, // Will be calculated below
          }))

        // Transform workouts
        const loadedWorkouts: Workout[] =
          workoutsData.map((row: any) => {
            const lastLog = lastLogsMap.get(row.workoutId)
            return {
              id: String(row.workoutId),
              categoryId: String(row.categoryId),
              name: row.name,
              notes: row.notes ?? undefined,
              isFavorite: row.isFavorite ?? false,
              trackingFields: {
                sets: row.trackSets ?? true,
                reps: row.trackReps ?? true,
                weight: row.trackWeight ?? true,
                time: row.trackTime ?? false,
                distance: row.trackDistance ?? false,
                rpe: row.trackRpe ?? false,
              },
              lastLog: lastLog
                ? {
                    date: new Date(lastLog.logDate),
                    sets: lastLog.sets,
                    reps: lastLog.reps,
                    weight: lastLog.weight,
                    // Handle backward compatibility: if time < 60, assume it's in minutes (old format) and convert to seconds
                    time: lastLog.time !== undefined ? (lastLog.time < 60 ? lastLog.time * 60 : lastLog.time) : undefined,
                    distance: lastLog.distance,
                    rpe: lastLog.rpe,
                  }
                : undefined,
            }
          })

        // Calculate workout counts per category
        const categoriesWithCounts = loadedCategories.map((cat) => ({
          ...cat,
          workoutCount: loadedWorkouts.filter((w) => w.categoryId === cat.id).length,
        }))

        setCategories(categoriesWithCounts)
        setWorkouts(loadedWorkouts)
      } catch (error: any) {
        console.error("Error loading workouts data:", error)
        toast({
          title: "Error",
          description: error?.message || "Could not load your workouts.",
          variant: "destructive",
        })
      } finally {
        setIsLoading(false)
      }
    }

    loadData()
  }, [toast])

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

  const handleAddCategory = async () => {
    setCategoryError("")
    if (!newCategoryName.trim()) {
      setCategoryError("Category name is required")
      return
    }

    // Validate color is one of the allowed colors
    if (newCategoryColor && !ALLOWED_CATEGORY_COLORS.includes(newCategoryColor.toLowerCase())) {
      setCategoryError("Please select a valid color")
      return
    }

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        toast({
          title: "Not signed in",
          description: "Please sign in to add categories.",
          variant: "destructive",
        })
        return
      }

      const { data, error } = await supabase
        .from("workout_categories")
        .insert({
          userId: user.id,
          name: newCategoryName.trim(),
          emoji: newCategoryEmoji || "💪",
          color: newCategoryColor || null,
        })
        .select()
        .single()

      if (error) {
        throw error
      }

      const newCategory: Category = {
        id: String((data as any).categoryId),
        name: (data as any).name,
        emoji: (data as any).emoji ?? undefined,
        color: (data as any).color ?? undefined,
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
    } catch (error) {
      console.error("Error adding category:", error)
      toast({
        title: "Error",
        description: "Could not add category. Please try again.",
        variant: "destructive",
      })
    }
  }

  const handleAddWorkout = async () => {
    setWorkoutError("")
    if (!newWorkoutName.trim()) {
      setWorkoutError("Workout name is required")
      return
    }

    if (!selectedCategory) return

    try {
      const { data, error } = await supabase
        .from("workouts")
        .insert({
          categoryId: parseInt(selectedCategory.id),
          name: newWorkoutName.trim(),
          notes: newWorkoutNotes.trim() || null,
          isFavorite: false,
          trackSets: newWorkoutFields.sets,
          trackReps: newWorkoutFields.reps,
          trackWeight: newWorkoutFields.weight,
          trackTime: newWorkoutFields.time,
          trackDistance: newWorkoutFields.distance,
          trackRPE: newWorkoutFields.rpe,
        })
        .select()
        .single()

      if (error) {
        throw error
      }

      const createdWorkout: Workout = {
        id: String((data as any).workoutId),
        categoryId: String((data as any).categoryId),
        name: (data as any).name,
        notes: (data as any).notes ?? undefined,
        isFavorite: (data as any).isFavorite ?? false,
        trackingFields: {
          sets: (data as any).trackSets ?? true,
          reps: (data as any).trackReps ?? true,
          weight: (data as any).trackWeight ?? true,
          time: (data as any).trackTime ?? false,
          distance: (data as any).trackDistance ?? false,
          rpe: (data as any).trackRPE ?? false,
        },
      }

      setWorkouts([...workouts, createdWorkout])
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
        description: `${createdWorkout.name} has been added to ${selectedCategory.name}.`,
      })
    } catch (error) {
      console.error("Error adding workout:", error)
      toast({
        title: "Error",
        description: "Could not add workout. Please try again.",
        variant: "destructive",
      })
    }
  }

  const loadExistingSetsForDate = async (workoutId: string, date: Date) => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const dateString = date.toISOString().split('T')[0]

      // Check if a log exists for this workout on this date
      const { data: existingLog, error: logError } = await supabase
        .from("workout_logs")
        .select("logId, time, distance, rpe")
        .eq("userId", user.id)
        .eq("workoutId", parseInt(workoutId))
        .eq("logDate", dateString)
        .maybeSingle()

      if (logError) {
        console.warn("Error loading existing log:", logError)
        return
      }

      if (existingLog) {
        // Store the log ID so we can delete sets later
        setCurrentLogId(existingLog.logId)
        
        // Load sets for this log
        const { data: setsData, error: setsError } = await supabase
          .from("workout_log_sets")
          .select("*")
          .eq("logId", existingLog.logId)
          .order("setNumber", { ascending: true })

        if (setsError) {
          console.warn("Error loading existing sets:", setsError)
          return
        }

        if (setsData && setsData.length > 0) {
          // Convert sets to the format used in the UI, including database IDs
          const loadedSets: Array<{
            setId?: number
            setNumber?: number
            reps?: number
            weight?: number
            time?: number
            timeMinutes?: number
            timeSeconds?: number
            distance?: number
            rpe?: number
          }> = setsData.map((set: any) => {
            // Load time/distance/rpe from set (per set basis)
            // Handle backward compatibility: if time < 60, assume it's in minutes (old format) and convert to seconds
            const rawTime = set.time !== null && set.time !== undefined ? Number(set.time) : 
                           (existingLog.time ? Number(existingLog.time) : undefined)
            const timeInSeconds = rawTime !== undefined ? (rawTime < 60 ? rawTime * 60 : rawTime) : undefined
            
            const loadedSet: any = {
              setId: set.setId,
              setNumber: set.setNumber,
              reps: set.reps ?? undefined,
              weight: set.weight ? parseFloat(set.weight) : undefined,
              time: timeInSeconds,
              distance: set.distance !== null && set.distance !== undefined ? Number(set.distance) : 
                       (existingLog.distance ? Number(existingLog.distance) : undefined),
              rpe: set.rpe !== null && set.rpe !== undefined ? Number(set.rpe) : 
                   (existingLog.rpe ? Number(existingLog.rpe) : undefined),
            }
            
            if (timeInSeconds !== undefined) {
              const { minutes, seconds } = secondsToMinutesSeconds(timeInSeconds)
              loadedSet.timeMinutes = minutes
              loadedSet.timeSeconds = seconds
            }
            
            return loadedSet
          })

          setLogSets(loadedSets)
          setExistingSetsCount(setsData.length) // Track how many sets already exist
          return
        } else {
          // Log exists but no sets - initialize with empty set
          // Note: time/distance/rpe are now per set, so we don't need to load from log
          setLogSets([{ 
            reps: undefined, 
            weight: undefined, 
            time: undefined,
            timeMinutes: undefined,
            timeSeconds: undefined,
            distance: undefined, 
            rpe: undefined 
          }])
          setExistingSetsCount(0) // No existing sets, but log exists
          return
        }
      }

      // No existing log or sets - start with empty set
      setLogSets([{ 
      reps: undefined, 
      weight: undefined, 
      time: 0,
      timeMinutes: 0,
      timeSeconds: 0,
      distance: undefined, 
      rpe: undefined 
    }])
      setExistingSetsCount(0) // No existing sets
      setCurrentLogId(null) // No log exists yet
    } catch (error) {
      console.error("Error loading existing sets:", error)
      // On error, initialize with empty set
      setLogSets([{ 
        reps: undefined, 
        weight: undefined, 
        time: 0,
        timeMinutes: 0,
        timeSeconds: 0,
        distance: undefined, 
        rpe: undefined 
      }])
      setExistingSetsCount(0) // Reset on error
      setCurrentLogId(null)
    }
  }

  const handleDeleteSet = async (index: number) => {
    if (!selectedWorkout || !currentLogId) return

    const setToDelete = logSets[index]
    
    // If the set exists in the database (has setId), delete it from the database
    if (setToDelete.setId && currentLogId) {
      try {
        // Delete the set
        const { error: deleteError } = await supabase
          .from("workout_log_sets")
          .delete()
          .eq("setId", setToDelete.setId)

        if (deleteError) {
          console.error("Error deleting set from database:", deleteError)
          toast({
            title: "Error",
            description: "Could not delete set from database.",
            variant: "destructive",
          })
          return
        }

        // Get all remaining sets for this log
        const { data: remainingSets, error: fetchError } = await supabase
          .from("workout_log_sets")
          .select("setId, setNumber")
          .eq("logId", currentLogId)
          .order("setNumber", { ascending: true })

        if (fetchError) {
          console.error("Error fetching remaining sets:", fetchError)
          // Continue with local state update even if fetch fails
        } else if (remainingSets && remainingSets.length > 0) {
          // Renumber all remaining sets sequentially starting from 1
          const updates = remainingSets.map((set: any, idx: number) => ({
            setId: set.setId,
            setNumber: idx + 1,
          }))

          // Update each set's number
          for (const update of updates) {
            const { error: updateError } = await supabase
              .from("workout_log_sets")
              .update({ setNumber: update.setNumber })
              .eq("setId", update.setId)

            if (updateError) {
              console.error("Error renumbering set:", updateError)
            }
          }
        }
      } catch (error) {
        console.error("Error deleting set:", error)
        toast({
          title: "Error",
          description: "Could not delete set from database.",
          variant: "destructive",
        })
        return
      }
    }

    // Remove from local state immediately for responsiveness
    const newSets = logSets.filter((_, i) => i !== index)
    setLogSets(newSets)
    
    // Update existingSetsCount if we deleted an existing set
    if (setToDelete.setId) {
      setExistingSetsCount(Math.max(0, existingSetsCount - 1))
      
      // Reload sets to get updated set numbers after renumbering
      if (currentLogId && selectedWorkout) {
        await loadExistingSetsForDate(selectedWorkout.id, logDate)
      }
    }
  }

  const handleWorkoutClick = async (workout: Workout) => {
    setSelectedWorkout(workout)
    const today = new Date()
    setLogDate(today)
    
    // Load existing sets for today's date
    await loadExistingSetsForDate(workout.id, today)
    
    setTimerRunning(false)
    setTimerSeconds(0)
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current)
      timerIntervalRef.current = null
    }
    setCurrentView("workoutDetails")
  }

  const handleBackFromDetails = () => {
    setCurrentView("category")
    setSelectedWorkout(null)
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current)
      timerIntervalRef.current = null
    }
    setTimerRunning(false)
    setTimerSeconds(0)
  }

  // Timer functions
  const startTimer = () => {
    if (timerIntervalRef.current) return
    const interval = setInterval(() => {
      setTimerSeconds((prev) => prev + 1)
    }, 1000)
    timerIntervalRef.current = interval
    setTimerRunning(true)
  }

  const pauseTimer = () => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current)
      timerIntervalRef.current = null
    }
    setTimerRunning(false)
  }

  const resetTimer = () => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current)
      timerIntervalRef.current = null
    }
    setTimerSeconds(0)
    setTimerRunning(false)
  }

  const stopTimerAndSetTime = (setIndex?: number) => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current)
      timerIntervalRef.current = null
    }
    if (timerSeconds > 0) {
      const targetIndex = setIndex !== undefined ? setIndex : 0
      if (logSets[targetIndex]) {
        const newSets = [...logSets]
        newSets[targetIndex].time = timerSeconds // Store in seconds
        const { minutes, seconds } = secondsToMinutesSeconds(timerSeconds)
        newSets[targetIndex].timeMinutes = minutes
        newSets[targetIndex].timeSeconds = seconds
        setLogSets(newSets)
      }
    }
    setTimerRunning(false)
  }

  // Cleanup timer on unmount or when leaving details view
  useEffect(() => {
    if (currentView !== "workoutDetails") {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current)
        timerIntervalRef.current = null
      }
      setTimerRunning(false)
    }
    return () => {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current)
        timerIntervalRef.current = null
      }
    }
  }, [currentView])

  // Load existing sets when date changes in workout details view
  useEffect(() => {
    if (currentView === "workoutDetails" && selectedWorkout) {
      loadExistingSetsForDate(selectedWorkout.id, logDate)
    }
  }, [logDate, currentView, selectedWorkout])

  // Group logs by date (always called, but only used when viewing history)
  // Apply filters and sorting
  const groupedByDate = useMemo(() => {
    // Filter history based on selected filters
    let filteredHistory = workoutHistory.filter((log) => {
      if (historyFilterCategory && log.categoryId !== historyFilterCategory) {
        return false
      }
      if (historyFilterWorkout && log.workoutId !== parseInt(historyFilterWorkout)) {
        return false
      }
      return true
    })

    // Sort filtered history by date
    filteredHistory = [...filteredHistory].sort((a, b) => {
      const dateA = a.logDate.getTime()
      const dateB = b.logDate.getTime()
      if (historySortBy === "date-desc") {
        return dateB - dateA
      } else {
        return dateA - dateB
      }
    })

    // Group by date
    const groups = new Map<string, WorkoutLogEntry[]>()
    filteredHistory.forEach((log) => {
      const dateKey = format(log.logDate, "yyyy-MM-dd")
      if (!groups.has(dateKey)) {
        groups.set(dateKey, [])
      }
      groups.get(dateKey)!.push(log)
    })
    
    // Convert to array and sort by date (based on sortBy preference)
    return Array.from(groups.entries()).sort((a, b) => {
      const dateA = new Date(a[0]).getTime()
      const dateB = new Date(b[0]).getTime()
      if (historySortBy === "date-desc") {
        return dateB - dateA
      } else {
        return dateA - dateB
      }
    })
  }, [workoutHistory, historyFilterCategory, historyFilterWorkout, historySortBy])

  const handleSaveLog = async () => {
    if (!selectedWorkout) return

    // Check if any set has data (at least one non-zero value)
    const hasAnyData = logSets.some(set => 
      (set.reps !== undefined && set.reps > 0) || 
      (set.weight !== undefined && set.weight > 0) || 
      (set.time !== undefined && set.time > 0) || 
      (set.distance !== undefined && set.distance > 0) || 
      (set.rpe !== undefined && set.rpe > 0)
    )

    if (!hasAnyData) {
      toast({
        title: "Invalid log",
        description: "Please fill in at least one tracking field with a value greater than 0.",
        variant: "destructive",
      })
      return
    }

    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        toast({
          title: "Not signed in",
          description: "Please sign in to log workouts.",
          variant: "destructive",
        })
        return
      }

      // Get the first set's data for log-level fields (time, distance, rpe)
      const firstSet = logSets[0]
      const hasSets = logSets.length > 0

      // Format log date as YYYY-MM-DD
      const logDateString = logDate.toISOString().split('T')[0]

      // Check if a log already exists for this workout on this date
      const { data: existingLog, error: existingLogError } = await supabase
        .from("workout_logs")
        .select("logId")
        .eq("userId", user.id)
        .eq("workoutId", parseInt(selectedWorkout.id))
        .eq("logDate", logDateString)
        .maybeSingle()

      let logData: any
      let maxSetNumber = 0

      if (existingLog && !existingLogError) {
        // Use existing log
        logData = existingLog
        setCurrentLogId(existingLog.logId) // Store log ID for deletion
        
        // Get all sets from the existing log to find max set number
        const { data: existingSets, error: existingSetsError } = await supabase
          .from("workout_log_sets")
          .select("setNumber")
          .eq("logId", logData.logId)

        if (existingSetsError) {
          console.warn("Error checking existing sets:", existingSetsError)
        } else if (existingSets && existingSets.length > 0) {
          // Find the maximum set number
          maxSetNumber = Math.max(...existingSets.map((set: any) => set.setNumber || 0))
        }
      } else {
        // Create new log if it doesn't exist (no time/distance/rpe at log level anymore)
        const { data: newLogData, error: logError } = await supabase
          .from("workout_logs")
          .insert({
            userId: user.id,
            workoutId: parseInt(selectedWorkout.id),
            logDate: logDateString,
            time: null,
            distance: null,
            rpe: null,
          })
          .select()
          .single()

        if (logError) {
          throw logError
        }
        logData = newLogData
        setCurrentLogId(newLogData.logId) // Store log ID for deletion
      }

      // Update existing sets and insert new sets
      if (hasSets && logData) {
        // Separate existing sets (with setId) from new sets
        const existingSetsToUpdate = logSets.filter(set => set.setId !== undefined)
        const newSetsToInsert = logSets.filter(set => set.setId === undefined)

        // Update existing sets
        for (const set of existingSetsToUpdate) {
          if (set.setId) {
            const { error: updateError } = await supabase
              .from("workout_log_sets")
              .update({
                reps: set.reps !== undefined ? set.reps : 0,
                weight: set.weight !== undefined ? set.weight : 0,
                time: set.time !== undefined ? set.time : null,
                distance: set.distance !== undefined ? set.distance : 0,
                rpe: set.rpe !== undefined ? set.rpe : null,
              })
              .eq("setId", set.setId)

            if (updateError) {
              console.error("Error updating set:", updateError)
              throw updateError
            }
          }
        }

        // Insert new sets
        if (newSetsToInsert.length > 0) {
          const setsToInsert = newSetsToInsert
            .map((set, index) => ({
              logId: logData.logId,
              setNumber: maxSetNumber + index + 1,
              reps: set.reps !== undefined ? set.reps : 0,
              weight: set.weight !== undefined ? set.weight : 0,
              time: set.time !== undefined ? set.time : null, // Save time per set (null if not set)
              distance: set.distance !== undefined ? set.distance : 0, // Save distance per set
              rpe: set.rpe !== undefined ? set.rpe : null, // Save RPE per set (null if not set)
            }))
            .filter(set => 
              (set.reps !== null && set.reps > 0) || 
              (set.weight !== null && set.weight > 0) || 
              (set.time !== null && set.time > 0) || 
              (set.distance !== null && set.distance > 0) || 
              (set.rpe !== null && set.rpe > 0)
            ) // Only insert sets with at least one non-zero field

          if (setsToInsert.length > 0) {
            const { error: setsError } = await supabase
              .from("workout_log_sets")
              .insert(setsToInsert)

            if (setsError) {
              // Only delete the log if this was a new log (not an existing one)
              if (!existingLog || !existingLog.logId) {
                await supabase
                  .from("workout_logs")
                  .delete()
                  .eq("logId", logData.logId)
              }
              throw setsError
            }
          }
        }
      }

      // Update workout with last log for local state
    const updatedWorkout: Workout = {
        ...selectedWorkout,
      lastLog: {
          date: logDate,
          sets: hasSets ? logSets.length : undefined,
        reps: firstSet?.reps,
        weight: firstSet?.weight,
        time: firstSet?.time,
        distance: firstSet?.distance,
        rpe: firstSet?.rpe,
      },
    }

      setWorkouts(workouts.map((w) => (w.id === selectedWorkout.id ? updatedWorkout : w)))
      setSelectedWorkout(updatedWorkout)

      // Reload sets for the current date to show the newly saved sets
      await loadExistingSetsForDate(selectedWorkout.id, logDate)

      // Refresh history if viewing history
      if (currentView === "workoutHistory") {
        await loadWorkoutHistory(selectedWorkout.id)
      }

    toast({
      title: "Logged successfully",
        description: `Logged to ${selectedCategory?.name} • ${selectedWorkout.name}`,
      })
    } catch (error: any) {
      console.error("Error saving workout log:", error)
      toast({
        title: "Error",
        description: error?.message || "Could not save workout log. Please try again.",
        variant: "destructive",
      })
    }
  }

  const loadWorkoutHistory = async (workoutId: string) => {
    if (!workoutId) return

    try {
      setIsLoadingHistory(true)
      setWorkoutHistory([]) // Clear previous history immediately

      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        setWorkoutHistory([])
        setIsLoadingHistory(false)
        return
      }

      // Fetch all logs for this workout
      const { data: logsData, error: logsError } = await supabase
        .from("workout_logs")
        .select("*")
        .eq("userId", user.id)
        .eq("workoutId", parseInt(workoutId))
        .order("logDate", { ascending: false })

      if (logsError) {
        throw logsError
      }

      if (!logsData || logsData.length === 0) {
        setWorkoutHistory([])
        setIsLoadingHistory(false)
        return
      }

      // Fetch sets for each log
      const logIds = logsData.map((log: any) => log.logId)
      const { data: setsData, error: setsError } = await supabase
        .from("workout_log_sets")
        .select("*")
        .in("logId", logIds)
        .order("setNumber", { ascending: true })

      if (setsError) {
        console.warn("Error loading sets:", setsError)
      }

      // Group sets by logId, including time/distance/rpe per set
      const setsByLogId = new Map<number, Array<{ 
        setNumber: number; 
        reps?: number; 
        weight?: number;
        time?: number;
        distance?: number;
        rpe?: number;
      }>>()
      if (setsData) {
        setsData.forEach((set: any) => {
          if (!setsByLogId.has(set.logId)) {
            setsByLogId.set(set.logId, [])
          }
          // Handle backward compatibility: if time < 60, assume it's in minutes (old format) and convert to seconds
          const rawTime = set.time !== null && set.time !== undefined ? Number(set.time) : 
                         (set.logId && logsData.find((l: any) => l.logId === set.logId)?.time ? 
                          Number(logsData.find((l: any) => l.logId === set.logId).time) : undefined)
          const timeInSeconds = rawTime !== undefined ? (rawTime < 60 ? rawTime * 60 : rawTime) : undefined
          
          setsByLogId.get(set.logId)!.push({
            setNumber: set.setNumber,
            reps: set.reps ?? undefined,
            weight: set.weight ? parseFloat(set.weight) : undefined,
            time: timeInSeconds,
            distance: set.distance !== null && set.distance !== undefined ? parseFloat(set.distance) : 
                     (set.logId && logsData.find((l: any) => l.logId === set.logId)?.distance ? 
                      parseFloat(logsData.find((l: any) => l.logId === set.logId).distance) : undefined),
            rpe: set.rpe !== null && set.rpe !== undefined ? Number(set.rpe) : 
                 (set.logId && logsData.find((l: any) => l.logId === set.logId)?.rpe ? 
                  Number(logsData.find((l: any) => l.logId === set.logId).rpe) : undefined),
          })
        })
      }

      // Combine logs with their sets
      const history: WorkoutLogEntry[] = logsData.map((log: any) => {
        const workout = workouts.find((w) => w.id === workoutId)
        const category = workout ? categories.find((c) => c.id === workout.categoryId) : null
        return {
          logId: log.logId,
          logDate: new Date(log.logDate),
          workoutId: log.workoutId,
          workoutName: workout?.name,
          categoryId: workout?.categoryId,
          categoryName: category?.name,
          categoryEmoji: category?.emoji,
          trackingFields: workout?.trackingFields,
          sets: setsByLogId.get(log.logId) || [],
        }
      })

      setWorkoutHistory(history)
    } catch (error: any) {
      console.error("Error loading workout history:", error)
      toast({
        title: "Error",
        description: "Could not load workout history.",
        variant: "destructive",
      })
      setWorkoutHistory([])
    } finally {
      setIsLoadingHistory(false)
    }
  }

  const loadAllWorkoutHistory = async () => {
    try {
      setIsLoadingHistory(true)
      setWorkoutHistory([])

      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        setWorkoutHistory([])
        setIsLoadingHistory(false)
        return
      }

      // Get workout IDs to filter
      let workoutIdsToLoad = workouts.map((w) => parseInt(w.id))
      if (historyFilterCategory) {
        workoutIdsToLoad = workouts
          .filter((w) => w.categoryId === historyFilterCategory)
          .map((w) => parseInt(w.id))
      }
      if (historyFilterWorkout) {
        workoutIdsToLoad = [parseInt(historyFilterWorkout)]
      }

      if (workoutIdsToLoad.length === 0) {
        setWorkoutHistory([])
        setIsLoadingHistory(false)
        return
      }

      // Fetch all logs for the filtered workouts
      const { data: logsData, error: logsError } = await supabase
        .from("workout_logs")
        .select("*")
        .eq("userId", user.id)
        .in("workoutId", workoutIdsToLoad)
        .order("logDate", { ascending: false })

      if (logsError) {
        throw logsError
      }

      if (!logsData || logsData.length === 0) {
        setWorkoutHistory([])
        setIsLoadingHistory(false)
        return
      }

      // Fetch sets for each log
      const logIds = logsData.map((log: any) => log.logId)
      const { data: setsData, error: setsError } = await supabase
        .from("workout_log_sets")
        .select("*")
        .in("logId", logIds)
        .order("setNumber", { ascending: true })

      if (setsError) {
        console.warn("Error loading sets:", setsError)
      }

      // Group sets by logId
      const setsByLogId = new Map<number, Array<{ 
        setNumber: number; 
        reps?: number; 
        weight?: number;
        time?: number;
        distance?: number;
        rpe?: number;
      }>>()
      if (setsData) {
        setsData.forEach((set: any) => {
          if (!setsByLogId.has(set.logId)) {
            setsByLogId.set(set.logId, [])
          }
          const rawTime = set.time !== null && set.time !== undefined ? Number(set.time) : undefined
          const timeInSeconds = rawTime !== undefined ? (rawTime < 60 ? rawTime * 60 : rawTime) : undefined
          
          setsByLogId.get(set.logId)!.push({
            setNumber: set.setNumber,
            reps: set.reps ?? undefined,
            weight: set.weight ? parseFloat(set.weight) : undefined,
            time: timeInSeconds,
            distance: set.distance !== null && set.distance !== undefined ? parseFloat(set.distance) : undefined,
            rpe: set.rpe !== null && set.rpe !== undefined ? Number(set.rpe) : undefined,
          })
        })
      }

      // Combine logs with their sets and workout/category info
      const history: WorkoutLogEntry[] = logsData.map((log: any) => {
        const workout = workouts.find((w) => w.id === String(log.workoutId))
        const category = workout ? categories.find((c) => c.id === workout.categoryId) : null
        return {
          logId: log.logId,
          logDate: new Date(log.logDate),
          workoutId: log.workoutId,
          workoutName: workout?.name,
          categoryId: workout?.categoryId,
          categoryName: category?.name,
          categoryEmoji: category?.emoji,
          trackingFields: workout?.trackingFields,
          sets: setsByLogId.get(log.logId) || [],
        }
      })

      setWorkoutHistory(history)
    } catch (error: any) {
      console.error("Error loading all workout history:", error)
      toast({
        title: "Error",
        description: "Could not load workout history.",
        variant: "destructive",
      })
      setWorkoutHistory([])
    } finally {
      setIsLoadingHistory(false)
    }
  }

  const handleShowHistory = () => {
    // Save the current view before navigating to history (only if not already in history)
    if (currentView !== "workoutHistory") {
      setPreviousView(currentView as "home" | "category" | "workoutDetails")
    }
    // If we have a selected workout, filter history to that workout
    if (selectedWorkout) {
      setHistoryFilterWorkout(selectedWorkout.id)
      setHistoryFilterCategory(null) // Clear category filter when showing specific workout history
    }
    setCurrentView("workoutHistory")
  }

  const handleShowCategoryHistory = () => {
    // Save the current view before navigating to history (only if not already in history)
    if (currentView !== "workoutHistory") {
      setPreviousView(currentView as "home" | "category" | "workoutDetails")
    }
    // If we have a selected category, filter history to that category
    if (selectedCategory) {
      setHistoryFilterCategory(selectedCategory.id)
      setHistoryFilterWorkout(null) // Clear workout filter when showing category history
    }
    setCurrentView("workoutHistory")
  }

  const handleShowAllHistory = () => {
    // Save the current view before navigating to history (only if not already in history)
    if (currentView !== "workoutHistory") {
      setPreviousView(currentView as "home" | "category" | "workoutDetails")
    }
    // Show all history without any filters
    setHistoryFilterCategory(null)
    setHistoryFilterWorkout(null)
    setCurrentView("workoutHistory")
  }

  // Reload history when filters change or view changes
  useEffect(() => {
    if (currentView === "workoutHistory" && workouts.length > 0 && categories.length > 0) {
      // Always use loadAllWorkoutHistory - it handles all cases (all workouts, filtered by category, filtered by workout)
      loadAllWorkoutHistory()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [historyFilterCategory, historyFilterWorkout, historySortBy, currentView])

  const handleBackFromHistory = () => {
    // Go back to the previous view if we have one, otherwise use fallback logic
    if (previousView) {
      setCurrentView(previousView)
      setPreviousView(null)
    } else if (selectedWorkout) {
      setCurrentView("workoutDetails")
    } else {
      setCurrentView("home")
    }
  }

  const handleFavoriteToggle = async (workoutId: string) => {
    const workout = workouts.find((w) => w.id === workoutId)
    if (!workout) return

    const newFavoriteStatus = !workout.isFavorite

    try {
      const { error } = await supabase
        .from("workouts")
        .update({ isFavorite: newFavoriteStatus })
        .eq("workoutId", parseInt(workoutId))

      if (error) {
        throw error
      }

      const updatedWorkouts = workouts.map((w) => (w.id === workoutId ? { ...w, isFavorite: newFavoriteStatus } : w))
      setWorkouts(updatedWorkouts)
      
      // Update selectedWorkout if it's the one being toggled
      if (selectedWorkout && selectedWorkout.id === workoutId) {
        setSelectedWorkout({ ...selectedWorkout, isFavorite: newFavoriteStatus })
      }
    } catch (error) {
      console.error("Error toggling favorite:", error)
      toast({
        title: "Error",
        description: "Could not update favorite status.",
        variant: "destructive",
      })
    }
  }

  const handleEditCategory = (category: Category) => {
    setCategoryToEdit(category)
    setEditCategoryName(category.name)
    setEditCategoryEmoji(category.emoji || "")
    setEditCategoryColor(category.color || "")
    setEditCategoryError("")
    setEditCategoryOpen(true)
  }

  const handleUpdateCategory = async () => {
    setEditCategoryError("")
    if (!editCategoryName.trim()) {
      setEditCategoryError("Category name is required")
      return
    }

    if (!categoryToEdit) return

    // Validate color is one of the allowed colors
    if (editCategoryColor && !ALLOWED_CATEGORY_COLORS.includes(editCategoryColor.toLowerCase())) {
      setEditCategoryError("Please select a valid color")
      return
    }

    try {
      const { data, error } = await supabase
        .from("workout_categories")
        .update({
          name: editCategoryName.trim(),
          emoji: editCategoryEmoji || "💪",
          color: editCategoryColor || null,
        })
        .eq("categoryId", parseInt(categoryToEdit.id))
        .select()
        .single()

      if (error) {
        throw error
      }

      const updatedCategory: Category = {
        id: String((data as any).categoryId),
        name: (data as any).name,
        emoji: (data as any).emoji ?? undefined,
        color: (data as any).color ?? undefined,
        workoutCount: categoryToEdit.workoutCount,
      }

      setCategories(categories.map((c) => (c.id === categoryToEdit.id ? updatedCategory : c)))
      
      // Update selectedCategory if it's the one being edited
      if (selectedCategory && selectedCategory.id === categoryToEdit.id) {
        setSelectedCategory(updatedCategory)
      }

      setEditCategoryOpen(false)
      setCategoryToEdit(null)
      setEditCategoryName("")
      setEditCategoryEmoji("")
      setEditCategoryColor("")
      
      toast({
        title: "Category updated",
        description: `${updatedCategory.name} has been updated.`,
      })
    } catch (error) {
      console.error("Error updating category:", error)
      toast({
        title: "Error",
        description: "Could not update category. Please try again.",
        variant: "destructive",
      })
    }
  }

  const handleDeleteCategory = async (category?: Category) => {
    const categoryToDeleteLocal = category || categoryToDelete || selectedCategory
    if (!categoryToDeleteLocal) return

    try {
      const categoryIdNum = parseInt(categoryToDeleteLocal.id)

      // Get all workouts in this category to delete their logs and sets
      const { data: workoutsData, error: workoutsFetchError } = await supabase
        .from("workouts")
        .select("workoutId")
        .eq("categoryId", categoryIdNum)

      if (workoutsFetchError) {
        console.warn("Error fetching workouts (continuing with delete):", workoutsFetchError)
      }

      // Delete all workout log sets for all workouts in this category
      if (workoutsData && workoutsData.length > 0) {
        const workoutIds = workoutsData.map((w: any) => w.workoutId)
        
        // Get all logs for these workouts
        const { data: logsData, error: logsFetchError } = await supabase
          .from("workout_logs")
          .select("logId")
          .in("workoutId", workoutIds)

        if (logsFetchError) {
          console.warn("Error fetching workout logs (continuing with delete):", logsFetchError)
        } else if (logsData && logsData.length > 0) {
          const logIds = logsData.map((log: any) => log.logId)
          
          // Delete all sets for these logs
          const { error: setsError } = await supabase
            .from("workout_log_sets")
            .delete()
            .in("logId", logIds)

          if (setsError) {
            console.warn("Error deleting workout log sets (continuing with delete):", setsError)
          }

          // Delete all logs for these workouts
          const { error: logsError } = await supabase
            .from("workout_logs")
            .delete()
            .in("workoutId", workoutIds)

          if (logsError) {
            console.warn("Error deleting workout logs (continuing with delete):", logsError)
          }
        }
      }

      // Delete all workouts in this category first (due to foreign key constraint)
      const { error: workoutsError } = await supabase
        .from("workouts")
        .delete()
        .eq("categoryId", categoryIdNum)

      if (workoutsError) {
        throw workoutsError
      }

      // Delete the category
      const { error: categoryError } = await supabase
        .from("workout_categories")
        .delete()
        .eq("categoryId", categoryIdNum)

      if (categoryError) {
        throw categoryError
      }

      setCategories(categories.filter((c) => c.id !== categoryToDeleteLocal.id))
      setWorkouts(workouts.filter((w) => w.categoryId !== categoryToDeleteLocal.id))
      
      // If deleting from category detail view, go back
      if (selectedCategory && selectedCategory.id === categoryToDeleteLocal.id) {
      handleBack()
      }
      
      setDeleteCategoryDialogOpen(false)
      setCategoryToDelete(null)
      
      toast({
        title: "Category deleted",
        description: `${categoryToDeleteLocal.name} has been removed.`,
      })
    } catch (error) {
      console.error("Error deleting category:", error)
      toast({
        title: "Error",
        description: "Could not delete category. Please try again.",
        variant: "destructive",
      })
    }
  }

  const handleEditWorkout = (workout: Workout) => {
    setWorkoutToEdit(workout)
    setEditWorkoutName(workout.name)
    setEditWorkoutNotes(workout.notes || "")
    setEditWorkoutError("")
    setEditWorkoutOpen(true)
  }

  const handleUpdateWorkout = async () => {
    setEditWorkoutError("")
    if (!editWorkoutName.trim()) {
      setEditWorkoutError("Workout name is required")
      return
    }

    if (!workoutToEdit) return

    try {
      const { data, error } = await supabase
        .from("workouts")
        .update({
          name: editWorkoutName.trim(),
          notes: editWorkoutNotes.trim() || null,
        })
        .eq("workoutId", parseInt(workoutToEdit.id))
        .select()
        .single()

      if (error) {
        throw error
      }

      // Get the current workout from the workouts array to preserve lastLog
      const currentWorkout = workouts.find((w) => w.id === workoutToEdit.id)
      
      const updatedWorkout: Workout = {
        id: String((data as any).workoutId),
        categoryId: String((data as any).categoryId),
        name: (data as any).name,
        notes: (data as any).notes ?? undefined,
        isFavorite: (data as any).isFavorite ?? false,
        trackingFields: workoutToEdit.trackingFields, // Keep existing tracking fields
        lastLog: currentWorkout?.lastLog, // Preserve lastLog information from current state
      }

      setWorkouts(workouts.map((w) => (w.id === workoutToEdit.id ? updatedWorkout : w)))

      // Update selectedWorkout if it's the one being edited
      if (selectedWorkout && selectedWorkout.id === workoutToEdit.id) {
        setSelectedWorkout(updatedWorkout)
      }

      setEditWorkoutOpen(false)
      setWorkoutToEdit(null)
      setEditWorkoutName("")
      setEditWorkoutNotes("")

      toast({
        title: "Workout updated",
        description: `${updatedWorkout.name} has been updated.`,
      })
    } catch (error) {
      console.error("Error updating workout:", error)
      toast({
        title: "Error",
        description: "Could not update workout. Please try again.",
        variant: "destructive",
      })
    }
  }

  const handleDeleteWorkout = async () => {
    if (!workoutToDelete) return

    try {
      const workoutIdNum = parseInt(workoutToDelete.id)

      // Get all workout logs for this workout
      const { data: logsData, error: logsFetchError } = await supabase
        .from("workout_logs")
        .select("logId")
        .eq("workoutId", workoutIdNum)

      if (logsFetchError) {
        console.warn("Error fetching workout logs (continuing with delete):", logsFetchError)
      }

      // Delete all workout log sets for these logs
      if (logsData && logsData.length > 0) {
        const logIds = logsData.map((log: any) => log.logId)
        
        const { error: setsError } = await supabase
          .from("workout_log_sets")
          .delete()
          .in("logId", logIds)

        if (setsError) {
          console.warn("Error deleting workout log sets (continuing with delete):", setsError)
        }
      }

      // Delete all workout logs for this workout
      if (logsData && logsData.length > 0) {
        const { error: logsError } = await supabase
          .from("workout_logs")
          .delete()
          .eq("workoutId", workoutIdNum)

        if (logsError) {
          console.warn("Error deleting workout logs (continuing with delete):", logsError)
        }
      }

      // Delete the workout
      const { error: workoutError } = await supabase
        .from("workouts")
        .delete()
        .eq("workoutId", workoutIdNum)

      if (workoutError) {
        throw workoutError
      }

      // Update local state
      setWorkouts(workouts.filter((w) => w.id !== workoutToDelete.id))
      setCategories(
        categories.map((cat) =>
          cat.id === workoutToDelete.categoryId
            ? { ...cat, workoutCount: Math.max(0, cat.workoutCount - 1) }
            : cat
        )
      )

      // Clear selected workout if it's the one being deleted
      if (selectedWorkout && selectedWorkout.id === workoutToDelete.id) {
        handleBackFromDetails()
      }

      setDeleteWorkoutDialogOpen(false)
      setWorkoutToDelete(null)
      
      toast({
        title: "Workout deleted",
        description: `${workoutToDelete.name} has been removed.`,
      })
    } catch (error) {
      console.error("Error deleting workout:", error)
      toast({
        title: "Error",
        description: "Could not delete workout. Please try again.",
        variant: "destructive",
      })
    }
  }

  // Workouts Home Screen
  if (currentView === "home") {
    return (
      <div className="flex flex-col h-screen bg-background max-w-[390px] mx-auto pb-24">
        {/* Header */}
        <header className="sticky top-0 z-10 bg-background border-b border-border pt-safe pb-4 px-4">
          <div className="flex items-center justify-between mb-3.5 pt-3.5">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-accent rounded-[6px] flex items-center justify-center shadow-lg">
                <div className="text-lg font-bold text-black">●</div>
              </div>
              <h1 className="text-2xl font-bold">Workouts</h1>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleShowAllHistory}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
                aria-label="Show workout history"
              >
                <History size={20} />
              </button>
              <button
                onClick={() => setAddCategoryOpen(true)}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-accent hover:text-accent"
                aria-label="Add category"
              >
                <Plus size={24} />
              </button>
            </div>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              placeholder="Search categories"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 h-10"
            />
          </div>
        </header>

        {/* Music Player - Show if Spotify is connected */}
        {isConnected && userId && (
          <div className="px-4 pt-4 pb-2">
            <MusicPlayer userId={userId} compact={true} />
          </div>
        )}

        {/* Content */}
        <main className="flex-1 overflow-y-auto px-4 pb-24 [&::-webkit-scrollbar]:hidden">
          {filteredCategories.length === 0 && !isLoading ? (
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
                  onEdit={(e) => {
                    e.stopPropagation()
                    handleEditCategory(category)
                  }}
                />
              ))}
            </div>
          )}
        </main>

        <WorkoutChatbot />
        <BottomNav activeTab="workouts" onNavigate={onNavigate} hasPostedToday={hasPostedToday} onMobileCameraCapture={onMobileCameraCapture} />

        {/* Loading bar - positioned directly on top of bottom nav */}
        {isLoading && (
          <div className="fixed bottom-20 left-0 right-0 max-w-[390px] mx-auto z-50">
            <div className="relative h-1.5 w-full overflow-hidden bg-secondary">
              <div className="absolute h-full w-1/3 animate-loading bg-accent rounded-full" />
            </div>
          </div>
        )}

        {/* Add Category Dialog */}
        <Dialog open={addCategoryOpen} onOpenChange={setAddCategoryOpen}>
          <DialogContent 
            className="max-w-[calc(100%-2rem)] sm:max-w-md"
            onOpenAutoFocus={(e) => e.preventDefault()}
          >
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
                <div className="flex items-center gap-3 flex-wrap">
                  {ALLOWED_CATEGORY_COLORS.map((colorValue) => {
                    const labels: Record<string, string> = {
                      "#72e0a8": "Green",
                      "#00c7c0": "Teal",
                      "#ffb400": "Yellow",
                      "#ff6f61": "Coral",
                      "#0088ff": "Blue",
                      "#ff3b70": "Hot Pink",
                      "#27e6ff": "Bright Cyan",
                      "#7dff5a": "Lime Green",
                      "#ff9e00": "Mango Orange",
                      "#a855f7": "Purple",
                    }
                    const label = labels[colorValue] || "Color"
                    return (
                      <button
                        key={colorValue}
                        type="button"
                        onClick={() => setNewCategoryColor(newCategoryColor === colorValue ? "" : colorValue)}
                        className={`w-12 h-12 rounded-lg border-2 transition-all ${
                          newCategoryColor === colorValue
                            ? "border-foreground scale-110 ring-2 ring-accent ring-offset-2"
                            : "border-border hover:border-foreground/50"
                        }`}
                        style={{ backgroundColor: colorValue }}
                        aria-label={`Select ${label} color`}
                        title={label}
                      />
                    )
                  })}
                </div>
                {newCategoryColor && (
                  <button
                    type="button"
                    onClick={() => setNewCategoryColor("")}
                    className="text-xs text-muted-foreground hover:text-foreground mt-2"
                  >
                    Clear selection
                  </button>
                )}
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

        {/* Edit Category Dialog */}
        <Dialog
          open={editCategoryOpen}
          onOpenChange={(open) => {
            setEditCategoryOpen(open)
            if (!open) {
              setCategoryToEdit(null)
              setEditCategoryName("")
              setEditCategoryEmoji("")
              setEditCategoryColor("")
              setEditCategoryError("")
            }
          }}
        >
          <DialogContent 
            className="max-w-[calc(100%-2rem)] sm:max-w-md"
            onOpenAutoFocus={(e) => e.preventDefault()}
          >
            <DialogHeader>
              <DialogTitle>Edit Category</DialogTitle>
              <DialogDescription>Update category name, emoji, and color</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Name *</label>
                <Input
                  placeholder="e.g., Chest, Back, Cardio"
                  value={editCategoryName}
                  onChange={(e) => {
                    setEditCategoryName(e.target.value)
                    setEditCategoryError("")
                  }}
                  className="min-h-[44px]"
                  aria-invalid={!!editCategoryError}
                />
                {editCategoryError && (
                  <p className="text-xs text-destructive mt-1">{editCategoryError}</p>
                )}
      </div>
              <div>
                <label className="text-sm font-medium mb-2 block">Emoji (optional)</label>
                <Input
                  placeholder="💪"
                  value={editCategoryEmoji}
                  onChange={(e) => setEditCategoryEmoji(e.target.value)}
                  className="min-h-[44px]"
                  maxLength={2}
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block">Color (optional)</label>
                <div className="flex items-center gap-3 flex-wrap">
                  {ALLOWED_CATEGORY_COLORS.map((colorValue) => {
                    const labels: Record<string, string> = {
                      "#72e0a8": "Green",
                      "#00c7c0": "Teal",
                      "#ffb400": "Yellow",
                      "#ff6f61": "Coral",
                      "#0088ff": "Blue",
                      "#ff3b70": "Hot Pink",
                      "#27e6ff": "Bright Cyan",
                      "#7dff5a": "Lime Green",
                      "#ff9e00": "Mango Orange",
                      "#a855f7": "Purple",
                    }
                    const label = labels[colorValue] || "Color"
                    return (
                      <button
                        key={colorValue}
                        type="button"
                        onClick={() => setEditCategoryColor(editCategoryColor === colorValue ? "" : colorValue)}
                        className={`w-12 h-12 rounded-lg border-2 transition-all ${
                          editCategoryColor === colorValue
                            ? "border-foreground scale-110 ring-2 ring-accent ring-offset-2"
                            : "border-border hover:border-foreground/50"
                        }`}
                        style={{ backgroundColor: colorValue }}
                        aria-label={`Select ${label} color`}
                        title={label}
                      />
                    )
                  })}
                </div>
                {editCategoryColor && (
                  <button
                    type="button"
                    onClick={() => setEditCategoryColor("")}
                    className="text-xs text-muted-foreground hover:text-foreground mt-2"
                  >
                    Clear selection
                  </button>
                )}
              </div>
            </div>
            <DialogFooter className="flex-col sm:flex-row gap-2">
              <Button
                variant="destructive"
                onClick={() => {
                  if (categoryToEdit) {
                    setCategoryToDelete(categoryToEdit)
                    setEditCategoryOpen(false)
                    setDeleteCategoryDialogOpen(true)
                  }
                }}
                className="w-full sm:w-auto"
              >
                Delete Category
              </Button>
              <div className="flex gap-2 w-full sm:w-auto">
                <Button variant="outline" onClick={() => setEditCategoryOpen(false)} className="flex-1">
                  Cancel
                </Button>
                <Button onClick={handleUpdateCategory} className="flex-1">
                  Save
                </Button>
              </div>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Category Confirmation Dialog */}
        <AlertDialog open={deleteCategoryDialogOpen} onOpenChange={setDeleteCategoryDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Category?</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete "{categoryToDelete?.name}"? This will permanently delete the category and all workouts and logs within it. This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setCategoryToDelete(null)}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => handleDeleteCategory()}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    )
  }

  // Workout History Screen
  if (currentView === "workoutHistory") {
  return (
    <div className="flex flex-col h-screen bg-background max-w-[390px] mx-auto pb-24 pt-3.5">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-background border-b border-border pt-safe px-4">
        <div className="flex items-center gap-3 mb-4">
          <button
              onClick={handleBackFromHistory}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center"
            aria-label="Back"
          >
            <ArrowLeft size={20} />
          </button>
            <div className="flex-1">
              <h1 className="text-xl font-bold">Workout History</h1>
              <p className="text-xs text-muted-foreground">
                {historyFilterWorkout 
                  ? workouts.find(w => w.id === historyFilterWorkout)?.name || selectedWorkout?.name || "All Workouts"
                  : historyFilterCategory
                  ? categories.find(c => c.id === historyFilterCategory)?.name || "All Workouts"
                  : "All Workouts"}
              </p>
          </div>
        </div>
        
        {/* Filters */}
        <div className="flex gap-2 pb-3">
          <Select
            value={historyFilterCategory || "all"}
            onValueChange={(value) => {
              setHistoryFilterCategory(value === "all" ? null : value)
              setHistoryFilterWorkout(null) // Reset workout filter when category changes
            }}
          >
            <SelectTrigger className="flex-1 min-w-0">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories.map((category) => (
                <SelectItem key={category.id} value={category.id}>
                  {category.emoji} {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={historyFilterWorkout || "all"}
            onValueChange={(value) => setHistoryFilterWorkout(value === "all" ? null : value)}
          >
            <SelectTrigger className="flex-1 min-w-0">
              <SelectValue placeholder="Workout" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Workouts</SelectItem>
              {workouts
                .filter((w) => !historyFilterCategory || w.categoryId === historyFilterCategory)
                .map((workout) => (
                  <SelectItem key={workout.id} value={workout.id}>
                    {workout.name}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>

          <Select
            value={historySortBy}
            onValueChange={(value: "date-asc" | "date-desc") => setHistorySortBy(value)}
          >
            <SelectTrigger className="flex-1 min-w-0">
              <SelectValue placeholder="Sort by Date" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="date-desc">Newest First</SelectItem>
              <SelectItem value="date-asc">Oldest First</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </header>

      {/* Content */}
        <main className="flex-1 overflow-y-auto px-6 pb-24 pt-4 [&::-webkit-scrollbar]:hidden">
          {workoutHistory.length === 0 && !isLoadingHistory ? (
            <div className="flex flex-col items-center justify-center min-h-[75vh] text-center">
              <History size={64} className="mb-4 text-muted-foreground opacity-50" />
              <p className="text-sm text-muted-foreground mb-2">No workout history yet</p>
              <p className="text-xs text-muted-foreground">Start logging your workouts to see them here</p>
            </div>
          ) : (
            <div className="space-y-6">
              {groupedByDate.map(([dateKey, logs]) => {
                    const date = new Date(dateKey)
                    const isToday = format(new Date(), "yyyy-MM-dd") === dateKey
                    const isYesterday = format(new Date(Date.now() - 86400000), "yyyy-MM-dd") === dateKey
                    
                    let dateLabel = format(date, "MMM d, yyyy")
                    if (isToday) {
                      dateLabel = "Today"
                    } else if (isYesterday) {
                      dateLabel = "Yesterday"
                    }

                    return (
                      <div key={dateKey} className="space-y-3">
                        {/* Date Header */}
                        <div className="sticky top-0 bg-background pb-2 pt-1 z-10">
                          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                            {dateLabel}
                          </h2>
          </div>
                        
                        {/* Logs for this date - all sets in one card, each set in its own grey box */}
                        {logs.map((log) => {
                          const logWorkout = log.workoutName ? workouts.find((w) => w.id === String(log.workoutId)) : null
                          const logTrackingFields = log.trackingFields || logWorkout?.trackingFields || selectedWorkout?.trackingFields || {
                            sets: false,
                            reps: false,
                            weight: false,
                            time: false,
                            distance: false,
                            rpe: false
                          }
                          const showWorkoutName = log.workoutName && (!historyFilterWorkout || log.workoutId !== parseInt(historyFilterWorkout))
                          
                          return (
                            <Card key={log.logId} className="rounded-xl">
                              <CardContent className="px-4 py-4">
                                {/* Workout Name Header - Always show if workout name exists */}
                                {log.workoutName && (
                                  <div className="mb-3 pb-2 border-b border-border/50">
                                    <div className="flex items-center gap-2">
                                      {log.categoryEmoji && (
                                        <span className="text-base">{log.categoryEmoji}</span>
                                      )}
                                      <h3 className="text-sm font-semibold text-foreground">{log.workoutName}</h3>
                                    </div>
                                    {log.categoryName && (
                                      <p className="text-xs text-muted-foreground mt-0.5">{log.categoryName}</p>
                                    )}
                                  </div>
                                )}
                                <div className="space-y-3">
                                  {log.sets.map((set, idx) => (
                                    <div key={`${log.logId}-${set.setNumber}-${idx}`} className="bg-muted/40 rounded-lg px-4 py-3 border border-border/50 space-y-2">
                                      <div className="flex items-center gap-3 text-sm">
                                        <div className="flex items-center justify-center w-7 h-7 rounded-full bg-accent/10 text-accent font-semibold text-xs shrink-0">
                                          {set.setNumber}
                                        </div>
                                        <div className="flex items-center gap-4 flex-1 min-w-0">
                                          {set.reps !== undefined && (
                                            <div className="flex items-center gap-1.5">
                                              <span className="text-muted-foreground text-xs w-10">Reps:</span>
                                              <span className="font-medium text-sm">{set.reps}</span>
                                            </div>
                                          )}
                                          {set.weight !== undefined && (
                                            <div className="flex items-center gap-1.5">
                                              <span className="text-muted-foreground text-xs w-14">Weight:</span>
                                              <span className="font-medium text-sm">{set.weight} lb</span>
                                            </div>
                                          )}
                                        </div>
                                      </div>
                                      {/* Show time, distance, RPE per set */}
                                      {((logTrackingFields.time && set.time !== undefined && set.time > 0) ||
                                        (logTrackingFields.distance && set.distance !== undefined && set.distance > 0) ||
                                        (logTrackingFields.rpe && set.rpe !== undefined && set.rpe > 0)) && (
                                        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pl-10">
                                          {logTrackingFields.time && set.time !== undefined && set.time > 0 && (
                                            <div className="flex items-center gap-1.5">
                                              <span className="text-muted-foreground text-xs w-12">Time:</span>
                                              <span className="font-medium text-sm">{formatTimeDisplay(set.time)}</span>
                                            </div>
                                          )}
                                          {logTrackingFields.distance && set.distance !== undefined && set.distance > 0 && (
                                            <div className="flex items-center gap-1.5">
                                              <span className="text-muted-foreground text-xs w-16">Distance:</span>
                                              <span className="font-medium text-sm">{set.distance} mi</span>
                                            </div>
                                          )}
                                          {logTrackingFields.rpe && set.rpe !== undefined && set.rpe > 0 && (
                                            <div className="flex items-center gap-1.5">
                                              <span className="text-muted-foreground text-xs w-10">RPE:</span>
                                              <span className="font-medium text-sm">{set.rpe}</span>
                                            </div>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              </CardContent>
                            </Card>
                          )
                        })}
                </div>
                    )
                  })}
                </div>
          )}
        </main>

        <WorkoutChatbot />
        <BottomNav activeTab="workouts" onNavigate={onNavigate} hasPostedToday={hasPostedToday} onMobileCameraCapture={onMobileCameraCapture} />

        {/* Loading bar - positioned directly on top of bottom nav */}
        {isLoadingHistory && (
          <div className="fixed bottom-20 left-0 right-0 max-w-[390px] mx-auto z-50">
            <div className="relative h-1.5 w-full overflow-hidden bg-secondary">
              <div className="absolute h-full w-1/3 animate-loading bg-accent rounded-full" />
            </div>
          </div>
        )}
                </div>
    )
  }

  // Workout Details Screen
  if (currentView === "workoutDetails" && selectedWorkout) {
  return (
    <div className="flex flex-col h-screen bg-background max-w-[390px] mx-auto pb-24 pt-3.5">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-background border-b border-border pt-safe px-4">
        <div className="flex items-center gap-3 mb-4">
          <button
              onClick={handleBackFromDetails}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center"
            aria-label="Back"
          >
            <ArrowLeft size={20} />
          </button>
            <div className="flex-1">
              <h1 className="text-xl font-bold">{selectedWorkout.name}</h1>
              {selectedCategory && (
                <p className="text-xs text-muted-foreground">{selectedCategory.name}</p>
              )}
                </div>
          <div className="flex items-center gap-2">
            <button
                onClick={handleShowHistory}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center text-muted-foreground hover:text-foreground"
                aria-label="Show history"
            >
                <History size={20} />
            </button>
                <button
                onClick={() => handleFavoriteToggle(selectedWorkout.id)}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center"
              aria-label={selectedWorkout.isFavorite ? "Remove from favorites" : "Add to favorites"}
                >
              <Star
                size={20}
                className={selectedWorkout.isFavorite ? "fill-accent text-accent" : "text-muted-foreground"}
              />
                </button>
                </div>
                </div>
      </header>

      {/* Content */}
        <main className="flex-1 overflow-y-auto px-6 pb-32 pt-4 [&::-webkit-scrollbar]:hidden">
          {/* Workout Notes */}
          {selectedWorkout.notes && (
            <Card className="rounded-2xl mb-4">
              <CardContent className="p-4">
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">{selectedWorkout.notes}</p>
              </CardContent>
            </Card>
          )}

          {/* Logging Section */}
          <div className="space-y-4">
            {/* Timer - Only show when time tracking is enabled */}
            {selectedWorkout.trackingFields.time && (
              <div>
                <label className="text-xs font-medium mb-2 block text-muted-foreground">Timer</label>
                <Card className="p-3 rounded-lg bg-accent/5 border-accent/20">
                  <div className="flex flex-col items-center gap-3">
                    <div className="text-3xl font-bold text-accent">
                      {Math.floor(timerSeconds / 60)
                        .toString()
                        .padStart(2, "0")}
                      :{(timerSeconds % 60).toString().padStart(2, "0")}
                    </div>
                    <div className="flex items-center gap-2 w-full">
                      {!timerRunning ? (
                        <Button
                          onClick={startTimer}
                          className="flex-1 h-9 text-sm"
                          variant="default"
                          size="sm"
                        >
                          <Play size={16} className="mr-1.5" />
                          Start
                        </Button>
                      ) : (
                        <Button
                          onClick={pauseTimer}
                          className="flex-1 h-9 text-sm"
                          variant="default"
                          size="sm"
                        >
                          <Pause size={16} className="mr-1.5" />
                          Pause
                        </Button>
                      )}
                      <Button
                        onClick={resetTimer}
                        variant="outline"
                        className="h-9 px-3"
                        size="sm"
                        disabled={timerSeconds === 0}
                      >
                        <Square size={16} />
                      </Button>
                    </div>
                  </div>
                </Card>
              </div>
            )}

            {/* Date */}
            <div>
              <label className="text-xs font-medium mb-1.5 block text-muted-foreground">Date</label>
              <Input
                type="date"
                value={logDate.toISOString().split("T")[0]}
                onChange={(e) => setLogDate(new Date(e.target.value))}
                className="h-9 text-sm"
              />
            </div>

            {/* Sets - Show if any tracking field is enabled */}
            {(selectedWorkout.trackingFields.sets || 
              selectedWorkout.trackingFields.time || 
              selectedWorkout.trackingFields.distance || 
              selectedWorkout.trackingFields.rpe) && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-medium text-muted-foreground">Sets</label>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setLogSets([...logSets, { 
                        reps: undefined, 
                        weight: undefined, 
                        time: 0,
                        timeMinutes: 0,
                        timeSeconds: 0,
                        distance: undefined, 
                        rpe: undefined 
                      }])
                    }
                    className="h-8 text-xs px-2"
                  >
                    <Plus size={14} className="mr-1" />
                    Add
                  </Button>
                </div>
                <div className="space-y-2">
                  {logSets.map((set, index) => (
                    <Card key={index} className="p-3">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5">
                            <div className="w-6 h-6 rounded-full bg-accent/10 flex items-center justify-center text-xs font-semibold text-accent">
                              {index + 1}
                            </div>
                            <h4 className="text-xs font-medium">Set {index + 1}</h4>
                          </div>
                          {logSets.length > 1 && (
                            <button
                              onClick={() => handleDeleteSet(index)}
                              className="min-w-[32px] min-h-[32px] flex items-center justify-center text-muted-foreground hover:text-destructive transition-colors"
                              aria-label="Remove set"
                            >
                              <X size={16} />
                            </button>
                          )}
                        </div>
                        
                        <div className="grid grid-cols-2 gap-2">
                          {selectedWorkout.trackingFields.reps && (
                            <div>
                              <label className="text-[10px] text-muted-foreground mb-1 block font-medium">Reps</label>
                              <Input
                                type="number"
                                placeholder="0"
                                value={set.reps !== undefined ? set.reps : ""}
                                onChange={(e) => {
                                  const newSets = [...logSets]
                                  newSets[index].reps = e.target.value ? parseInt(e.target.value) || 0 : undefined
                                  setLogSets(newSets)
                                }}
                                className="h-8 text-sm"
                              />
                            </div>
                          )}
                          {selectedWorkout.trackingFields.weight && (
                            <div>
                              <label className="text-[10px] text-muted-foreground mb-1 block font-medium">Weight (lb)</label>
                              <Input
                                type="number"
                                placeholder="0"
                                value={set.weight !== undefined ? set.weight : ""}
                                onChange={(e) => {
                                  const newSets = [...logSets]
                                  newSets[index].weight = e.target.value ? parseFloat(e.target.value) || 0 : undefined
                                  setLogSets(newSets)
                                }}
                                className="h-8 text-sm"
                              />
                            </div>
                          )}
                        </div>

                        {(selectedWorkout.trackingFields.time || selectedWorkout.trackingFields.distance || selectedWorkout.trackingFields.rpe) && (
                          <div className="grid grid-cols-2 gap-2 pt-2 border-t">
                            {selectedWorkout.trackingFields.time && (
                              <div>
                                <label className="text-[10px] text-muted-foreground mb-1 block font-medium">Time</label>
                                <div className="grid grid-cols-2 gap-1.5">
                                  <div>
                                    <Input
                                      type="number"
                                      placeholder="0"
                                      min="0"
                                      value={set.timeMinutes !== undefined ? set.timeMinutes : ""}
                                      onChange={(e) => {
                                        const newSets = [...logSets]
                                        const minutes = e.target.value ? parseInt(e.target.value) || 0 : 0
                                        // If minutes is being cleared (empty), also clear seconds
                                        const seconds = e.target.value ? (newSets[index].timeSeconds !== undefined ? newSets[index].timeSeconds : 0) : 0
                                        newSets[index].timeMinutes = minutes
                                        newSets[index].timeSeconds = seconds
                                        newSets[index].time = minutesSecondsToSeconds(minutes, seconds)
                                        setLogSets(newSets)
                                      }}
                                      className="h-8 text-sm"
                                    />
                                    <label className="text-[9px] text-muted-foreground text-center block mt-0.5">min</label>
                                  </div>
                                  <div>
                                    <Input
                                      type="number"
                                      placeholder="0"
                                      min="0"
                                      max="59"
                                      value={set.timeSeconds !== undefined ? set.timeSeconds : ""}
                                      onChange={(e) => {
                                        const newSets = [...logSets]
                                        // If seconds is being cleared (empty), also clear minutes
                                        const minutes = e.target.value ? (newSets[index].timeMinutes !== undefined ? newSets[index].timeMinutes : 0) : 0
                                        const seconds = e.target.value ? Math.min(59, Math.max(0, parseInt(e.target.value) || 0)) : 0
                                        newSets[index].timeMinutes = minutes
                                        newSets[index].timeSeconds = seconds
                                        newSets[index].time = minutesSecondsToSeconds(minutes, seconds)
                                        setLogSets(newSets)
                                      }}
                                      className="h-8 text-sm"
                                    />
                                    <label className="text-[9px] text-muted-foreground text-center block mt-0.5">sec</label>
                                  </div>
                                </div>
                              </div>
                            )}
                            {selectedWorkout.trackingFields.distance && (
                              <div>
                                <label className="text-[10px] text-muted-foreground mb-1 block font-medium">Distance (mi)</label>
                                <Input
                                  type="number"
                                  placeholder="0"
                                  value={set.distance !== undefined ? set.distance : ""}
                                  onChange={(e) => {
                                    const newSets = [...logSets]
                                    newSets[index].distance = e.target.value ? parseFloat(e.target.value) || 0 : undefined
                                    setLogSets(newSets)
                                  }}
                                  className="h-8 text-sm"
                                />
                              </div>
                            )}
                            {selectedWorkout.trackingFields.rpe && (
                              <div className={selectedWorkout.trackingFields.time && selectedWorkout.trackingFields.distance ? "col-span-2" : ""}>
                                <label className="text-[10px] text-muted-foreground mb-1 block font-medium">RPE: {set.rpe || 5}/10</label>
                                <Slider
                                  value={[set.rpe || 5]}
                                  onValueChange={(value) => {
                                    const newSets = [...logSets]
                                    newSets[index].rpe = value[0]
                                    setLogSets(newSets)
                                  }}
                                  min={1}
                                  max={10}
                                  step={1}
                                  className="w-full"
                                />
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}
          </div>
        </main>

        {/* Footer */}
        <footer className="sticky bottom-24 bg-background border-t border-border px-6 py-4">
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              onClick={handleBackFromDetails}
              className="flex-1 h-11"
            >
              Cancel
            </Button>
            <Button 
              onClick={handleSaveLog}
              className="flex-1 h-11"
            >
              Save Log
            </Button>
          </div>
        </footer>

        <WorkoutChatbot />
        <BottomNav activeTab="workouts" onNavigate={onNavigate} hasPostedToday={hasPostedToday} onMobileCameraCapture={onMobileCameraCapture} />
      </div>
    )
  }

  // Category Detail Screen
  return (
    <div className="flex flex-col h-screen bg-background max-w-[390px] mx-auto pb-24 pt-3.5">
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
              onClick={handleShowCategoryHistory}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
              aria-label="Show workout history"
            >
              <History size={20} />
            </button>
            <button
              onClick={() => setAddWorkoutOpen(true)}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center text-accent hover:text-accent"
              aria-label="Add workout"
            >
              <Plus size={24} />
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2[&::-webkit-scrollbar]:hidden">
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
                onWorkoutClick={() => handleWorkoutClick(workout)}
                onEditWorkout={() => handleEditWorkout(workout)}
              />
            ))}
          </div>
        )}
      </main>

      <WorkoutChatbot />
      <BottomNav activeTab="workouts" onNavigate={onNavigate} />

      {/* Add Workout Dialog */}
      <Dialog open={addWorkoutOpen} onOpenChange={setAddWorkoutOpen}>
        <DialogContent 
          className="max-w-[calc(100%-2rem)] sm:max-w-md max-h-[90vh] overflow-y-auto"
          onOpenAutoFocus={(e) => e.preventDefault()}
        >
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

      {/* Edit Workout Dialog */}
      <Dialog
        open={editWorkoutOpen}
        onOpenChange={(open) => {
          setEditWorkoutOpen(open)
          if (!open) {
            setWorkoutToEdit(null)
            setEditWorkoutName("")
            setEditWorkoutNotes("")
            setEditWorkoutError("")
          }
        }}
      >
        <DialogContent className="max-w-[calc(100%-2rem)] sm:max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Workout</DialogTitle>
            <DialogDescription>Update workout name and notes</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Workout Name *</label>
              <Input
                placeholder="e.g., Bench Press"
                value={editWorkoutName}
                onChange={(e) => {
                  setEditWorkoutName(e.target.value)
                  setEditWorkoutError("")
                }}
                className="min-h-[44px]"
                aria-invalid={!!editWorkoutError}
              />
              {editWorkoutError && (
                <p className="text-xs text-destructive mt-1">{editWorkoutError}</p>
              )}
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Notes (optional)</label>
              <Textarea
                placeholder="Add any notes about this workout"
                value={editWorkoutNotes}
                onChange={(e) => setEditWorkoutNotes(e.target.value)}
                className="min-h-[100px]"
              />
            </div>
          </div>
          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button
              variant="destructive"
              onClick={() => {
                if (workoutToEdit) {
                  setWorkoutToDelete(workoutToEdit)
                  setEditWorkoutOpen(false)
                  setDeleteWorkoutDialogOpen(true)
                }
              }}
              className="w-full sm:w-auto"
            >
              Delete Workout
            </Button>
            <div className="flex gap-2 w-full sm:w-auto">
              <Button variant="outline" onClick={() => setEditWorkoutOpen(false)} className="flex-1">
                Cancel
              </Button>
              <Button onClick={handleUpdateWorkout} className="flex-1">
                Save
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Workout Confirmation Dialog */}
      <AlertDialog open={deleteWorkoutDialogOpen} onOpenChange={setDeleteWorkoutDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Workout?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{workoutToDelete?.name}"? This will permanently delete the workout and all of its logs. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setWorkoutToDelete(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteWorkout}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

    </div>
  )
}

