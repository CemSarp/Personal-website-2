export default function ProjectCover({ project }) {
  if (project.id === 'icf-control-center') {
    return (
      <div className="project-cover project-cover-icf">
        <img src="/projects/icf-control-center.jpg" width="940" height="587" decoding="async"
          alt="ICF Control Center screenshot showing GPU availability across cluster partitions" />
      </div>
    )
  }

  if (project.id === 'label-and-co') {
    return (
      <div className="project-cover project-cover-label">
        <img className="project-cover-image" src="/projects/label-operations-board.jpg" alt="" loading="lazy" decoding="async" />
        <p className="metadata">8, 12 or 20 rounds</p>
        <ul className="project-roles" aria-label="Player roles">
          {['Sales', 'Purchasing', 'Production', 'Logistics'].map((role) => <li key={role}>{role}</li>)}
        </ul>
      </div>
    )
  }

  if (project.id === 'semeval-task-5') {
    return (
      <div className="project-cover project-cover-semeval">
        <img className="project-cover-image" src="/projects/semeval-confusion-matrix.jpg" alt="" loading="lazy" decoding="async" />
        <div>
          <strong>0.761</strong>
          <p className="metadata">Official-test average</p>
          <p className="cover-note">Post-competition run</p>
        </div>
        <ul className="project-segments" aria-label="Narrative context used by QuadPool">
          {['Pre-context', 'Ambiguous sentence', 'Story ending'].map((part) => <li key={part}>{part}</li>)}
        </ul>
      </div>
    )
  }

  return null
}
