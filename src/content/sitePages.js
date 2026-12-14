import { profile } from './profile.js'

export const siteOrigin = 'https://cemsarptakim.com'
export const sitePages = {
  '/': {
    title: `${profile.name} · Portfolio`,
    description: 'Cem Sarp Takım is an MSc Artificial Intelligence student at the University of Edinburgh. Explore his machine learning, developer tooling, and software projects.',
  },
  '/projects': {
    title: `Projects · ${profile.name}`,
    description: 'Explore Cem Sarp Takım’s projects, including SemEval Task 5, ICF Control Center, Label & Co., and CarbonOpt AI.',
  },
  '/experience': {
    title: `Experience · ${profile.name}`,
    description: 'Read about Cem Sarp Takım’s internships in computer vision at ASELSAN, ERP development at IAS, and network systems at BNT PRO.',
  },
  '/about': {
    title: `About · ${profile.name}`,
    description: 'Learn about Cem Sarp Takım’s education at the University of Edinburgh and Sabancı University, technical skills, and public CV.',
  },
  '/contact': {
    title: `Contact · ${profile.name}`,
    description: 'Contact Cem Sarp Takım about collaborations or professional opportunities, and find his GitHub and LinkedIn profiles.',
  },
}
