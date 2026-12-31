
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { CURRENT_USER, DEFAULT_NOTIFICATION_SETTINGS } from '@/data/mock-data'
import type {
  ActionItem,
  ActivityPoint,
  AppNotification,
  ChatMessage,
  ChatSession,
  CreateMeetingInput,
  DashboardStats,
  FinalizeLiveMeetingInput,
  Meeting,
  NotificationSettings,
  UploadInput,
  UploadProgress,
  UserPreferences,
  UserProfile,
} from '@/data/types'
import * as api from '@/services/meetmind-api'

interface MeetMindStore {
  profile: UserProfile
  isSignedIn: boolean
  preferences: UserPreferences
  notificationSettings: NotificationSettings

  meetings: Meeting[]
  tasks: ActionItem[]
  stats: DashboardStats | null
  activity: ActivityPoint[]
  notifications: AppNotification[]
  sessions: ChatSession[]
  activeSessionId: string | null
  activeSession: ChatSession | null
  isResponding: boolean
  chatError: string | null

  isLoadingMeetings: boolean
  isLoadingTasks: boolean
  isLoadingSessions: boolean
  meetingsError: string | null
  tasksError: string | null

  pendingTaskCount: number
  overdueTaskCount: number
  unreadCount: number

  refreshMeetings: () => Promise<void>
  refreshMeeting: (id: string) => Promise<Meeting | null>
  refreshTasks: () => Promise<void>
  toggleTask: (id: string, completed: boolean) => Promise<void>
  createMeeting: (input: CreateMeetingInput) => Promise<Meeting>
  resolveRoom: (code: string) => Promise<Meeting | null>
  finalizeLiveMeeting: (input: FinalizeLiveMeetingInput) => Promise<Meeting>
  uploadRecording: (
    input: UploadInput,
    onProgress: (progress: UploadProgress) => void,
  ) => Promise<Meeting>

  markNotificationRead: (id: string) => Promise<void>
  markAllNotificationsRead: () => Promise<void>

  startNewChat: () => Promise<ChatSession>
  selectChat: (id: string) => void
  removeChat: (id: string) => Promise<void>
  sendMessage: (question: string) => Promise<void>
  retryLastAnswer: () => Promise<void>
  clearChatError: () => void

  signIn: (email: string, password: string) => Promise<UserProfile>
  signUp: (name: string, email: string, password: string) => Promise<UserProfile>
  signOut: () => void
  updateProfile: (profile: UserProfile) => Promise<UserProfile>
  updatePreferences: (preferences: UserPreferences) => Promise<void>
  updateNotificationSettings: (settings: NotificationSettings) => Promise<void>
}

interface AuthResponse {
  success: boolean
  message: string
  token?: string
  user?: UserProfile
}

const MeetMindContext = createContext<MeetMindStore | null>(null)

export function MeetMindProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<UserProfile>(CURRENT_USER)
  const [isSignedIn, setIsSignedIn] = useState(false)
  const [preferences, setPreferences] = useState<UserPreferences>({
    accent: 'violet',
    reduceMotion: false,
    defaultView: 'grid',
  })
  const [notificationSettings, setNotificationSettings] =
    useState<NotificationSettings>(DEFAULT_NOTIFICATION_SETTINGS)

  const [meetings, setMeetings] = useState<Meeting[]>([])
  const [tasks, setTasks] = useState<ActionItem[]>([])
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [activity, setActivity] = useState<ActivityPoint[]>([])
  const [notifications, setNotifications] = useState<AppNotification[]>([])
  const [sessions, setSessions] = useState<ChatSession[]>([])
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null)
  const [isResponding, setIsResponding] = useState(false)
  const [chatError, setChatError] = useState<string | null>(null)

  const [isLoadingMeetings, setIsLoadingMeetings] = useState(true)
  const [isLoadingTasks, setIsLoadingTasks] = useState(true)
  const [isLoadingSessions, setIsLoadingSessions] = useState(true)
  const [meetingsError, setMeetingsError] = useState<string | null>(null)
  const [tasksError, setTasksError] = useState<string | null>(null)
  const activeSessionRef = useRef<string | null>(null)

  const loadMeetings = useCallback(async () => {
    setIsLoadingMeetings(true)
    setMeetingsError(null)

    try {
      const [nextMeetings, nextStats, nextActivity] = await Promise.all([
        api.listMeetings(),
        api.getDashboardStats(),
        api.getWeeklyActivity(),
      ])

      setMeetings(nextMeetings)
      setStats(nextStats)
      setActivity(nextActivity)
    } catch {
      setMeetingsError(
        'We couldn’t load your meetings. Check your connection and try again.',
      )
    } finally {
      setIsLoadingMeetings(false)
    }
  }, [])

  const loadTasks = useCallback(async () => {
    setIsLoadingTasks(true)
    setTasksError(null)

    try {
      setTasks(await api.listActionItems())
    } catch {
      setTasksError('We couldn’t load your action items. Please try again.')
    } finally {
      setIsLoadingTasks(false)
    }
  }, [])

  useEffect(() => {
    void loadMeetings()
    void loadTasks()

    void api.listNotifications().then(setNotifications)

    setIsLoadingSessions(true)

    api
      .listChatSessions()
      .then((loaded) => {
        setSessions(loaded)
        setActiveSessionId(null)
        activeSessionRef.current = null
      })
      .finally(() => setIsLoadingSessions(false))
  }, [loadMeetings, loadTasks])

  useEffect(() => {
    const root = document.documentElement
    root.dataset.accent = preferences.accent
    root.dataset.reduceMotion = preferences.reduceMotion ? 'true' : 'false'
  }, [preferences])

  const refreshStats = useCallback(async () => {
    setStats(await api.getDashboardStats())
  }, [])

  const refreshMeetings = useCallback(async () => {
    await loadMeetings()
  }, [loadMeetings])

  const refreshTasks = useCallback(async () => {
    await loadTasks()
  }, [loadTasks])

  const toggleTask = useCallback(
    async (id: string, completed: boolean) => {
      const previous = tasks

      setTasks((current) =>
        current.map((task) =>
          task.id === id ? { ...task, completed } : task,
        ),
      )

      try {
        const updated = await api.setActionItemCompleted(id, completed)

        setTasks((current) =>
          current.map((task) => (task.id === id ? updated : task)),
        )

        await refreshStats()
      } catch (error) {
        setTasks(previous)
        throw error
      }
    },
    [tasks, refreshStats],
  )

  const refreshMeeting = useCallback(
    async (id: string) => {
      const updated = await api.getMeeting(id)

      if (!updated) return null

      setMeetings((current) => {
        const exists = current.some((meeting) => meeting.id === updated.id)

        return exists
          ? current.map((meeting) =>
              meeting.id === updated.id ? updated : meeting,
            )
          : [updated, ...current]
      })

      if (updated.status === 'completed') {
        setTasks(await api.listActionItems())
        await refreshStats()
      }

      return updated
    },
    [refreshStats],
  )

  const createMeeting = useCallback(
    async (input: CreateMeetingInput) => {
      const meeting = await api.createMeeting(input)

      setMeetings(await api.listMeetings())
      await refreshStats()

      return meeting
    },
    [refreshStats],
  )

  const resolveRoom = useCallback(async (code: string) => {
    return api.findMeetingByRoomCode(code)
  }, [])

  const finalizeLiveMeeting = useCallback(
    async (input: FinalizeLiveMeetingInput) => {
      const meeting = await api.finalizeLiveMeeting(input)

      setMeetings(await api.listMeetings())
      setTasks(await api.listActionItems())
      setNotifications(await api.listNotifications())

      await refreshStats()

      return meeting
    },
    [refreshStats],
  )

  const uploadRecording = useCallback(
    async (
      input: UploadInput,
      onProgress: (progress: UploadProgress) => void,
    ) => {
      const meeting = await api.uploadMeeting(input, onProgress)

      const [nextMeetings, nextTasks] = await Promise.all([
        api.listMeetings(),
        api.listActionItems(),
      ])

      setMeetings(nextMeetings)
      setTasks(nextTasks)

      await refreshStats()
      setNotifications(await api.listNotifications())

      return meeting
    },
    [refreshStats],
  )

  const markNotificationRead = useCallback(async (id: string) => {
    setNotifications((current) =>
      current.map((item) =>
        item.id === id ? { ...item, read: true } : item,
      ),
    )

    await api.markNotificationRead(id)
  }, [])

  const markAllNotificationsRead = useCallback(async () => {
    setNotifications((current) =>
      current.map((item) => ({ ...item, read: true })),
    )

    await api.markAllNotificationsRead()
  }, [])

  const startNewChat = useCallback(async () => {
    const session = await api.createChatSession()

    setSessions((current) => [session, ...current])
    setActiveSessionId(session.id)
    activeSessionRef.current = session.id
    setChatError(null)

    return session
  }, [])

  const selectChat = useCallback((id: string) => {
    setActiveSessionId(id)
    activeSessionRef.current = id
    setChatError(null)
  }, [])

  const removeChat = useCallback(async (id: string) => {
    await api.deleteChatSession(id)

    setSessions((current) => {
      const remaining = current.filter((session) => session.id !== id)

      if (activeSessionRef.current === id) {
        const next = remaining[0]?.id ?? null
        setActiveSessionId(next)
        activeSessionRef.current = next
      }

      return remaining
    })
  }, [])

  const appendMessage = useCallback(
    (sessionId: string, message: ChatMessage) => {
      setSessions((current) =>
        current.map((session) =>
          session.id === sessionId
            ? {
                ...session,
                title:
                  message.role === 'user' &&
                  session.messages.filter((item) => item.role === 'user')
                    .length === 0 &&
                  message.content
                    ? message.content.slice(0, 48)
                    : session.title,
                updatedAt: message.createdAt,
                messages: [...session.messages, message],
              }
            : session,
        ),
      )
    },
    [],
  )

  const sendMessage = useCallback(
    async (question: string) => {
      const trimmed = question.trim()

      if (!trimmed || isResponding) return

      let sessionId = activeSessionRef.current

      if (!sessionId) {
        const session = await startNewChat()
        sessionId = session.id
      }

      const targetSessionId = sessionId

      setChatError(null)

      const userMessage: ChatMessage = {
        id: `msg-${Math.random().toString(36).slice(2, 9)}`,
        role: 'user',
        content: trimmed,
        createdAt: new Date().toISOString(),
      }

      appendMessage(targetSessionId, userMessage)
      await api.saveChatMessage(targetSessionId, userMessage)

      setIsResponding(true)

      try {
        const reply = await api.askAssistant(trimmed)

        const assistantMessage: ChatMessage = {
          id: `msg-${Math.random().toString(36).slice(2, 9)}`,
          role: 'assistant',
          blocks: reply.blocks,
          sources: reply.sources,
          followUps: reply.followUps,
          createdAt: new Date().toISOString(),
        }

        appendMessage(targetSessionId, assistantMessage)
        await api.saveChatMessage(targetSessionId, assistantMessage)
      } catch (error) {
        setChatError(
          error instanceof Error
            ? error.message
            : 'MeetMind could not answer that question. Try again.',
        )
      } finally {
        setIsResponding(false)
      }
    },
    [appendMessage, isResponding, startNewChat],
  )

  const retryLastAnswer = useCallback(async () => {
    if (isResponding) return

    const session = sessions.find(
      (item) => item.id === activeSessionRef.current,
    )

    const lastUserMessage = [...(session?.messages ?? [])]
      .reverse()
      .find((message) => message.role === 'user')

    if (!session || !lastUserMessage?.content) return

    setChatError(null)
    setIsResponding(true)

    try {
      const reply = await api.askAssistant(lastUserMessage.content)

      const assistantMessage: ChatMessage = {
        id: `msg-${Math.random().toString(36).slice(2, 9)}`,
        role: 'assistant',
        blocks: reply.blocks,
        sources: reply.sources,
        followUps: reply.followUps,
        createdAt: new Date().toISOString(),
      }

      appendMessage(session.id, assistantMessage)
      await api.saveChatMessage(session.id, assistantMessage)
    } catch (error) {
      setChatError(
        error instanceof Error
          ? error.message
          : 'MeetMind could not answer that question. Try again.',
      )
    } finally {
      setIsResponding(false)
    }
  }, [appendMessage, isResponding, sessions])

  // REAL BACKEND AUTHENTICATION

  const signIn = useCallback(
    async (email: string, password: string) => {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/auth/login`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ email, password }),
        },
      )

      const data: AuthResponse = await response.json()

      if (!response.ok || !data.success || !data.user || !data.token) {
        throw new Error(data.message || 'Unable to sign in.')
      }

      localStorage.setItem('meetmind_token', data.token)

      setProfile(data.user)
      setIsSignedIn(true)

      return data.user
    },
    [],
  )

  const signUp = useCallback(
    async (name: string, email: string, password: string) => {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/auth/register`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ name, email, password }),
        },
      )

      const data: AuthResponse = await response.json()

      if (!response.ok || !data.success || !data.user || !data.token) {
        throw new Error(data.message || 'Unable to create your account.')
      }

      localStorage.setItem('meetmind_token', data.token)

      setProfile(data.user)
      setIsSignedIn(true)

      return data.user
    },
    [],
  )

  const signOut = useCallback(() => {
    localStorage.removeItem('meetmind_token')
    setIsSignedIn(false)
  }, [])

  const updateProfile = useCallback(async (nextProfile: UserProfile) => {
    const saved = await api.updateProfile(nextProfile)
    setProfile(saved)
    return saved
  }, [])

  const updatePreferences = useCallback(async (next: UserPreferences) => {
    setPreferences(next)
    await api.updatePreferences(next)
  }, [])

  const updateNotificationSettings = useCallback(
    async (next: NotificationSettings) => {
      setNotificationSettings(next)
      await api.updateNotificationSettings(next)
    },
    [],
  )

  const activeSession = useMemo(
    () =>
      sessions.find((session) => session.id === activeSessionId) ?? null,
    [sessions, activeSessionId],
  )

  const pendingTaskCount = useMemo(
    () => tasks.filter((task) => !task.completed).length,
    [tasks],
  )

  const overdueTaskCount = useMemo(
    () =>
      tasks.filter(
        (task) =>
          !task.completed &&
          new Date(`${task.dueDate}T23:59:59`) < new Date(),
      ).length,
    [tasks],
  )

  const unreadCount = useMemo(
    () => notifications.filter((notification) => !notification.read).length,
    [notifications],
  )

  const value = useMemo<MeetMindStore>(
    () => ({
      profile,
      isSignedIn,
      preferences,
      notificationSettings,
      meetings,
      tasks,
      stats,
      activity,
      notifications,
      sessions,
      activeSessionId,
      activeSession,
      isResponding,
      chatError,
      isLoadingMeetings,
      isLoadingTasks,
      isLoadingSessions,
      meetingsError,
      tasksError,
      pendingTaskCount,
      overdueTaskCount,
      unreadCount,
      refreshMeetings,
      refreshMeeting,
      refreshTasks,
      toggleTask,
      createMeeting,
      resolveRoom,
      finalizeLiveMeeting,
      uploadRecording,
      markNotificationRead,
      markAllNotificationsRead,
      startNewChat,
      selectChat,
      removeChat,
      sendMessage,
      retryLastAnswer,
      clearChatError: () => setChatError(null),
      signIn,
      signUp,
      signOut,
      updateProfile,
      updatePreferences,
      updateNotificationSettings,
    }),
    [
      profile,
      isSignedIn,
      preferences,
      notificationSettings,
      meetings,
      tasks,
      stats,
      activity,
      notifications,
      sessions,
      activeSessionId,
      activeSession,
      isResponding,
      chatError,
      isLoadingMeetings,
      isLoadingTasks,
      isLoadingSessions,
      meetingsError,
      tasksError,
      pendingTaskCount,
      overdueTaskCount,
      unreadCount,
      refreshMeetings,
      refreshMeeting,
      refreshTasks,
      toggleTask,
      createMeeting,
      resolveRoom,
      finalizeLiveMeeting,
      uploadRecording,
      markNotificationRead,
      markAllNotificationsRead,
      startNewChat,
      selectChat,
      removeChat,
      sendMessage,
      retryLastAnswer,
      signIn,
      signUp,
      signOut,
      updateProfile,
      updatePreferences,
      updateNotificationSettings,
    ],
  )

  return (
    <MeetMindContext.Provider value={value}>
      {children}
    </MeetMindContext.Provider>
  )
}

export function useMeetMind() {
  const context = useContext(MeetMindContext)

  if (!context) {
    throw new Error('useMeetMind must be used inside a MeetMindProvider')
  }

  return context
}
