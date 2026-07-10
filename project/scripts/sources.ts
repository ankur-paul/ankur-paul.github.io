// Official pages for each scheme, read by scripts/extract.ts (PLAN.md §7).
// HTML pages that hold the scheme's details in the fetched HTML, or PDFs of the scheme rules.
// Not myscheme.gov.in: it renders with JavaScript, so a plain fetch gets no text from it.
// Not pmkisan.gov.in: its certificate chain is incomplete, so fetches fail.
// Prefer Punjab's own pages, then the central ministry's; another state's copy only as a last resort.
import type { SchemeCategory } from "../lib/schema/scheme";

export type Source = { slug: string; category: SchemeCategory; urls: string[] };

const PUNJAB_WELFARE_PDF = "https://welfare.punjab.gov.in/Static/PDF";
const MINORITY_AFFAIRS_PDF = "https://www.minorityaffairs.gov.in/WriteReadData/RTF1984";
const DOSJE = "https://www.dosje.gov.in/schemes-and-services";
const SSWCD = "https://sswcd.punjab.gov.in/en";
const WB_SCHOLARSHIPS = "https://banglaruchchashiksha.wb.gov.in/scholarship_schemes";

export const sources: Source[] = [
  // Education (12)
  {
    slug: "post-matric-scholarship-sc",
    category: "education",
    urls: [
      `${PUNJAB_WELFARE_PDF}/ScSchemes/POST_MATRIC_SCHOLARSHIP_TO_SCHEDULED_CASTE_STUDENTS.pdf`,
      `${DOSJE}/post-matric-scholarship-for-sc-students/`,
    ],
  },
  {
    slug: "post-matric-scholarship-obc",
    category: "education",
    urls: [
      `${PUNJAB_WELFARE_PDF}/BCSchemes/PostMatric%20ScholarshipForOBC.pdf`,
      `${DOSJE}/pm-young-achievers-scholarship-award-scheme-for-vibrant-india-for-obcs-and-others-pm-yasasvi/`,
    ],
  },
  {
    slug: "pre-matric-scholarship-sc",
    category: "education",
    urls: [
      `${PUNJAB_WELFARE_PDF}/ScSchemes/SCHEME_OF_PRE-MATRIC_SCHOLARSHIP_FOR_SCHEDULED_CASTE_STUDENTS_STUDYING_IN_CLASSES_IX___X_(w.e.f._1-7-2012).pdf`,
      `${DOSJE}/pre-matric-scholarships-scheme-for-scheduled-castes-others/`,
    ],
  },
  {
    slug: "central-sector-scholarship-college-students",
    category: "education",
    urls: [
      "https://Scholarships.Gov.In/public/schemeGuidelines/FAQ_DOHE_CSSS.pdf",
      WB_SCHOLARSHIPS,
      "https://dip.goa.gov.in/central-sector-scheme-of-scholarship-for-college-and-university-students/",
    ],
  },
  {
    slug: "pm-yasasvi",
    category: "education",
    urls: [`${DOSJE}/pm-young-achievers-scholarship-award-scheme-for-vibrant-india-for-obcs-and-others-pm-yasasvi/`],
  },
  {
    slug: "pre-matric-scholarship-minorities",
    category: "education",
    urls: [`${PUNJAB_WELFARE_PDF}/PDF/PreMatric.pdf`, `${MINORITY_AFFAIRS_PDF}/1675947946.pdf`],
  },
  {
    slug: "post-matric-scholarship-minorities",
    category: "education",
    urls: [`${PUNJAB_WELFARE_PDF}/PDF/PostMatric.pdf`, `${MINORITY_AFFAIRS_PDF}/1671710006.pdf`],
  },
  {
    slug: "merit-cum-means-scholarship-minorities",
    category: "education",
    urls: [`${PUNJAB_WELFARE_PDF}/PDF/Meritcummeans.pdf`, `${MINORITY_AFFAIRS_PDF}/1671710015.pdf`],
  },
  {
    slug: "punjab-waqf-board-scholarships",
    category: "education",
    urls: ["https://waqf.punjab.gov.in/users/scholarships"],
  },
  {
    slug: "aicte-pragati-scholarship",
    category: "education",
    urls: ["https://aicte.gov.in/sites/default/files/Pragati%20Scheme%20Guidelines.pdf", "https://dte.uk.gov.in/?p=6944"],
  },
  {
    slug: "aicte-saksham-scholarship",
    category: "education",
    urls: ["https://aicte.gov.in/sites/default/files/Saksham%20Scheme%20Guidelines.pdf", "https://dte.uk.gov.in/?p=6946"],
  },
  {
    slug: "mai-bhago-vidya-scheme",
    category: "education",
    urls: [`${SSWCD}/node/5578`],
  },

  // Pension (8)
  {
    slug: "punjab-old-age-pension",
    category: "pension",
    urls: [
      `${SSWCD}/old-age-pension-0`,
      `${SSWCD}/social-security/pensionsfinancial-assistance`,
      "https://punjab.gov.in/wp-content/uploads/2025/09/Old-Age-Pension-Scheme.pdf",
    ],
  },
  {
    slug: "punjab-widow-destitute-women-pension",
    category: "pension",
    urls: [
      `${SSWCD}/financial-assistance-to-widows-and-destitute-women-1`,
      `${SSWCD}/social-security/pensionsfinancial-assistance`,
      "https://punjab.gov.in/wp-content/uploads/2025/09/Widow-Destitute-pension-scheme.pdf",
    ],
  },
  {
    slug: "punjab-dependent-children-assistance",
    category: "pension",
    urls: [`${SSWCD}/financial-assistance-to-dependent-children-0`, `${SSWCD}/social-security/pensionsfinancial-assistance`],
  },
  {
    slug: "punjab-disability-pension",
    category: "pension",
    urls: [
      `${SSWCD}/financial-assistance-to-persons-with-disabilities-0`,
      `${SSWCD}/social-security/pensionsfinancial-assistance`,
    ],
  },
  {
    slug: "ignoaps",
    category: "pension",
    urls: [
      `${SSWCD}/indira-gandhi-national-old-age-pension-schemes-ignoaps-0`,
      "https://nsap.dord.gov.in/circular.do?method=aboutus",
      "https://nsap.dord.gov.in/circular.do?method=faq",
    ],
  },
  {
    slug: "pm-shram-yogi-maandhan",
    category: "pension",
    urls: [
      "https://maandhan.in/show_content.php?lang=1&level=1&ls_id=28&lid=28&page=6",
      "https://maandhan.in/show_content.php?lang=1&level=1&ls_id=79&lid=63&page=74",
    ],
  },
  {
    slug: "atal-pension-yojana",
    category: "pension",
    urls: [
      "https://pfrda.org.in/en/web/pfrda/schemes/atal-pension-yojana-apy",
      "https://pfrda.org.in/web/pfrda/w/faqs/atal-pension-yojana",
    ],
  },
  {
    slug: "pm-kisan-maandhan",
    category: "pension",
    urls: ["https://pib.gov.in/PressReleaseIframePage.aspx?PRID=2053142"],
  },

  // Agriculture (10)
  {
    slug: "pm-kisan",
    category: "agriculture",
    urls: [
      "https://pib.gov.in/PressReleaseIframePage.aspx?PRID=2146932",
      "https://pib.gov.in/PressNoteDetails.aspx?NoteId=153249&ModuleId=3",
    ],
  },
  {
    slug: "pmfby",
    category: "agriculture",
    urls: [
      "https://pib.gov.in/PressNoteDetails.aspx?NoteId=159760&ModuleId=3",
      "https://pib.gov.in/PressReleaseIframePage.aspx?PRID=2237736",
    ],
  },
  {
    slug: "kisan-credit-card",
    category: "agriculture",
    urls: [
      "https://pib.gov.in/FactsheetDetails.aspx?Id=148600",
      "https://financialservices.gov.in/agriculture-credit",
      "https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=13270",
    ],
  },
  {
    slug: "soil-health-card",
    category: "agriculture",
    urls: [
      "https://pib.gov.in/FactsheetDetails.aspx?Id=148602",
      "https://pib.gov.in/PressReleaseIframePage.aspx?PRID=2104403",
      "https://agri.punjab.gov.in/dept/inputs",
    ],
  },
  {
    slug: "pm-kusum",
    category: "agriculture",
    urls: ["https://www.peda.gov.in/pm-kusum.php"],
  },
  {
    slug: "punjab-crop-residue-management",
    category: "agriculture",
    urls: [
      "https://agri.punjab.gov.in/dept/engineering",
      "https://farmech.dac.gov.in/Content/New_Folder/Revised_CRM_Guidelines_2026.pdf",
    ],
  },
  {
    slug: "punjab-micro-irrigation",
    category: "agriculture",
    urls: ["https://tupkasinchayee.punjab.gov.in/aboutus", "https://tupkasinchayee.punjab.gov.in/home/instructions"],
  },
  {
    slug: "punjab-dsr-incentive",
    category: "agriculture",
    urls: [
      "https://agri.punjab.gov.in/dept/inputs",
      "https://tarntaran.nic.in/farmers-who-do-direct-sowing-of-paddy-will-get-the-benefit-of-rs-1500-per-acre-subsidy-from-the-punjab-government-dr-harpal-singh-pannu-farmers-to-give-preference-to-direct-sowing-of-paddy-chief-ag/",
    ],
  },
  {
    slug: "smam",
    category: "agriculture",
    urls: [
      "https://farmech.dac.gov.in/Home/OverviewHome",
      "https://farmech.dac.gov.in/Home/Faq",
      "https://agrimachinery.nic.in/Index/Index",
    ],
  },
  {
    slug: "agriculture-infrastructure-fund",
    category: "agriculture",
    urls: [
      "https://agriinfra.dac.gov.in/Home/MainFeatures",
      "https://agriinfra.dac.gov.in/Home/FAQs",
      "https://agriinfra.dac.gov.in/Home/CheckList",
    ],
  },
];
