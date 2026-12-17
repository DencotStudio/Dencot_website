import WorkVortex from './WorkVortex'
import { catalogue } from '../data/catalogue'

export default function Work() {
  return (
    <section className="work" id="work">
      <WorkVortex />
      <ul className="sr-only">
        {catalogue.map((item) => (
          <li key={item.id}>
            {item.brand.trim()}: {item.title}. {item.caseText}
          </li>
        ))}
      </ul>
    </section>
  )
}
