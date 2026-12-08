import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { cache } from 'react'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowRight, Briefcase, ExternalLink, GraduationCap, MapPin, Quote } from 'lucide-react'
import { ScrollRevealObserver } from '../../../components/scroll-reveal-observer'
import { SiteFooter } from '../../../components/site-footer'
import { SiteHeader } from '../../../components/site-header'
import { StoryVideo } from '../../../components/story-video'
import { StudentStoryCard, courseLine } from '../../../components/student-story-card'
import { canOptimize } from '../../../lib/images'
import { absoluteUrl, breadcrumbSchema, jsonLd, pageMetadata, siteUrl } from '../../../lib/seo'
import { getOtherStudentStories, getStudentStories, getStudentStory, storyParagraphs } from '../../../lib/student-stories'

// Re-check every 5 minutes; admin saves refresh it straight away through /api/revalidate.
export const revalidate = 300

const loadStory = cache(getStudentStory)

export async function generateStaticParams() {
  return (await getStudentStories()).stories.map((story) => ({ slug: story.slug }))
}

export async function generateMetadata({ params }: PageProps<'/student-stories/[slug]'>): Promise<Metadata> {
  const story = await loadStory((await params).slug)
  if (!story) return { title: 'Story not found | Naturals Beauty Academy', robots: { index: false } }
  return pageMetadata({
    title: `${story.title === story.studentName ? `${story.studentName}: ${story.jobPosition} at ${story.companyName}` : story.title} | Student Stories`,
    description: story.shortDescription ?? `${story.studentName}${story.courseCompleted ? `, ${story.courseCompleted} graduate of Naturals Beauty Academy Alappuzha,` : ' from Naturals Beauty Academy Alappuzha'} now works as ${story.jobPosition} at ${story.companyName}, ${story.companyLocation}.`,
    path: `/student-stories/${story.slug}`,
    image: story.companyPhoto ?? story.studentPhoto,
    imageAlt: `${story.studentName}, ${story.jobPosition} at ${story.companyName}`,
    type: 'article',
  })
}

export default async function StudentStoryPage({ params }: PageProps<'/student-stories/[slug]'>) {
  const { slug } = await params
  const story = await loadStory(slug)
  if (!story) notFound()
  const others = await getOtherStudentStories(story.slug)
  const course = courseLine(story)
  const paragraphs = storyParagraphs(story.successStory)
  const structuredData = {
    '@type': 'Article', headline: story.title, description: story.shortDescription ?? undefined,
    datePublished: story.createdAt, dateModified: story.updatedAt, mainEntityOfPage: `${siteUrl}/student-stories/${story.slug}`, image: absoluteUrl(story.studentPhoto),
    about: { '@type': 'Person', name: story.studentName, jobTitle: story.jobPosition, worksFor: { '@type': 'Organization', name: story.companyName, ...(story.companyWebsite && { url: story.companyWebsite }) } },
    publisher: { '@type': 'Organization', name: 'Naturals Beauty Academy', '@id': `${siteUrl}/#organization` },
    ...(story.video && { video: { '@type': 'VideoObject', name: `${story.studentName}'s success story`, embedUrl: story.video.embedUrl.split('?')[0], thumbnailUrl: story.video.thumbnail, uploadDate: story.createdAt, description: story.shortDescription ?? story.title } }),
  }

  return <><ScrollRevealObserver /><SiteHeader /><main className="story-page">
    <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(structuredData, breadcrumbSchema([['Home', '/'], ['Student Stories', '/videos'], [story.studentName, `/student-stories/${story.slug}`]]))} />

    <section className="academy-hero story-hero"><div className="academy-hero-inner">
      <nav className="blog-breadcrumb" aria-label="Breadcrumb"><ol><li><Link href="/">Home</Link></li><li><Link href="/videos">Student Stories</Link></li><li aria-current="page">{story.studentName}</li></ol></nav>
      <div className="story-hero-grid">
        <div className="story-hero-photo">
          <Image src={story.studentPhoto} alt={`${story.studentName}${course ? `, ${course}` : ''}`} fill loading="eager" fetchPriority="high" sizes="(max-width: 900px) 80vw, 420px" unoptimized={!canOptimize(story.studentPhoto)} />
          {story.isFeatured && <span className="story-badge">Featured story</span>}
        </div>
        <div className="academy-hero-copy">
          <p className="section-label">Student story{course ? ` · ${course}` : ''}</p>
          <h1>{story.title}</h1>
          {story.shortDescription && <p>{story.shortDescription}</p>}
          <dl className="story-facts">
            <div><dt><GraduationCap aria-hidden /> Student</dt><dd>{story.studentName}{story.studentLocation ? `, ${story.studentLocation}` : ''}</dd></div>
            <div><dt><Briefcase aria-hidden /> Now working as</dt><dd>{story.jobPosition} at {story.companyName}</dd></div>
            <div><dt><MapPin aria-hidden /> Location</dt><dd>{story.companyLocation}</dd></div>
          </dl>
        </div>
      </div>
    </div></section>

    <section className="story-placement-section" aria-labelledby="placement-heading"><div className={`story-placement-card${story.companyPhoto ? '' : ' story-placement-card--no-photo'}`} data-reveal>
      <div className="story-placement-copy">
        <p className="section-label">Placement</p>
        <div className="story-company">
          {story.companyLogo && <span className="story-company-logo"><Image src={story.companyLogo} alt={`${story.companyName} logo`} fill sizes="88px" unoptimized={!canOptimize(story.companyLogo)} /></span>}
          <div><h2 id="placement-heading">{story.companyName}</h2><p>{story.jobPosition} · {story.companyLocation}</p></div>
        </div>
        {(story.companyWebsite || story.companyInstagram) && <p className="story-company-links">
          {story.companyWebsite && <a href={story.companyWebsite} target="_blank" rel="noopener noreferrer nofollow">Website <ExternalLink aria-hidden /></a>}
          {story.companyInstagram && <a href={story.companyInstagram} target="_blank" rel="noopener noreferrer nofollow">Instagram <ExternalLink aria-hidden /></a>}
        </p>}
      </div>
      {story.companyPhoto && <div className="story-placement-photo"><Image src={story.companyPhoto} alt={`${story.companyName}${story.companyLocation ? `, ${story.companyLocation}` : ''}`} fill sizes="(max-width: 900px) 90vw, 600px" unoptimized={!canOptimize(story.companyPhoto)} /></div>}
    </div></section>

    {(paragraphs.length > 0 || story.testimonial) && <section className="story-journey" aria-labelledby="journey-heading">
      <p className="section-label">Career journey</p>
      <h2 id="journey-heading">{story.studentName.split(' ')[0]}&rsquo;s <em>story.</em></h2>
      {paragraphs.map((text, index) => <p key={index}>{text}</p>)}
      {story.testimonial && <figure className="story-testimonial"><Quote aria-hidden /><blockquote>{story.testimonial}</blockquote><figcaption>— {story.studentName}{course ? `, ${course}` : ''}</figcaption></figure>}
    </section>}

    {story.video && <section className="story-video-section" aria-labelledby="video-heading">
      <p className="section-label">Success story video</p>
      <h2 id="video-heading">Watch {story.studentName.split(' ')[0]}&rsquo;s <em>journey.</em></h2>
      <StoryVideo video={story.video} title={`${story.studentName}'s success story`} />
    </section>}

    <div className="story-back-row"><Link href="/videos#success-stories" className="inner-back blog-back"><ArrowLeft /> All student stories</Link></div>

    {others.length > 0 && <section className="videos-section videos-section--soft" aria-labelledby="more-stories-heading"><div className="faculty-shell">
      <div className="faculty-heading"><p className="section-label">Keep reading</p><h2 id="more-stories-heading">More success <em>stories.</em></h2></div>
      <div className="story-grid">{others.map((other) => <StudentStoryCard key={other.id} story={{ ...other, isFeatured: false }} />)}</div>
    </div></section>}

    <section className="academy-careers"><div className="academy-careers-icon"><GraduationCap /></div><div><p className="section-label">Your story starts here</p><h2>Begin your beauty <em>career.</em></h2><p>Explore our professional courses in hair, skin, makeup and nails, and talk to us about where they can take you.</p></div><Link href="/courses" className="button button-dark">Explore courses <ArrowRight /></Link></section>
  </main><SiteFooter /></>
}
