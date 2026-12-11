'use client'

import Image from 'next/image'
import { useState } from 'react'
import { Play } from 'lucide-react'
import type { StoryVideo as Video } from '../lib/student-stories'

// The success story video: a thumbnail first, and the YouTube player (youtube-nocookie) only once the visitor
// presses play, so the page stays fast and sets no YouTube cookies until then. Shorts keep their portrait shape.
export function StoryVideo({ video, title }: { video: Video; title: string }) {
  const [playing, setPlaying] = useState(false)
  return <div className={`story-video${video.isShort ? ' story-video--short' : ''}`}>
    <div className="video-frame">{playing
      ? <iframe src={video.embedUrl} title={title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
      : <button type="button" onClick={() => setPlaying(true)} aria-label={`Play video: ${title}`}><Image src={video.thumbnail} alt="" fill sizes={video.isShort ? '(max-width: 600px) 80vw, 360px' : '(max-width: 900px) 90vw, 760px'} />{video.isShort && <span className="video-short-badge">Short</span>}<span className="video-play"><Play /></span></button>}
    </div>
  </div>
}
