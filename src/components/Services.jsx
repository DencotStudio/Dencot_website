import { services } from '../data/content'

export default function Services() {
  const onMove = (e) => {
    const row = e.currentTarget
    const rect = row.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    row.style.setProperty('--mx', `${x}%`)
  }

  return (
    <section className="services wrap" id="services">
      <h2 className="display services-title reveal-lines">
        <span className="line">
          <span className="line-in">Creative services</span>
        </span>
        <span className="line">
          <span className="line-in">
            for brands that want to <span className="chrome">grow.</span>
          </span>
        </span>
      </h2>
      <p className="lede fade-up" style={{ maxWidth: 620, marginBottom: '5vh' }}>
        Plain language on what DENCOT does and what you receive. Reach out when
        you are ready to enquire. No package prices published here.
      </p>

      <div>
        {services.map((service) => (
          <a
            className="row"
            href="#contact"
            key={service.title}
            onMouseMove={onMove}
          >
            <h3>{service.title}</h3>
            <p>{service.body}</p>
            <span className="learn">Enquire →</span>
          </a>
        ))}
      </div>
    </section>
  )
}
