// Official pages for each scheme, read by scripts/extract.ts (PLAN.md §7).
// HTML pages that hold the scheme's details in the fetched HTML, or PDFs of the scheme rules.
// Not myscheme.gov.in: it renders with JavaScript, so a plain fetch gets no text from it.
// Not pmkisan.gov.in: its certificate chain is incomplete, so fetches fail.
// Also JavaScript-only or failing as of Nov 2026: education.gov.in, dst.gov.in, mohfw.gov.in, nha.gov.in,
// msde.gov.in, pmsuryaghar.gov.in, online-inspire.gov.in, mudra.org.in, nsiindia.gov.in, wcd.gov.in.
// Prefer Punjab's own pages, then the central ministry's; another state's copy only as a last resort.
import type { SchemeCategory } from "../lib/schema/scheme";

export type Source = { slug: string; category: SchemeCategory; urls: string[] };

const PUNJAB_WELFARE_PDF = "https://welfare.punjab.gov.in/Static/PDF";
const MINORITY_AFFAIRS_PDF = "https://www.minorityaffairs.gov.in/WriteReadData/RTF1984";
const DOSJE = "https://www.dosje.gov.in/schemes-and-services";
const DOSJE_PDF = "https://durwo6bhtjtqt.cloudfront.net/wp-content/uploads"; // DoSJE's own CDN for guideline PDFs
const SSWCD = "https://sswcd.punjab.gov.in/en";
const IPR = "https://ipr.punjab.gov.in/en/press-releases/hq-press-releases";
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

  // Education (6 more)
  {
    slug: "nmmss",
    category: "education",
    urls: [
      "https://pib.gov.in/PressReleaseIframePage.aspx?PRID=2317657",
      "https://Scholarships.Gov.In/public/schemeGuidelines/NMMSS_FAQ.pdf",
    ],
  },
  {
    slug: "top-class-education-sc",
    category: "education",
    urls: [
      `${DOSJE}/central-sector-scholarship-of-top-class-education-for-sc-students/`,
      "https://scholarships.gov.in/public/schemeGuidelines/Top_Class_Education_Scheme_2018_FAQ.pdf",
    ],
  },
  {
    slug: "national-overseas-scholarship-sc",
    category: "education",
    urls: [
      "https://www.dosje.gov.in/organisation/national-overseas-scholarship/",
      `${DOSJE_PDF}/2026/10/NOS-Scheme-guidelines-2026-27-Eng.pdf`,
      `${DOSJE_PDF}/2026/11/FAQs-under-NOS.pdf`,
    ],
  },
  {
    slug: "free-coaching-sc-obc",
    category: "education",
    urls: [
      `${DOSJE}/free-coaching-for-scs-obcs-and-beneficiaries-of-pm-cares-children-scheme/`,
      `${DOSJE_PDF}/2025/11/85741739961005.pdf`,
    ],
  },
  {
    slug: "scholarship-students-with-disabilities",
    category: "education",
    urls: [
      "https://cdnbbsr.s3waas.gov.in/s3e58aea67b01fa747687f038dfde066f6/uploads/2023/10/202310171227608451.pdf",
      "https://cdnbbsr.s3waas.gov.in/s3e58aea67b01fa747687f038dfde066f6/uploads/2025/09/202509111852335844.pdf",
      "https://Scholarships.Gov.In/public/schemeGuidelines/DEPDFAQ.pdf",
    ],
  },
  {
    slug: "pm-vidyalaxmi",
    category: "education",
    urls: [
      "https://pib.gov.in/PressReleaseIframePage.aspx?PRID=2071134",
      "https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/jul/doc2026729936401.pdf",
    ],
  },

  // Women and child (8)
  {
    slug: "ashirwad-scheme",
    category: "women_child",
    urls: ["https://ashirwad.punjab.gov.in/ashirwad/Public/pdf/ShagunSchemePdf.pdf", "https://ashirwad.punjab.gov.in/ashirwad/"],
  },
  {
    slug: "sukanya-samriddhi",
    category: "women_child",
    urls: [
      "https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/jan/doc2026121762801.pdf",
      "https://pib.gov.in/PressReleaseIframePage.aspx?PRID=2094807",
    ],
  },
  {
    slug: "pm-matru-vandana-yojana",
    category: "women_child",
    urls: [
      `${IPR}/matru-vandana-yojana/`,
      "https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/aug/doc2025825619601.pdf",
      "https://pmmvy.wcd.gov.in/Content/assets/PDF/MissionShaktiGuidelines.pdf",
    ],
  },
  {
    slug: "janani-suraksha-yojana",
    category: "women_child",
    urls: [
      "https://nhm.gov.in/index1.php?lang=1&level=3&sublinkid=841&lid=309",
      "https://health.punjab.gov.in/sites/default/files/manual12_The%20manner%20of%20execution%20of%20subsidy%20programmes%2Cincluding%20the%20amounts%20allocated%20and%20the%20d.pdf",
    ],
  },
  {
    slug: "punjab-mawan-dheeyan-satkar-yojana",
    category: "women_child",
    urls: [
      `${IPR}/cm-bhagwant-singh-mann-led-punjab-cabinet-clears-mukh-mantri-mawan-dheeyan-satkar-yojna-over-97-women-to-receive-10001500-monthly/`,
      `${IPR}/over-3722-crore-directly-transferred-to-women-beneficiaries-under-mukh-mantri-mawan-dheeyan-satkar-yojna-through-dbt-dr-baljit-kaur/`,
      `${IPR}/bhagwant-mann-govts-mawan-dheeyan-satkar-yojana-empowers-women-even-beyond-100-years-of-age/`,
    ],
  },
  {
    slug: "mission-vatsalya-sponsorship",
    category: "women_child",
    urls: [
      `${SSWCD}/node/5667`,
      "https://missionvatsalya.wcd.gov.in/public/pdf/children-related-law/vatsalyaguideline.pdf",
    ],
  },
  {
    slug: "anganwadi-supplementary-nutrition",
    category: "women_child",
    urls: [
      `${SSWCD}/wcd/integrated-child-development-services-scheme`,
      "https://pib.gov.in/PressReleaseIframePage.aspx?PRID=1847548",
    ],
  },
  {
    slug: "punjab-free-bus-travel-women",
    category: "women_child",
    urls: ["https://punjabroadways.punjab.gov.in/en/concessional-services/", `${IPR}/free-bus-travel-facility-for-women/`],
  },

  // Housing, food and utilities (8)
  {
    slug: "pmay-gramin",
    category: "housing_food",
    urls: [
      "https://pmayg.dord.gov.in/netiayHome/about.aspx",
      "https://pmayg.dord.gov.in/netiayHome/questions.html",
      "https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/sep/doc2025924644801.pdf",
    ],
  },
  {
    slug: "pmay-urban",
    category: "housing_food",
    urls: [
      "https://static.pib.gov.in/WriteReadData/specificdocs/documents/2024/aug/doc2024810372701.pdf",
      "https://pmaymis.gov.in/PMAYMIS2_2024/PmayFAQ.aspx",
      "https://pmaymis.gov.in/PMAYMIS2_2024/Operational-Guidelines-of-PMAY-U-2.pdf",
    ],
  },
  {
    slug: "punjab-nfsa-ration",
    category: "housing_food",
    urls: [
      "https://dbt.punjab.gov.in/page/pagescheme/?sid=OA==",
      `${IPR}/cm-bhagwant-singh-mann-launches-smart-ration-card-scheme-to-benefit-10-lakh-beneficiaries/`,
      `${IPR}/punjab-cabinet-led-by-cm-bhagwant-singh-mann-clears-landmark-punjab-govt-food-programme-to-provide-wheat-sugar-oil-salt-to-40-lakh-nfsa-families/`,
    ],
  },
  {
    slug: "pm-ujjwala",
    category: "housing_food",
    urls: [
      "https://pmuy.gov.in/about.html",
      "https://pmuy.gov.in/faq.html",
      "https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/aug/doc202588603301.pdf",
    ],
  },
  {
    slug: "punjab-free-electricity",
    category: "housing_food",
    // PSPCL Commercial Circular 06/2025; the 300-unit rule is in Annexure-VIII (scanned).
    urls: ["https://docs.pspcl.in/docs/cecommercial2520250329183150228.pdf"],
  },
  {
    slug: "pm-surya-ghar",
    category: "housing_food",
    urls: [
      "https://static.pib.gov.in/WriteReadData/specificdocs/documents/2024/aug/doc2024812373601.pdf",
      "https://distribution.pspcl.in/returns/module.php?to=PSPCLRoofTopSolar",
    ],
  },
  {
    slug: "sbm-gramin-toilet",
    category: "housing_food",
    urls: ["https://swachhbharatmission.ddws.gov.in/faq", "https://pib.gov.in/FactsheetDetails.aspx?Id=148579"],
  },
  {
    slug: "pm-poshan-mid-day-meal",
    category: "housing_food",
    urls: [
      "https://pib.gov.in/PressReleaseIframePage.aspx?PRID=2120666",
      "https://ssapunjab.org/mdm/",
      "https://download.ssapunjab.org/sub/instructions/2026/February/Instructions%20regarding%20the%20Weekly%20Menu%20of%20Mid%20Day%20Meal%20under%20PM%20Poshan%20Scheme%20(MDM).pdf",
    ],
  },

  // Health (6)
  {
    slug: "ayushman-bharat-pm-jay",
    category: "health",
    urls: [
      "https://sha.punjab.gov.in/shapunjab/about-us.php",
      "https://static.pib.gov.in/WriteReadData/specificdocs/documents/2024/sep/doc2024923400001.pdf",
      "https://pib.gov.in/PressReleaseIframePage.aspx?PRID=2116209",
    ],
  },
  {
    slug: "punjab-mukh-mantri-sehat-yojana",
    category: "health",
    urls: ["https://sha.punjab.gov.in/", "https://sha.punjab.gov.in/shapunjab/about-us.php"],
  },
  {
    slug: "ayushman-vay-vandana",
    category: "health",
    urls: [
      "https://pib.gov.in/PressReleaseIframePage.aspx?PRID=2053881",
      "https://pib.gov.in/PressReleaseIframePage.aspx?PRID=2082288",
      "https://static.pib.gov.in/WriteReadData/specificdocs/documents/2024/nov/doc20241118436001.pdf",
    ],
  },
  {
    slug: "punjab-cancer-raahat-kosh",
    category: "health",
    urls: ["https://mmpcrk.gov.in/", "https://mmpcrk.gov.in/SOPs.pdf"],
  },
  {
    slug: "nikshay-poshan-yojana",
    category: "health",
    urls: [
      "https://pib.gov.in/PressReleaseIframePage.aspx?PRID=2062928",
      "https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/mar/doc2026324833001.pdf",
      "https://tbcindia.mohfw.gov.in/wp-content/uploads/2023/05/6851513623Nutrition-support-DBT-Scheme-details.pdf",
    ],
  },
  {
    slug: "rashtriya-arogya-nidhi",
    category: "health",
    urls: [
      "https://pib.gov.in/PressReleaseIframePage.aspx?PRID=1941461",
      "https://aiimsbhubaneswar.nic.in/schemes/umbrella-scheme-rashtriya-arogya-nidhi-ran/",
    ],
  },

  // Jobs, skills and loans (10)
  {
    slug: "pm-mudra",
    category: "jobs_loans",
    urls: [
      "https://www.pib.gov.in/PressReleaseIframePage.aspx?PRID=2069170",
      "https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/apr/doc202648842601.pdf",
    ],
  },
  {
    slug: "pmegp",
    category: "jobs_loans",
    urls: [
      "https://www.pib.gov.in/FactsheetDetails.aspx?Id=149117",
      "https://dkvib.delhi.gov.in/sites/default/files/2022-11/salient-features-of-revised-ppmegp.pdf",
    ],
  },
  {
    slug: "pm-svanidhi",
    category: "jobs_loans",
    urls: [
      "https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/dec/doc20251220739401.pdf",
      "https://pmsvanidhi.mohua.gov.in/Home/PreApplication",
      "https://www.pmindia.gov.in/en/news_updates/cabinet-approves-restructuring-extension-of-lending-period-beyond-31-12-2024-of-pm-street-vendors-atmanirbhar-nidhi-pm-svanidhi-scheme/",
    ],
  },
  {
    slug: "pm-vishwakarma",
    category: "jobs_loans",
    urls: [
      "https://pmvishwakarma.gov.in/",
      "https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/sep/doc2025916638501.pdf",
    ],
  },
  {
    slug: "stand-up-india",
    category: "jobs_loans",
    urls: [
      "https://www.pmindia.gov.in/en/news_updates/cabinet-approves-continuation-of-stand-up-india-scheme/",
      "https://financialservices.gov.in/index.php/stand-india-scheme-supi",
      "https://static.pib.gov.in/WriteReadData/specificdocs/documents/2023/apr/doc202345178201.pdf",
    ],
  },
  {
    slug: "pmkvy",
    category: "jobs_loans",
    urls: [
      "https://www.psscive.ac.in/storage/uploads/documents/1700810327_OM%20dated%2022.11.2023%20+%20PMKVY%204.0%20guidelines.pdf",
      "https://www.pib.gov.in/PressReleasePage.aspx?PRID=2291102",
    ],
  },
  {
    // MGNREGA's successor (VB-G RAM G Act, 2025); Punjab's scheme started 1 July 2026.
    slug: "vb-g-ram-g",
    category: "jobs_loans",
    urls: [
      "https://rdp.punjab.gov.in/en/our-scheme-list/mgnregs/",
      "https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/may/doc2026511867701.pdf",
      "https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/may/doc2026511867601.pdf",
    ],
  },
  {
    slug: "punjab-ghar-ghar-rozgar",
    category: "jobs_loans",
    urls: [
      "https://amritsar.nic.in/district-bureau-of-employment-enterprises/",
      "https://cdn.s3waas.gov.in/s320f07591c6fcb220ffe637cda29bb3f6/uploads/2022/09/2022090121.pdf",
      "https://kapurthala.gov.in/employment-news/",
    ],
  },
  {
    slug: "punjab-sc-finance-corporation-loans",
    category: "jobs_loans",
    urls: [
      "https://pbscfc.punjab.gov.in/content/direct-lending-scheme",
      "https://pbscfc.punjab.gov.in/content/schemes-in-collaboration-with-nsfdc",
      "https://pbscfc.punjab.gov.in/faqs",
    ],
  },
  {
    slug: "punjab-backfinco-loans",
    category: "jobs_loans",
    urls: [
      "https://backfinco.punjab.gov.in/?q=node/25",
      "https://backfinco.punjab.gov.in/?q=node/20",
      "https://backfinco.punjab.gov.in/?q=node/24",
    ],
  },
];
