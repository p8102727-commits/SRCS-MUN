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
  frontSrc: string;
  backSrc: string;
  frontAlt: string;
  backAlt: string;
  downloadable: false;
}

export interface CertificateItem {
  kind: 'certificate';
  id: string;
  committeeId: CommitteeId;
  pageNumber: number;
  award: string;
  committeeName: string;
  committeeShort: string;
  previewSrc: string;
  alt: string;
  signatories: string;
  downloadable: false;
}

export const NOTICE_ASSET: NoticeAsset = {
  kind: 'notice',
  id: 'announcement-notice',
  title: 'Official Announcement Notice',
  subtitle: 'Intra-School Model United Nations · January 2027',
  previewSrc: '/assets/previews/notice-preview.jpg',
  downloadSrc: '/assets/aistudio/1798035459945_27df5904.png',
  downloadFilename: 'SRCS_MUN_2027_Announcement_Notice.png',
  dimensions: '3844 × 5439 px',
  fileType: 'PNG Image',
  downloadable: true,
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
    frontSrc: '/assets/previews/passes/page-01.jpg',
    backSrc: '/assets/previews/passes/page-02.jpg',
    frontAlt: 'SRCS MUN 2027 UN Women official delegate pass front side',
    backAlt: 'SRCS MUN 2027 UN Women delegate credentials back side',
    downloadable: false,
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
    frontSrc: '/assets/previews/passes/page-03.jpg',
    backSrc: '/assets/previews/passes/page-04.jpg',
    frontAlt: 'SRCS MUN 2027 UNSC official delegate pass front side',
    backAlt: 'SRCS MUN 2027 UNSC delegate credentials back side',
    downloadable: false,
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
    frontSrc: '/assets/previews/passes/page-05.jpg',
    backSrc: '/assets/previews/passes/page-06.jpg',
    frontAlt: 'SRCS MUN 2027 JPC official member pass front side',
    backAlt: 'SRCS MUN 2027 JPC member credentials back side',
    downloadable: false,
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
    frontSrc: '/assets/previews/passes/page-07.jpg',
    backSrc: '/assets/previews/passes/page-08.jpg',
    frontAlt: 'SRCS MUN 2027 International Press official press pass front side',
    backAlt: 'SRCS MUN 2027 International Press credentials back side',
    downloadable: false,
  },
];

export const CERTIFICATES: CertificateItem[] = [
  {
    kind: 'certificate',
    id: 'cert-01',
    committeeId: 'unw',
    pageNumber: 1,
    award: 'Best Delegate',
    committeeName: 'United Nations Women',
    committeeShort: 'UNW',
    previewSrc: '/assets/previews/certificates/page-01.jpg',
    alt: 'UN Women Best Delegate certificate preview',
    signatories: 'Shourya Shree · Principal · Riya Bulbul',
    downloadable: false,
  },
  {
    kind: 'certificate',
    id: 'cert-02',
    committeeId: 'unw',
    pageNumber: 2,
    award: 'High Commodation',
    committeeName: 'United Nations Women',
    committeeShort: 'UNW',
    previewSrc: '/assets/previews/certificates/page-02.jpg',
    alt: 'UN Women High Commodation certificate preview',
    signatories: 'Shourya Shree · Principal · Riya Bulbul',
    downloadable: false,
  },
  {
    kind: 'certificate',
    id: 'cert-03',
    committeeId: 'unw',
    pageNumber: 3,
    award: 'Special Mention',
    committeeName: 'United Nations Women',
    committeeShort: 'UNW',
    previewSrc: '/assets/previews/certificates/page-03.jpg',
    alt: 'UN Women Special Mention certificate preview',
    signatories: 'Shourya Shree · Principal · Riya Bulbul',
    downloadable: false,
  },
  {
    kind: 'certificate',
    id: 'cert-04',
    committeeId: 'unsc',
    pageNumber: 4,
    award: 'Best Delegate',
    committeeName: 'United Nations Security Council',
    committeeShort: 'UNSC',
    previewSrc: '/assets/previews/certificates/page-04.jpg',
    alt: 'UN Security Council Best Delegate certificate preview',
    signatories: 'Atharv Raj · Principal · Suhasi Sri',
    downloadable: false,
  },
  {
    kind: 'certificate',
    id: 'cert-05',
    committeeId: 'unsc',
    pageNumber: 5,
    award: 'High Commodation',
    committeeName: 'United Nations Security Council',
    committeeShort: 'UNSC',
    previewSrc: '/assets/previews/certificates/page-05.jpg',
    alt: 'UN Security Council High Commodation certificate preview',
    signatories: 'Atharv Raj · Principal · Suhasi Sri',
    downloadable: false,
  },
  {
    kind: 'certificate',
    id: 'cert-06',
    committeeId: 'unsc',
    pageNumber: 6,
    award: 'Special Mention',
    committeeName: 'United Nations Security Council',
    committeeShort: 'UNSC',
    previewSrc: '/assets/previews/certificates/page-06.jpg',
    alt: 'UN Security Council Special Mention certificate preview',
    signatories: 'Atharv Raj · Principal · Suhasi Sri',
    downloadable: false,
  },
  {
    kind: 'certificate',
    id: 'cert-07',
    committeeId: 'jpc',
    pageNumber: 7,
    award: 'Best Delegate',
    committeeName: 'Joint Parliamentary Committee',
    committeeShort: 'JPC',
    previewSrc: '/assets/previews/certificates/page-07.jpg',
    alt: 'Joint Parliamentary Committee Best Delegate certificate preview',
    signatories: 'Shourya Agarwal · Principal · (still waiting)',
    downloadable: false,
  },
  {
    kind: 'certificate',
    id: 'cert-08',
    committeeId: 'jpc',
    pageNumber: 8,
    award: 'High Commodation',
    committeeName: 'Joint Parliamentary Committee',
    committeeShort: 'JPC',
    previewSrc: '/assets/previews/certificates/page-08.jpg',
    alt: 'Joint Parliamentary Committee High Commodation certificate preview',
    signatories: 'Shourya Agarwal · Principal · (still waiting)',
    downloadable: false,
  },
  {
    kind: 'certificate',
    id: 'cert-09',
    committeeId: 'jpc',
    pageNumber: 9,
    award: 'Special Mention',
    committeeName: 'Joint Parliamentary Committee',
    committeeShort: 'JPC',
    previewSrc: '/assets/previews/certificates/page-09.jpg',
    alt: 'Joint Parliamentary Committee Special Mention certificate preview',
    signatories: 'Shourya Agarwal · Principal · (still waiting)',
    downloadable: false,
  },
  {
    kind: 'certificate',
    id: 'cert-10',
    committeeId: 'ip',
    pageNumber: 10,
    award: 'Best Journalist',
    committeeName: 'International Press',
    committeeShort: 'IP',
    previewSrc: '/assets/previews/certificates/page-10.jpg',
    alt: 'International Press Best Journalist certificate preview',
    signatories: 'Shresth Sharma · Principal · Deelisha Khandelwal',
    downloadable: false,
  },
  {
    kind: 'certificate',
    id: 'cert-11',
    committeeId: 'ip',
    pageNumber: 11,
    award: 'Best Photographer',
    committeeName: 'International Press',
    committeeShort: 'IP',
    previewSrc: '/assets/previews/certificates/page-11.jpg',
    alt: 'International Press Best Photographer certificate preview',
    signatories: 'Shresth Sharma · Principal · Deelisha Khandelwal',
    downloadable: false,
  },
  {
    kind: 'certificate',
    id: 'cert-12',
    committeeId: 'ip',
    pageNumber: 12,
    award: 'High Commodation · Photography & Videography',
    committeeName: 'International Press',
    committeeShort: 'IP',
    previewSrc: '/assets/previews/certificates/page-12.jpg',
    alt: 'International Press High Commodation Photography and Videography certificate preview',
    signatories: 'Shresth Sharma · Principal · Deelisha Khandelwal',
    downloadable: false,
  },
  {
    kind: 'certificate',
    id: 'cert-13',
    committeeId: 'ip',
    pageNumber: 13,
    award: 'High Commodation · Journalism',
    committeeName: 'International Press',
    committeeShort: 'IP',
    previewSrc: '/assets/previews/certificates/page-13.jpg',
    alt: 'International Press High Commodation Journalism certificate preview',
    signatories: 'Shresth Sharma · Principal · Deelisha Khandelwal',
    downloadable: false,
  },
];

export const ARCHIVE_PDF_COUNTS = {
  certificatePages: 13,
  passPages: 8,
} as const;
