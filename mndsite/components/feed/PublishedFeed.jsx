import { single } from '../useListingSearch'
import { useSiteSearch } from '../SiteSearch'
import Feed, { entryMediaType } from './Feed'
import { normalize_tags } from './card-meta.mjs'
import entries from '../../public/post-feed.json'
import siteConfig from '../../site.config'

const posts = entries.map(entry => {
  const tags = entry.facets?.find(facet => facet.name === 'tags')?.values || []
  const searchable = [
    entry.title, entry.summary, entry.body, entry.site,
    ...entry.facets.flatMap(facet => facet.values),
    ...entry.sources.flatMap(source => [source.title, source.publisher, source.url]),
  ].filter(Boolean).join('\n').toLowerCase()
  return { entry, tags, media: entryMediaType(entry), searchable }
})
const tags = [...new Set(posts.flatMap(post => post.tags))].sort()
const mediaTypes = [...new Set(posts.map(post => post.media))].sort()

export default function PublishedFeed() {
  const { query, text, update } = useSiteSearch()
  const tag = normalize_tags([single(query.tag)])[0] || ''
  const media = single(query.media)
  const oldest = query.sort === 'oldest'
  const term = text.trim().toLowerCase()
  const visible = posts.filter(post => (!tag || post.tags.includes(tag)) &&
    (!media || post.media === media) && (!term || post.searchable.includes(term)))
  if (oldest) visible.sort((a, b) => a.entry.date.localeCompare(b.entry.date))

  return <section className="published-feed" aria-label="Published posts">
    <div className="feed-controls" role="group" aria-label="Filter posts">
      {(tags.length > 0 || tag) && <select aria-label="Filter by tag" value={tag}
        onChange={event => update({ tag: event.target.value })}>
        <option value="">All tags</option>
        {tag && !tags.includes(tag) && <option value={tag}>{tag}</option>}
        {tags.map(value => <option key={value}>{value}</option>)}
      </select>}
      {(mediaTypes.length > 1 || media) && <select aria-label="Filter by media" value={media}
        onChange={event => update({ media: event.target.value })}>
        <option value="">All media</option>
        {media && !mediaTypes.includes(media) && <option value={media}>{media}</option>}
        {mediaTypes.map(value => <option key={value} value={value}>{value[0].toUpperCase() + value.slice(1)}</option>)}
      </select>}
      <select aria-label="Sort posts" value={oldest ? 'oldest' : ''}
        onChange={event => update({ sort: event.target.value })}>
        <option value="">Newest first</option><option value="oldest">Oldest first</option>
      </select>
      {(text || tag || media || oldest) && <button type="button" onClick={() =>
        update({ q: '', tag: '', media: '', sort: '' })}>Clear</button>}
      <span className="feed-count" role="status">{visible.length} {visible.length === 1 ? 'post' : 'posts'}</span>
    </div>
    {!visible.length && <p className="feed-empty">{posts.length ? 'No posts match these filters.' : 'No published posts yet.'}</p>}
    <Feed entries={visible.map(({ entry }) => entry)} defaultSource={siteConfig.title} linkCards />
  </section>
}
