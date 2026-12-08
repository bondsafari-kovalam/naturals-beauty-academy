import Link from 'next/link'
import { ArrowRight, GraduationCap } from 'lucide-react'
import type { StoryListing } from '../lib/student-stories'
import { StudentStoryCard } from './student-story-card'

// Career success stories (managed in the admin panel) on the Student Stories page.
export function StudentStoriesSection({ listing }: { listing: StoryListing }) {
  const { stories, error } = listing
  return <section className="videos-section stories-section" id="success-stories" aria-labelledby="success-stories-heading">
    <div className="faculty-shell">
      <div className="faculty-heading">
        <p className="section-label">Career success stories</p>
        <h2 id="success-stories-heading">Where our students <em>are now.</em></h2>
        <p>Meet past students building their careers in salons and studios, and hear how their journey started at the academy.</p>
      </div>
      {stories.length > 0
        ? <div className="story-grid">{stories.map((story, index) => <StudentStoryCard key={story.id} story={story} priority={index < 2} />)}</div>
        : <div className="videos-empty" data-reveal>
            <span className="benefit-icon"><GraduationCap /></span>
            <h3>{error ? 'Our success stories are taking a moment to load.' : 'Success stories are on their way.'}</h3>
            <p>{error ? 'Please refresh the page in a little while. Meanwhile, our student videos are below.' : 'We are gathering the career journeys of our graduates. Talk to us to hear where our students work today.'}</p>
            <Link href="/contact" className="button button-dark">Talk to our team <ArrowRight /></Link>
          </div>}
    </div>
  </section>
}
