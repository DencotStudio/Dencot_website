import { lanes } from '../data/content'

export default function Lanes() {
  return (
    <section className="lanes wrap" id="lanes">
      <div className="lanes-head">
        <h2 className="display reveal-lines">
          <span className="line">
            <span className="line-in">Pick your speed.</span>
          </span>
          <span className="line">
            <span className="line-in">
              Pick your <span className="chrome">depth.</span>
            </span>
          </span>
        </h2>
        <p className="lede fade-up">
          Both lanes are fully custom. Neither is templated. The only thing that
          changes is process and time investment.
        </p>
      </div>

      <div className="lanes-panel glass fade-up">
        <table className="lanes-table">
          <thead>
            <tr>
              <th aria-hidden="true" />
              {lanes.headers.map((lane) => (
                <th key={lane.name}>
                  <span className="lane-no">{lane.no}</span>
                  <div className="lane-name">{lane.name}</div>
                  <p className="lane-blurb">{lane.blurb}</p>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {lanes.rows.map((row) => (
              <tr key={row[0]}>
                <td>{row[0]}</td>
                <td>{row[1]}</td>
                <td>{row[2]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
