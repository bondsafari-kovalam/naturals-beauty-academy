import Link from 'next/link'
import { ArrowRight, GraduationCap } from 'lucide-react'
import type { StoryListing, StudentStory } from '../lib/student-stories'
import { StudentStoryCard } from './student-story-card'

// Two or more stories scroll right to left in a continuous loop (paused on hover or keyboard focus).
// Each group repeats the list until it is wide enough to fill the row, and a second, hidden copy of the
// group makes the loop seamless. The copies are inert, so keyboard users tab through each story once.
function StoriesMarquee({ stories }: { stories: StudentStory[] }) {
  const repeats = Math.ceil(4 / stories.length)
  const loop = Array.from({ length: repeats }, () => stories).flat()
  return <div className="stories-marquee" data-reveal role="region" aria-label="Student success stories">
    <div className="stories-track" style={{ animationDuration: `${loop.length * 7}s` }}>
      <div className="stories-group">
        {stories.map((story, i) => <StudentStoryCard key={story.id} story={story} priority={i < 3} marquee />)}
        {loop.slice(stories.length).map((story, i) => <div className="stories-repeat" aria-hidden="true" inert key={`r-${i}`}><StudentStoryCard story={story} marquee /></div>)}
      </div>
      <div className="stories-group" aria-hidden="true" inert>
        {loop.map((story, i) => <StudentStoryCard key={`c-${i}`} story={story} marquee />)}
      </div>
    </div>
  </div>
}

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
        ? stories.length > 1
          ? <StoriesMarquee stories={stories} />
          : <div className="story-grid">{stories.map((story) => <StudentStoryCard key={story.id} story={story} priority />)}</div>
        : <div className="videos-empty" data-reveal>
            <span className="benefit-icon"><GraduationCap /></span>
            <h3>{error ? 'Our success stories are taking a moment to load.' : 'Success stories are on their way.'}</h3>
            <p>{error ? 'Please refresh the page in a little while. Meanwhile, our student videos are below.' : 'We are gathering the career journeys of our graduates. Talk to us to hear where our students work today.'}</p>
            <Link href="/contact" className="button button-dark">Talk to our team <ArrowRight /></Link>
          </div>}
    </div>
  </section>
}
