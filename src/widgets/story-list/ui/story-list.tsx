import { StoryCard, stories } from '@/entities/story'

export function StoryList() {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {stories.map((s) => (
        <li key={s.slug}>
          <StoryCard story={s} />
        </li>
      ))}
    </ul>
  )
}
