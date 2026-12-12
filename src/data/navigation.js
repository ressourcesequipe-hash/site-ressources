// Menu du site : sert à l’en-tête et à la liste des pages du mode édition.
export const NAV = [
  {
    to: '/recyclerie-informatique/',
    label: 'Recyclerie Informatique',
    children: [
      { to: '/materiel-disponible/', label: 'Matériel disponible' },
      { to: '/recyclerie-informatique/comment-donner/', label: 'Comment donner ?' },
      { to: '/defi-collecte/', label: 'Bilan du challenge' },
      { to: '/recyclerie-informatique/materiel-accepte/', label: 'Matériel accepté' },
      { to: '/recyclerie-informatique/reconditionnement/', label: 'Reconditionnement' },
      { to: '/recyclerie-informatique/effacement-donnees/', label: 'Effacement des données' },
      { to: '/recyclerie-informatique/beneficiaires/', label: 'Bénéficiaires' },
    ],
  },
  {
    to: '/recyclerie-vegetale/',
    label: 'Recyclerie Végétale',
    children: [
      { to: '/recyclerie-vegetale/comment-donner/', label: 'Comment donner ?' },
      { to: '/recyclerie-vegetale/ce-que-nous-acceptons/', label: 'Ce que nous acceptons' },
      { to: '/recyclerie-vegetale/redistribution/', label: 'Redistribution' },
      { to: '/recyclerie-vegetale/partenaires-vegetaux/', label: 'Partenaires végétaux' },
    ],
  },
  {
    to: '/ateliers/',
    label: 'Ateliers',
    children: [
      { to: '/ateliers/numerique/', label: 'Ateliers numériques' },
      { to: '/ateliers/vegetal/', label: 'Ateliers végétaux' },
      { to: '/ateliers/collectivites/', label: 'Pour les collectivités' },
      { to: '/ateliers/entreprises/', label: 'Pour les entreprises (RSE)' },
      { to: '/ateliers/ecoles/', label: 'Pour les écoles' },
    ],
  },
  {
    to: '/association/',
    label: "L'Association",
    children: [
      { to: '/association/gouvernance/', label: 'Gouvernance' },
      { to: '/association/territoire/', label: 'Territoire' },
      { to: '/association/partenaires/', label: 'Partenaires' },
      { to: '/association/actualites/', label: 'Actualités' },
      { to: '/association/nous-rejoindre/', label: 'Nous rejoindre' },
      { to: '/association/presse/', label: 'Espace presse' },
    ],
  },
  {
    to: '/soutenir/',
    label: 'Soutenir',
    children: [
      { to: '/soutenir/tombola/', label: 'Tombola' },
      { to: '/soutenir/benevole/', label: 'Devenir bénévole' },
      { to: '/soutenir/mecene/', label: 'Mécénat' },
      { to: '/soutenir/don/', label: 'Faire un don' },
    ],
  },
]
