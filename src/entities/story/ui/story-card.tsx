import { Link } from 'react-router'
import type { Story } from '../model/stories'
import { StoryArt } from './story-art'
import './story-card.css'

export function StoryCard({ story }: { story: Story }) {
  const ready = story.status === 'ready'
  const body = (
    <>
      <StoryArt slug={story.slug} />
      <p className="story-status">{ready ? 'Читать →' : 'В работе'}</p>
      <h3 className="display">{story.title}</h3>
      <p className="story-question">{story.question}</p>
      <dl>
        <dt>Метод</dt>
        <dd>{story.frame}</dd>
        <dt>Данные</dt>
        <dd>
          {!ready && story.sourcesNote ? (
            <details>
              <summary>{story.data}</summary>
              <p>{story.sourcesNote}</p>
            </details>
          ) : (
            story.data
          )}
        </dd>
      </dl>
    </>
  )

  if (!ready) {
    return (
      <article className="story-card" data-topic={story.slug}>
        {body}
      </article>
    )
  }
  return (
    <Link to={`/${story.slug}`} className="story-card" data-topic={story.slug}>
      {body}
    </Link>
  )
}
