export interface FooterLink {
  label: string;
  href: string;
}

export interface FooterBlock {
  title: string;
  links: FooterLink[];
}

export interface FooterColumn {
  side: 'left' | 'right';
  blocks: FooterBlock[];
}

export const footerTitle = 'May beautiful things never be lost.';

export const footerColumns: FooterColumn[] = [
  {
    side: 'left',
    blocks: [
      {
        title: 'Studio',
        links: [
          { label: 'Home', href: '/' },
          { label: 'About', href: '/about' },
        ],
      },
    ],
  },
];

export const footerWordmark = 'inshō';
export const footerWordmarkSplit = 3;
export const footerCopyright = '© 2026 Insho Studio';

export const footerFigure = {
  base: '/images/home/footer/bride-arch',
  alt: 'A bride dancing beneath a flowered arch, her lace gown swirling out around her.',
  ratio: 1371 / 1500,
};
