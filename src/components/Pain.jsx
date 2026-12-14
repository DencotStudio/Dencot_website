export default function Pain({ onBook }) {
  return (
    <section className="pain wrap-narrow" id="pain">
      <p className="pain-big fade-up">
        You’ve got a business to run, clients to serve, and content to create.
      </p>
      <p className="pain-small fade-up">
        The last thing you need is a website that’s costing you opportunities
        whilst your competitors are getting{' '}
        <span className="g-underline">found</span>, getting{' '}
        <span className="g-underline">seen</span>, and getting{' '}
        <span className="g-underline">booked</span>.
      </p>
      <button type="button" className="btn btn-solid fade-up" onClick={onBook}>
        <span>Let’s Fix That</span>
      </button>
    </section>
  )
}
