import { posts } from '../data/content'

export default function Blog() {
  return (
    <section className="blog wrap" id="blog">
      <h2 className="display reveal-lines">
        <span className="line">
          <span className="line-in">
            From our blog, tips & <span className="chrome">tricks</span>
          </span>
        </span>
      </h2>
      <div className="posts">
        {posts.map((post) => (
          <a className="post fade-up" href="#blog" key={post.title}>
            <div className="post-media">
              <img src={post.image} alt="" />
              <span className="post-tag">{post.tag}</span>
            </div>
            <h3>{post.title}</h3>
            <p>{post.excerpt}</p>
          </a>
        ))}
      </div>
    </section>
  )
}
