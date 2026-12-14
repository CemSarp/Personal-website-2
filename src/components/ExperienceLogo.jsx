const logos = {
  'aselsan-image-processing': '/logos/aselsan.png',
  'ias-erp-consultancy': '/logos/ias.png',
  'bnt-pro-network-systems': '/logos/bnt-pro.png',
}

export default function ExperienceLogo({ id }) {
  const logo = logos[id]
  return logo && <img className="affiliation-logo" src={logo} alt="" width="128" height="58" />
}
