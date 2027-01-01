/** Le personnage : dessin repris de l’artefact « Mon année 2027 » ; tenue, accessoires et décor suivent le niveau. */
import { LEVEL_NAMES } from './logic'

// Texte constant, sans aucune donnée saisie : il peut être inséré tel quel.
function draw(stage: number, name: string): string {
  const K="var(--vision-c1)",H="var(--vision-c2)",R=`var(--vision-jacket-${stage})`,W="var(--vision-c3)",B="var(--vision-c4)",S="var(--vision-c5)",G="var(--vision-c6)";
  const frog=(x1: number,y1: number,x2: number,y2: number,bx: number,by: number)=>`<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${W}" stroke-width="5.5" stroke-linecap="round"/><circle cx="${bx}" cy="${by}" r="4.6" fill="${S}" stroke="var(--vision-c7)" stroke-width="1"/>`;
  const star=(x: number,y: number,r: number)=>`<path d="M${x} ${y-r}l${r*.29} ${r*.62} ${r*.68} ${r*.09}-${r*.5} ${r*.47} ${r*.13} ${r*.68}-${r*.6}-${r*.33}-${r*.6} ${r*.33} ${r*.13}-${r*.68}-${r*.5}-${r*.47} ${r*.68}-${r*.09}z" fill="var(--vision-c8)"/>`;
  return `<svg viewBox="0 0 360 330" role="img" aria-label="Ton personnage : haut-de-forme noir et veste rouge à brandebourgs, ${name}">
  <defs><radialGradient id="spot" cx=".5" cy=".4" r=".75"><stop offset="0" stop-color="var(--vision-c9)"/><stop offset=".45" stop-color="var(--vision-c10)"/><stop offset="1" stop-color="var(--vision-c11)"/></radialGradient>
  <pattern id="net" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0h8M0 0v8" stroke="${B}" stroke-width="1.5"/></pattern></defs>
  <rect width="360" height="500" fill="url(#spot)"/>
  ${[0,1,2,3].map(i=>`<path d="M${i<2?i*30:300+(i-2)*30} 0q26 240 0 500h30q-26-260 0-500z" fill="var(--vision-c12)" opacity=".22"/>`).join("")}
  <path d="M0 0h360v16q-30 24-60 0-30 24-60 0-30 24-60 0-30 24-60 0-30 24-60 0-30 24-60 0z" fill="var(--vision-c13)" stroke="${G}" stroke-width="2"/>
  <ellipse cx="180" cy="478" rx="120" ry="16" fill="var(--vision-c12)" opacity=".4"/>
  ${stage>=1?`<path d="M120 0h40l-20 478H40zM200 0h40l80 478h-100z" fill="var(--vision-c14)" opacity=".06"/>`:""}
  <!-- jambes croisées -->
  <g><path d="M155 338C157 372 170 396 186 418l14 36 19-5-9-38c-3-30-5-52-4-73z" fill="${K}"/><path d="M155 338C157 372 170 396 186 418l14 36 19-5-9-38c-3-30-5-52-4-73z" fill="url(#net)"/>
  <path d="M192 342c3 30 0 52-9 74l-19 40 19 8 24-42c12-28 16-52 17-78z" fill="${K}"/><path d="M192 342c3 30 0 52-9 74l-19 40 19 8 24-42c12-28 16-52 17-78z" fill="url(#net)"/>
  <path d="M199 444l20-6 6 30q2 12-10 13l-6-1q-10-2-10-14z" fill="${B}"/><path d="M166 446l20 9-9 24q-6 9-24 6-11-4-4-12l12-9z" fill="${B}"/></g>
  <!-- short en simili cuir -->
  <path d="M145 260h71l13 92q-20 8-37-1l-7-24-9 21q-19 7-37-3z" fill="var(--vision-c15)"/><path d="M155 268q-7 36-5 70M213 272l9 66" stroke="var(--vision-c16)" stroke-width="3" fill="none" opacity=".6"/>
  ${[276,294,312].map(y=>`<circle cx="199" cy="${y}" r="4.2" fill="${G}" stroke="var(--vision-c17)"/>`).join("")}
  <!-- haut noir pailleté -->
  <path d="M157 156h50l14 106h-78z" fill="${B}"/><path d="M164 154l18 52 17-52z" fill="${K}"/><path d="M171 134h23v24q-11 12-23 0z" fill="${K}"/>
  ${[[158,218],[170,236],[196,226],[206,246],[184,254],[160,248],[190,212],[176,222]].map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="1" fill="var(--vision-c14)" opacity=".8"/>`).join("")}
  <path d="M170 160q12 12 25 0M168 164q14 28 29 1" fill="none" stroke="${G}" stroke-width="1.6"/>${[[175,177],[182,181],[190,178]].map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="2" fill="${G}"/>`).join("")}
  <!-- veste rouge -->
  <path d="M164 147c-22 4-37 12-44 24l-6 62 6 48 29-4-5-50 9-22 2 57 14 6-4-62z" fill="${R}"/>
  <path d="M200 145c28 2 48 14 54 34l28 70 10 46-31 9-15-49-10-17 5 46 3 45c-12-4-24-16-31-30l-18-62-1-49z" fill="${R}"/>
  <path d="M164 147l5 61 4 62M200 145l-6 45 1 49 18 62q12 24 31 28" fill="none" stroke="${W}" stroke-width="3.5"/>
  <path d="M122 168q14-12 32-15M204 150q24-3 40 14" stroke="${W}" stroke-width="5" fill="none" stroke-linecap="round"/>
  ${frog(207,192,188,208,212,188)+frog(220,215,194,235,226,211)+frog(233,240,204,262,239,236)+frog(242,265,216,286,248,261)+frog(249,290,229,307,255,286)}
  ${frog(128,197,160,200,128,197)+frog(127,221,161,226,127,221)+frog(128,245,163,252,128,245)}
  <!-- bras, manchettes, mains, verre -->
  ${[0,10,20].map(d=>`<path d="M${253+d*.3} ${274+d}l32-10M${119+d*-.1} ${271-d*1.2}l29-5" stroke="${W}" stroke-width="3.5"/>`).join("")}
  <ellipse cx="279" cy="307" rx="11" ry="14" fill="${K}" transform="rotate(-20 279 307)"/>
  <path d="M124 281h26q6 12 14 18l-4 9-26-4q-12-8-10-23z" fill="${K}"/>
  <path d="M140 282h32l-4 37q-12 6-24 0z" fill="var(--vision-c18)" opacity=".45" stroke="var(--vision-c19)" stroke-width="1.5"/><path d="M142 298h28l-2 20q-12 5-23 0z" fill="var(--vision-c20)"/><path d="M135 295q14-3 24 3" stroke="${K}" stroke-width="7" stroke-linecap="round" fill="none"/>
  <!-- tête penchée -->
  <g transform="rotate(-7 180 112)">
  <circle cx="213" cy="112" r="17" fill="${H}"/><path d="M146 90q-8 26 4 40l8-34zM206 86q20 20 6 50l-14-30z" fill="${H}"/>
  <path d="M150 92c0-22 14-30 31-30s31 8 31 30c0 30-18 52-31 52s-31-22-31-52z" fill="${K}"/>
  <path d="M150 96c2-20 14-28 34-28 14 0 24 6 28 22-18-8-28-14-34-18-4 12-14 20-28 24z" fill="${H}"/>
  <path d="M157 94q8-6 16-1M189 93q9-5 16 1" stroke="var(--vision-c21)" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  <path d="M159 104q7-7 14 0M190 104q7-7 14 0" stroke="var(--vision-c22)" stroke-width="2.8" fill="none" stroke-linecap="round"/>
  <path d="M181 104q-1 9-5 13 4 3 9 0" stroke="var(--vision-c23)" stroke-width="1.6" fill="none"/>
  <path d="M165 123q17 3 33 0-4 16-17 16t-16-16z" fill="var(--vision-c24)"/><path d="M169 125q13 3 25 0-4 7-12 7t-13-7z" fill="var(--vision-c25)"/>
  <ellipse cx="159" cy="116" rx="8" ry="5" fill="var(--vision-c26)" opacity=".3"/><ellipse cx="204" cy="116" rx="8" ry="5" fill="var(--vision-c26)" opacity=".3"/>
  <circle cx="213" cy="126" r="7" fill="none" stroke="${G}" stroke-width="2.4"/><circle cx="213" cy="117" r="2.5" fill="${G}"/><circle cx="150" cy="121" r="5" fill="none" stroke="${G}" stroke-width="2"/>
  <!-- haut-de-forme -->
  <path d="M150 80V26q31-11 66 0v54z" fill="var(--vision-c27)"/><path d="M158 28q-3 24 0 44" stroke="var(--vision-c28)" stroke-width="5" fill="none" stroke-linecap="round"/><ellipse cx="183" cy="26" rx="33" ry="6" fill="var(--vision-c29)"/>
  <path d="M150 68q33 8 66 0v10q-33 8-66 0z" fill="var(--vision-c30)"/><path d="M123 84q10-12 60-10t62 6q-4 14-62 13t-60-9z" fill="${B}"/></g>
  <!-- accessoires -->
  ${stage>=1?star(228,190,7):""}
  ${stage>=2?`<g transform="rotate(-7 180 112)"><path d="M150 60q33 8 66 0v7q-33 8-66 0z" fill="var(--vision-gold)"/></g>`:""}
  ${stage>=3?`<g transform="rotate(-7 180 112)" fill="none" stroke="var(--vision-gold)" stroke-width="2.2"><circle cx="165" cy="103" r="10"/><circle cx="197" cy="103" r="10"/><path d="M175 103h12"/></g>`:""}
  ${stage>=4?`<g transform="rotate(-7 180 112)"><path d="M160 22l-4-18 14 9 13-13 13 13 14-9-4 18z" fill="var(--vision-gold)"/></g>`:""}
  <!-- récompenses débloquées -->
  ${stage>=2?star(62,150,20)+star(304,128,14)+star(48,205,10):""}
  ${stage>=3?`<g transform="translate(58 262)"><path d="M-24 4L0 58 24 4z" fill="var(--vision-c3)"/>${[[-12,0],[0,-10],[12,0],[0,8]].map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="10" fill="var(--vision-c31)"/>`).join("")}<circle r="6" fill="var(--vision-c8)"/></g>`:""}
  ${stage>=4?`<g transform="translate(310 250)"><path d="M0 40V-20M0-20q-24 4-28 22 22 0 28-14M0-20q24 4 28 22-22 0-28-14M0-22q-22-14-34-2 20 14 34 8M0-22q22-14 34-2-20 14-34 8M0-24q-6-20 0-30 6 10 0 30" stroke="${G}" stroke-width="4" fill="${G}"/><rect x="-18" y="40" width="36" height="20" fill="var(--vision-c3)"/></g>`:""}
  </svg>`;
}

export function Hero({ level }: { level: number }) {
  return <span className="vision__hero" dangerouslySetInnerHTML={{ __html: draw(level, LEVEL_NAMES[level]) }} />
}
