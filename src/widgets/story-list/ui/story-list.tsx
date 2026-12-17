import { StoryCard, stories } from '@/entities/story'
import './story-list.css'

export function StoryList() {
  return (
    <ul className="story-list">
      {stories.map((s) => (
        <li key={s.slug}>
          <StoryCard story={s} />
        </li>
      ))}
    </ul>
  )
}
