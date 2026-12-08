import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { getSupabaseEnv, isSupabaseConfigured } from './supabase/env'

// Career success stories from the admin panel (Student Stories section), table public.student_stories
// (supabase/migrations/016_student_stories.sql). Row Level Security only lets visitors read published stories.

export type StoryVideo = { id: string; isShort: boolean; embedUrl: string; thumbnail: string }

export type StudentStory = {
  id: string
  slug: string
  studentName: string
  studentPhoto: string
  courseCompleted: string | null
  graduationYear: number | null
  studentLocation: string | null
  companyName: string
  companyLogo: string | null
  companyPhoto: string | null
  jobPosition: string
  companyLocation: string
  companyWebsite: string | null
  companyInstagram: string | null
  /** The admin's title, or the student's name when none was given. */
  title: string
  shortDescription: string | null
  successStory: string | null
  testimonial: string | null
  /** Null when there is no link or it isn't a single YouTube video: the video section is then hidden. */
  video: StoryVideo | null
  isFeatured: boolean
  createdAt: string
  updatedAt: string
}

// ---------------------------------------------------------------------------
// YouTube links (keep in step with lib/student-stories.ts in the admin project).
// ---------------------------------------------------------------------------

const YOUTUBE_HOSTS = ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtu.be', 'www.youtube-nocookie.com', 'youtube-nocookie.com']
const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/

/** The video in a YouTube watch, youtu.be, Shorts, live or embed link; null for anything else. */
export function parseYouTubeUrl(value: string | null | undefined): StoryVideo | null {
  if (!value) return null
  let url: URL
  try { url = new URL(value.trim()) } catch { return null }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
  const host = url.hostname.toLowerCase()
  if (!YOUTUBE_HOSTS.includes(host)) return null
  const parts = url.pathname.split('/').filter(Boolean)
  let id: string | null = null
  let isShort = false
  if (host === 'youtu.be') id = parts[0] ?? null
  else if (parts[0] === 'watch') id = url.searchParams.get('v')
  else if (parts[0] === 'shorts') { id = parts[1] ?? null; isShort = true }
  else if (['embed', 'live', 'v'].includes(parts[0] ?? '')) id = parts[1] ?? null
  if (!id || !VIDEO_ID.test(id)) return null
  // youtube-nocookie: no YouTube cookies until the visitor plays the video.
  return { id, isShort, embedUrl: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0`, thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg` }
}

/** Plain-text story → paragraphs (a blank line starts a new paragraph). Rendered as text, never as HTML. */
export function storyParagraphs(value: string | null) {
  return (value ?? '').split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean)
}

// ---------------------------------------------------------------------------
// Supabase access
// ---------------------------------------------------------------------------

const text = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim() : null)
/** Only https links and site paths are used as links or images (the database enforces this too). */
const safeUrl = (value: unknown) => { const url = text(value); return url && /^(\/(?!\/)|https?:\/\/)/.test(url) ? url : null }

function toStory(row: Record<string, unknown>): StudentStory {
  const studentName = String(row.student_name)
  const year = Number(row.graduation_year)
  return {
    id: String(row.id),
    slug: String(row.slug),
    studentName,
    studentPhoto: safeUrl(row.student_photo) ?? '/placeholder-user.jpg',
    courseCompleted: text(row.course_completed),
    graduationYear: Number.isInteger(year) && year > 0 ? year : null,
    studentLocation: text(row.student_location),
    companyName: String(row.company_name),
    companyLogo: safeUrl(row.company_logo),
    companyPhoto: safeUrl(row.company_photo),
    jobPosition: String(row.job_position),
    companyLocation: String(row.company_location),
    companyWebsite: safeUrl(row.company_website),
    companyInstagram: safeUrl(row.company_instagram),
    title: text(row.story_title) ?? studentName,
    shortDescription: text(row.short_description),
    successStory: text(row.success_story),
    testimonial: text(row.testimonial),
    video: parseYouTubeUrl(text(row.video_url)),
    isFeatured: row.is_featured === true,
    createdAt: String(row.created_at),
    updatedAt: text(row.updated_at) ?? String(row.created_at),
  }
}

function client() {
  if (!isSupabaseConfigured) return null
  const { url, key } = getSupabaseEnv()
  // Public, cookie-free client: stories are the same for every visitor.
  return createSupabaseClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
}

// Only what visitors see; admin-only details (status, display order) are never selected.
const PUBLIC_COLUMNS = 'id, slug, student_name, student_photo, course_completed, graduation_year, student_location, company_name, company_logo, company_photo, job_position, company_location, company_website, company_instagram, story_title, short_description, success_story, testimonial, video_url, is_featured, created_at, updated_at'
const isMissingTable = (error: { code?: string } | null) => error?.code === 'PGRST205' || error?.code === '42P01'

export type StoryListing = { stories: StudentStory[]; error: boolean }

/**
 * Published stories: featured first, then the admin's display order, then newest. There is deliberately no
 * fallback content: with no published stories (or no database yet) the page shows its empty state.
 */
export async function getStudentStories(): Promise<StoryListing> {
  let supabase: ReturnType<typeof client>
  try { supabase = client() } catch { supabase = null }
  if (!supabase) return { stories: [], error: false }
  try {
    const { data, error } = await supabase.from('student_stories').select(PUBLIC_COLUMNS).eq('status', 'published')
      .order('is_featured', { ascending: false }).order('display_order', { ascending: true, nullsFirst: false }).order('created_at', { ascending: false })
    if (isMissingTable(error)) return { stories: [], error: false }
    if (error) throw error
    return { stories: (data ?? []).map((row) => toStory(row as Record<string, unknown>)), error: false }
  } catch (error) {
    console.warn('Student stories: could not load:', error instanceof Error ? error.message : error)
    return { stories: [], error: true }
  }
}

/** One published story by its page address, or null (drafts are never returned). */
export async function getStudentStory(slug: string): Promise<StudentStory | null> {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 120) return null
  let supabase: ReturnType<typeof client>
  try { supabase = client() } catch { supabase = null }
  if (!supabase) return null
  try {
    const { data, error } = await supabase.from('student_stories').select(PUBLIC_COLUMNS).eq('status', 'published').eq('slug', slug).maybeSingle()
    if (error) {
      if (!isMissingTable(error)) console.warn(`Student story ${slug}: could not load (Supabase ${error.code}: ${error.message})`)
      return null
    }
    return data ? toStory(data as Record<string, unknown>) : null
  } catch (error) {
    console.warn(`Student story ${slug}: could not load:`, error instanceof Error ? error.message : error)
    return null
  }
}

/** Other published stories to suggest under a story (featured and newest first). */
export async function getOtherStudentStories(slug: string, limit = 3): Promise<StudentStory[]> {
  const { stories } = await getStudentStories()
  return stories.filter((story) => story.slug !== slug).slice(0, limit)
}
