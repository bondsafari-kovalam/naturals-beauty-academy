import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, Briefcase, MapPin, PlayCircle } from 'lucide-react'
import { canOptimize } from '../lib/images'
import type { StudentStory } from '../lib/student-stories'

/** "Diploma in Makeup · Class of 2024" (either part may be missing). */
export function courseLine(story: Pick<StudentStory, 'courseCompleted' | 'graduationYear'>) {
  return [story.courseCompleted, story.graduationYear && `Class of ${story.graduationYear}`].filter(Boolean).join(' · ')
}

// One success story on the Student Stories page. Featured stories use the wide layout (photo beside the text),
// except in the scrolling row (marquee), where every card has the same width and the row reveals as a whole.
export function StudentStoryCard({ story, priority = false, marquee = false }: { story: StudentStory; priority?: boolean; marquee?: boolean }) {
  const href = `/student-stories/${story.slug}`
  const course = courseLine(story)
  const wide = story.isFeatured && !marquee
  return <article className={`story-card${wide ? ' story-card--featured' : ''}`} data-reveal={marquee ? undefined : true}>
    <Link href={href} className="story-card-image" tabIndex={-1} aria-hidden>
      <Image src={story.studentPhoto} alt="" fill loading={priority ? 'eager' : 'lazy'} sizes={wide ? '(max-width: 900px) 90vw, 480px' : '(max-width: 600px) 90vw, (max-width: 900px) 45vw, 380px'} unoptimized={!canOptimize(story.studentPhoto)} />
      {story.isFeatured && <span className="story-badge">Featured story</span>}
      {story.video && <span className="story-video-tag"><PlayCircle aria-hidden /> Video</span>}
    </Link>
    <div className="story-card-body">
      {course && <p className="card-tag">{course}</p>}
      <h3><Link href={href}>{story.studentName}</Link></h3>
      <p className="story-placement"><Briefcase aria-hidden /><span><strong>{story.jobPosition}</strong> at <strong>{story.companyName}</strong></span></p>
      <p className="story-location"><MapPin aria-hidden /><span>{story.companyLocation}</span></p>
      {story.shortDescription && <p className="story-summary">{story.shortDescription}</p>}
      <Link href={href} className="text-link story-card-action">View story<span className="sr-only">: {story.studentName}</span> <ArrowRight /></Link>
    </div>
  </article>
}
