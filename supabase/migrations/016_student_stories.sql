-- Student career success stories, managed from the admin panel (Student Stories section) and shown on the
-- website's Student Stories page (/videos) and on each story's own page (/student-stories/<slug>).
-- Requires 002_courses.sql (set_updated_at trigger function), 004_admin_auth.sql (public.is_admin())
-- and 005_course_images_storage.sql (photos and logos are uploaded to the course-images bucket).
-- Run once in Supabase: Dashboard → SQL Editor → New query → paste → Run.
-- Safe to re-run: creates objects only if missing; never drops tables or changes data.

create table if not exists public.student_stories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 120),

  -- Student
  student_name text not null check (char_length(btrim(student_name)) between 1 and 120),
  student_photo text not null check (student_photo ~ '^(/|https://)'),
  course_completed text check (course_completed is null or char_length(course_completed) <= 200),
  graduation_year integer check (graduation_year is null or graduation_year between 1990 and 2100),
  student_location text check (student_location is null or char_length(student_location) <= 120),

  -- Placement
  company_name text not null check (char_length(btrim(company_name)) between 1 and 160),
  company_logo text check (company_logo is null or company_logo ~ '^(/|https://)'),
  company_photo text check (company_photo is null or company_photo ~ '^(/|https://)'),
  job_position text not null check (char_length(btrim(job_position)) between 1 and 160),
  company_location text not null check (char_length(btrim(company_location)) between 1 and 160),
  company_website text check (company_website is null or (company_website ~ '^https?://' and char_length(company_website) <= 300)),
  company_instagram text check (company_instagram is null or (company_instagram ~ '^https://(www\.)?instagram\.com/' and char_length(company_instagram) <= 300)),

  -- Story
  story_title text check (story_title is null or char_length(story_title) <= 200),
  short_description text check (short_description is null or char_length(short_description) <= 400),
  success_story text check (success_story is null or char_length(success_story) <= 12000),
  testimonial text check (testimonial is null or char_length(testimonial) <= 2000),

  -- The YouTube link exactly as the admin entered it (watch, youtu.be, Shorts or embed link).
  -- The website works out the embeddable player address from it; videos are never uploaded here.
  video_url text check (video_url is null or (video_url ~ '^https://([a-z0-9-]+\.)?(youtube\.com|youtu\.be|youtube-nocookie\.com)/' and char_length(video_url) <= 300)),

  -- Publishing
  status text not null default 'draft' check (status in ('draft', 'published')),
  is_featured boolean not null default false,
  display_order integer check (display_order is null or display_order between 1 and 100000), -- empty = after the numbered stories
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists student_stories_listing_idx on public.student_stories (status, is_featured desc, display_order nulls last, created_at desc);

drop trigger if exists student_stories_set_updated_at on public.student_stories;
create trigger student_stories_set_updated_at
  before update on public.student_stories
  for each row execute function public.set_updated_at();

-- Visitors (publishable key) see published stories only; only admins can see drafts and add, edit or delete.
alter table public.student_stories enable row level security;

drop policy if exists "Public can view published student stories" on public.student_stories;
create policy "Public can view published student stories"
  on public.student_stories for select to anon, authenticated
  using (status = 'published');

drop policy if exists "Admins can manage student stories" on public.student_stories;
create policy "Admins can manage student stories"
  on public.student_stories for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

grant select on public.student_stories to anon, authenticated;
grant insert, update, delete on public.student_stories to authenticated;

notify pgrst, 'reload schema';
