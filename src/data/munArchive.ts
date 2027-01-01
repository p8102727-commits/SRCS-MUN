export type CommitteeId = 'unw' | 'unsc' | 'jpc' | 'ip';

export type CommitteeFilter = 'all' | CommitteeId;

export type ArchiveDocumentKind = 'notice' | 'pass' | 'certificate';

export interface NoticeAsset {
  kind: 'notice';
  id: 'announcement-notice';
  title: string;
  subtitle: string;
  previewSrc: string;
  downloadSrc: string;
  downloadFilename: string;
  dimensions: string;
  fileType: string;
  downloadable: true;
  shareable: true;
}

export interface CommitteeInfo {
  id: CommitteeId;
  shortName: string;
  fullName: string;
  strength: string;
  agenda: string;
  executiveBoard: Array<{ role: string; name: string }>;
  passTitle: string;
  accentLabel: string;
}

export interface PassPair {
  kind: 'pass';
  id: string;
  committeeId: CommitteeId;
  title: string;
  passType: string;
  strength: string;
  frontPageNumber: number;
  backPageNumber: number;
  frontApiPath: string;
  backApiPath: string;
  frontAlt: string;
  backAlt: string;
  downloadable: false;
  shareable: false;
}

export type CertificateCategory = 'award' | 'participation';

export interface CertificateItem {
  kind: 'certificate';
  category: CertificateCategory;
  id: string;
  committeeId: CommitteeId;
  pageNumber: number;
  award: string;
  committeeName: string;
  committeeShort: string;
  apiPath: string;
  alt: string;
  signatories: string;
  downloadable: false;
  shareable: false;
}

export const NOTICE_ASSET: NoticeAsset = {
  kind: 'notice',
  id: 'announcement-notice',
  title: 'Official Announcement Notice',
  subtitle: 'Intra-School Model United Nations · January 2027',
  previewSrc: '/api/documents/notice/preview',
  downloadSrc: '/api/documents/notice/download',
  downloadFilename: 'SRCS_MUN_2027_Announcement_Notice.png',
  dimensions: '3844 × 5439 px',
  fileType: 'PNG Image',
  downloadable: true,
  shareable: true,
};

export const COMMITTEE_FILTERS: Array<{ id: CommitteeFilter; label: string }> = [
  { id: 'all', label: 'All Committees' },
  { id: 'unw', label: 'UN Women' },
  { id: 'unsc', label: 'UNSC' },
  { id: 'jpc', label: 'JPC' },
  { id: 'ip', label: 'International Press' },
];

export const COMMITTEES: CommitteeInfo[] = [
  {
    id: 'unsc',
    shortName: 'UNSC',
    fullName: 'United Nations Security Council',
    strength: '24 Member States',
    agenda:
      'Weaponisation of Global Supply Chains and Threats to International Security',
    executiveBoard: [
      { role: 'Chairperson', name: 'Atharv Raj' },
      { role: 'Vice Chairperson', name: 'Suhasi Sri' },
    ],
    passTitle: 'Official Delegate Pass',
    accentLabel: 'Global Security',
  },
  {
    id: 'unw',
    shortName: 'UNW',
    fullName: 'United Nations Women',
    strength: '30 Member States',
    agenda:
      'Bridging Gender Gaps in Economic Opportunities and Financial Independence',
    executiveBoard: [
      { role: 'Chairperson', name: 'Shourya Shree' },
      { role: 'Vice Chairperson', name: 'Riya Bulbul' },
    ],
    passTitle: 'Official Delegate Pass',
    accentLabel: 'Gender Equality',
  },
  {
    id: 'jpc',
    shortName: 'JPC',
    fullName: 'Joint Parliamentary Committee',
    strength: '50 Members',
    agenda:
      'Evaluating the legislative roadmap for a nationwide Uniform Civil Code (UCC) under Article 44, balancing gender justice and personal laws',
    executiveBoard: [
      { role: 'Chairperson', name: 'Shourya Agarwal' },
      { role: 'Vice Chairperson', name: '(still waiting)' },
    ],
    passTitle: 'Official Member Pass',
    accentLabel: 'National Legislature',
  },
  {
    id: 'ip',
    shortName: 'IP',
    fullName: 'International Press',
    strength: '15 Members',
    agenda:
      'Media Coverage of All Three Committees through News, Interviews & Combined Photography and Videography',
    executiveBoard: [
      { role: 'Head Journalist', name: 'Shresth Sharma' },
      { role: 'Photography & Videography Head', name: 'Deelisha Khandelwal' },
    ],
    passTitle: 'Official Press Pass',
    accentLabel: 'Journalism & Visuals',
  },
];

export const PASS_PAIRS: PassPair[] = [
  {
    kind: 'pass',
    id: 'pass-unw',
    committeeId: 'unw',
    title: 'UN Women',
    passType: 'Official Delegate Pass',
    strength: '30 Member States',
    frontPageNumber: 1,
    backPageNumber: 2,
    frontApiPath: '/api/documents/protected/pass/1',
    backApiPath: '/api/documents/protected/pass/2',
    frontAlt: 'SRCS MUN 2027 UN Women official delegate pass front side',
    backAlt: 'SRCS MUN 2027 UN Women delegate credentials back side',
    downloadable: false,
    shareable: false,
  },
  {
    kind: 'pass',
    id: 'pass-unsc',
    committeeId: 'unsc',
    title: 'UN Security Council',
    passType: 'Official Delegate Pass',
    strength: '24 Member States',
    frontPageNumber: 3,
    backPageNumber: 4,
    frontApiPath: '/api/documents/protected/pass/3',
    backApiPath: '/api/documents/protected/pass/4',
    frontAlt: 'SRCS MUN 2027 UNSC official delegate pass front side',
    backAlt: 'SRCS MUN 2027 UNSC delegate credentials back side',
    downloadable: false,
    shareable: false,
  },
  {
    kind: 'pass',
    id: 'pass-jpc',
    committeeId: 'jpc',
    title: 'Joint Parliamentary Committee',
    passType: 'Official Member Pass',
    strength: '50 Members',
    frontPageNumber: 5,
    backPageNumber: 6,
    frontApiPath: '/api/documents/protected/pass/5',
    backApiPath: '/api/documents/protected/pass/6',
    frontAlt: 'SRCS MUN 2027 JPC official member pass front side',
    backAlt: 'SRCS MUN 2027 JPC member credentials back side',
    downloadable: false,
    shareable: false,
  },
  {
    kind: 'pass',
    id: 'pass-ip',
    committeeId: 'ip',
    title: 'International Press',
    passType: 'Official Press Pass',
    strength: '15 Members',
    frontPageNumber: 7,
    backPageNumber: 8,
    frontApiPath: '/api/documents/protected/pass/7',
    backApiPath: '/api/documents/protected/pass/8',
    frontAlt: 'SRCS MUN 2027 International Press official press pass front side',
    backAlt: 'SRCS MUN 2027 International Press credentials back side',
    downloadable: false,
    shareable: false,
  },
];

export const AWARD_CERTIFICATES: CertificateItem[] = [
  {
    kind: 'certificate',
    category: 'award',
    id: 'cert-01',
    committeeId: 'unw',
    pageNumber: 1,
    award: 'Best Delegate',
    committeeName: 'United Nations Women',
    committeeShort: 'UNW',
    apiPath: '/api/documents/protected/certificate/1',
    alt: 'UN Women Best Delegate certificate preview',
    signatories: 'Shourya Shree · Principal · Riya Bulbul',
    downloadable: false,
    shareable: false,
  },
  {
    kind: 'certificate',
    category: 'award',
    id: 'cert-02',
    committeeId: 'unw',
    pageNumber: 2,
    award: 'High Commodation',
    committeeName: 'United Nations Women',
    committeeShort: 'UNW',
    apiPath: '/api/documents/protected/certificate/2',
    alt: 'UN Women High Commodation certificate preview',
    signatories: 'Shourya Shree · Principal · Riya Bulbul',
    downloadable: false,
    shareable: false,
  },
  {
    kind: 'certificate',
    category: 'award',
    id: 'cert-03',
    committeeId: 'unw',
    pageNumber: 3,
    award: 'Special Mention',
    committeeName: 'United Nations Women',
    committeeShort: 'UNW',
    apiPath: '/api/documents/protected/certificate/3',
    alt: 'UN Women Special Mention certificate preview',
    signatories: 'Shourya Shree · Principal · Riya Bulbul',
    downloadable: false,
    shareable: false,
  },
  {
    kind: 'certificate',
    category: 'award',
    id: 'cert-04',
    committeeId: 'unsc',
    pageNumber: 4,
    award: 'Best Delegate',
    committeeName: 'United Nations Security Council',
    committeeShort: 'UNSC',
    apiPath: '/api/documents/protected/certificate/4',
    alt: 'UN Security Council Best Delegate certificate preview',
    signatories: 'Atharv Raj · Principal · Suhasi Sri',
    downloadable: false,
    shareable: false,
  },
  {
    kind: 'certificate',
    category: 'award',
    id: 'cert-05',
    committeeId: 'unsc',
    pageNumber: 5,
    award: 'High Commodation',
    committeeName: 'United Nations Security Council',
    committeeShort: 'UNSC',
    apiPath: '/api/documents/protected/certificate/5',
    alt: 'UN Security Council High Commodation certificate preview',
    signatories: 'Atharv Raj · Principal · Suhasi Sri',
    downloadable: false,
    shareable: false,
  },
  {
    kind: 'certificate',
    category: 'award',
    id: 'cert-06',
    committeeId: 'unsc',
    pageNumber: 6,
    award: 'Special Mention',
    committeeName: 'United Nations Security Council',
    committeeShort: 'UNSC',
    apiPath: '/api/documents/protected/certificate/6',
    alt: 'UN Security Council Special Mention certificate preview',
    signatories: 'Atharv Raj · Principal · Suhasi Sri',
    downloadable: false,
    shareable: false,
  },
  {
    kind: 'certificate',
    category: 'award',
    id: 'cert-07',
    committeeId: 'jpc',
    pageNumber: 7,
    award: 'Best Delegate',
    committeeName: 'Joint Parliamentary Committee',
    committeeShort: 'JPC',
    apiPath: '/api/documents/protected/certificate/7',
    alt: 'Joint Parliamentary Committee Best Delegate certificate preview',
    signatories: 'Shourya Agarwal · Principal · (still waiting)',
    downloadable: false,
    shareable: false,
  },
  {
    kind: 'certificate',
    category: 'award',
    id: 'cert-08',
    committeeId: 'jpc',
    pageNumber: 8,
    award: 'High Commodation',
    committeeName: 'Joint Parliamentary Committee',
    committeeShort: 'JPC',
    apiPath: '/api/documents/protected/certificate/8',
    alt: 'Joint Parliamentary Committee High Commodation certificate preview',
    signatories: 'Shourya Agarwal · Principal · (still waiting)',
    downloadable: false,
    shareable: false,
  },
  {
    kind: 'certificate',
    category: 'award',
    id: 'cert-09',
    committeeId: 'jpc',
    pageNumber: 9,
    award: 'Special Mention',
    committeeName: 'Joint Parliamentary Committee',
    committeeShort: 'JPC',
    apiPath: '/api/documents/protected/certificate/9',
    alt: 'Joint Parliamentary Committee Special Mention certificate preview',
    signatories: 'Shourya Agarwal · Principal · (still waiting)',
    downloadable: false,
    shareable: false,
  },
  {
    kind: 'certificate',
    category: 'award',
    id: 'cert-10',
    committeeId: 'ip',
    pageNumber: 10,
    award: 'Best Journalist',
    committeeName: 'International Press',
    committeeShort: 'IP',
    apiPath: '/api/documents/protected/certificate/10',
    alt: 'International Press Best Journalist certificate preview',
    signatories: 'Shresth Sharma · Principal · Deelisha Khandelwal',
    downloadable: false,
    shareable: false,
  },
  {
    kind: 'certificate',
    category: 'award',
    id: 'cert-11',
    committeeId: 'ip',
    pageNumber: 11,
    award: 'Best Photographer',
    committeeName: 'International Press',
    committeeShort: 'IP',
    apiPath: '/api/documents/protected/certificate/11',
    alt: 'International Press Best Photographer certificate preview',
    signatories: 'Shresth Sharma · Principal · Deelisha Khandelwal',
    downloadable: false,
    shareable: false,
  },
  {
    kind: 'certificate',
    category: 'award',
    id: 'cert-12',
    committeeId: 'ip',
    pageNumber: 12,
    award: 'High Commodation · Photography & Videography',
    committeeName: 'International Press',
    committeeShort: 'IP',
    apiPath: '/api/documents/protected/certificate/12',
    alt: 'International Press High Commodation Photography and Videography certificate preview',
    signatories: 'Shresth Sharma · Principal · Deelisha Khandelwal',
    downloadable: false,
    shareable: false,
  },
  {
    kind: 'certificate',
    category: 'award',
    id: 'cert-13',
    committeeId: 'ip',
    pageNumber: 13,
    award: 'High Commodation · Journalism',
    committeeName: 'International Press',
    committeeShort: 'IP',
    apiPath: '/api/documents/protected/certificate/13',
    alt: 'International Press High Commodation Journalism certificate preview',
    signatories: 'Shresth Sharma · Principal · Deelisha Khandelwal',
    downloadable: false,
    shareable: false,
  },
];

export const PARTICIPATION_CERTIFICATES: CertificateItem[] = [
  {
    kind: 'certificate',
    category: 'participation',
    id: 'cert-14',
    committeeId: 'unsc',
    pageNumber: 14,
    award: 'Certificate of Participation',
    committeeName: 'United Nations Security Council',
    committeeShort: 'UNSC',
    apiPath: '/api/documents/protected/certificate/14',
    alt: 'UN Security Council Certificate of Participation preview',
    signatories: 'Atharv Raj · Principal · Suhasi Sri',
    downloadable: false,
    shareable: false,
  },
  {
    kind: 'certificate',
    category: 'participation',
    id: 'cert-15',
    committeeId: 'unw',
    pageNumber: 15,
    award: 'Certificate of Participation',
    committeeName: 'United Nations Women',
    committeeShort: 'UNW',
    apiPath: '/api/documents/protected/certificate/15',
    alt: 'UN Women Certificate of Participation preview',
    signatories: 'Shourya Shree · Principal · Riya Bulbul',
    downloadable: false,
    shareable: false,
  },
  {
    kind: 'certificate',
    category: 'participation',
    id: 'cert-16',
    committeeId: 'jpc',
    pageNumber: 16,
    award: 'Certificate of Participation',
    committeeName: 'Joint Parliamentary Committee',
    committeeShort: 'JPC',
    apiPath: '/api/documents/protected/certificate/16',
    alt: 'Joint Parliamentary Committee Certificate of Participation preview',
    signatories: 'Shourya Agarwal · Principal · Pihu Singh',
    downloadable: false,
    shareable: false,
  },
  {
    kind: 'certificate',
    category: 'participation',
    id: 'cert-17',
    committeeId: 'ip',
    pageNumber: 17,
    award: 'Certificate of Participation',
    committeeName: 'International Press',
    committeeShort: 'IP',
    apiPath: '/api/documents/protected/certificate/17',
    alt: 'International Press Certificate of Participation preview',
    signatories: 'Shresth Sharma · Principal · Deelisha Khandelwal',
    downloadable: false,
    shareable: false,
  },
];

export const CERTIFICATES: CertificateItem[] = [
  ...AWARD_CERTIFICATES,
  ...PARTICIPATION_CERTIFICATES,
];

export const ARCHIVE_PDF_COUNTS = {
  awardCertificatePages: 13,
  participationCertificatePages: 4,
  certificatePages: 17,
  passPages: 8,
} as const;
