/** Four stickers after drawings and pictures of our own: Daukey, Dudley in squares, a jar of olives and a very special Dudley. */
import type { StickerId } from '../config/stickers';
import { lin, url, type Art } from './stickerKit';

const R = { strokeLinejoin: 'round', strokeLinecap: 'round' } as const;

/* ---------------- Daukey: drawn on a field of 837 by 900 ---------------- */
const DUCK = 'translate(4 0) scale(0.1333)';
const DUCK_HEAD =
  'M78 245 C68 180 80 130 95 120 C140 85 190 55 225 48 C260 32 300 15 330 4 L264 80 C310 50 370 15 422 3 C490 8 560 40 612 88 C670 85 720 110 745 145 C770 180 785 205 792 226 C740 205 690 225 678 265 C672 295 680 315 688 335 L760 388 C790 392 810 380 826 348 C830 400 825 460 820 505 L778 560 C775 600 760 640 700 690 C640 770 540 805 430 808 L110 725 C50 700 15 660 25 625 C30 600 40 592 50 586 Z';
const DUCK_LEFT = 'M8 240 L110 245 C180 250 235 290 255 340 C285 410 290 480 288 560 C282 600 230 632 165 636 C110 634 60 612 36 566 C12 480 4 330 8 240 Z';
const DUCK_RIGHT = 'M355 578 C360 500 375 430 420 375 C460 330 540 312 610 318 C670 328 720 350 758 377 C750 450 730 540 700 605 L768 630 L778 664 L740 692 L726 660 L655 660 C620 700 570 718 510 715 C440 705 385 680 365 640 Z';
const LENS_LEFT = 'M38 322 C90 305 160 320 195 345 C235 400 255 500 258 600 C240 625 190 625 140 610 C90 590 70 550 55 500 C40 440 36 370 38 322 Z';
const LENS_RIGHT = 'M383 630 C385 560 410 470 465 400 C540 375 640 390 695 425 C690 500 660 580 610 650 C580 690 530 700 470 685 C420 670 385 660 383 630 Z';
const BEAK =
  'M300 578 C340 600 365 640 395 685 C420 690 470 680 495 715 C510 735 515 755 510 772 L452 776 C425 790 425 800 432 810 C440 830 450 840 450 852 C430 880 390 892 350 895 C230 895 120 870 60 810 C35 780 35 745 38 735 L110 728 L150 705 L112 695 C110 660 130 635 160 632 C175 645 185 650 195 645 L240 620 C265 595 285 580 300 578 Z';

/* ---------------- Dudley in squares: 13 wide, 18 high ---------------- */
/** k black, d fur, n shadow, y eye */
const SQUARES = `..kk.....kk..
..kdk...kdk..
..kndkkkdnk..
..knddnddnk..
kkndddddddnkk
.kdnndddnndk.
kkdykdddkydkk
.knykdddkynk.
kkknddnddnkkk
...kkkkkkkk..
..kknnnnnkk..
..kkdddddkk..
.kdkdddddkdk.
.kdkdknkdkdk.
.knkdknkdknk.
..kkdkkkdkk..
...kdk.kdk...
....kk.kk....`.split('\n');
const SQ = 6.5;
/** neighbours of one colour become one path, so no lines show between them */
const squares = (c: string) =>
  SQUARES.flatMap((row, y) => [...row.matchAll(new RegExp(c === '*' ? '[a-z]+' : `${c}+`, 'g'))].map((m) => `M${(60 - 6.5 * SQ + m.index * SQ).toFixed(2)} ${(1.5 + y * SQ).toFixed(2)} h${(m[0].length * SQ + 0.06).toFixed(2)} v${SQ + 0.06} h${(-m[0].length * SQ - 0.06).toFixed(2)} Z`)).join(' ');

/* ---------------- Dudley Variant: drawn on a field of 535 by 550 ---------------- */
const VAR = 'translate(4 2) scale(0.21)';
const VAR_BODY = [
  // ears, head, the wide body with its little arms, and two big feet
  'M128 2 C145 4 205 40 218 72 C226 88 228 100 226 112 L166 124 C160 90 148 52 128 10 C126 4 126 2 128 2 Z',
  'M392 112 C430 76 480 46 522 42 C532 42 534 50 530 62 C520 100 495 130 462 156 Z',
  'M108 210 C108 160 130 120 180 104 C250 82 340 84 394 112 C450 126 476 158 474 202 C476 250 440 296 372 320 L204 308 C140 290 106 260 108 210 Z',
  'M206 308 L372 320 C430 322 470 340 468 378 C464 406 448 420 430 432 L420 476 L220 478 L106 448 C70 426 52 400 52 378 C66 330 130 312 206 308 Z',
  'M78 340 C64 318 40 308 22 318 C2 330 -2 350 12 364 C30 378 52 380 72 374 Z',
  'M454 340 C454 322 466 312 482 314 C500 320 502 340 498 356 C492 372 476 378 462 370 Z',
  'M40 500 C40 470 74 450 110 448 C160 442 222 452 222 484 C220 520 180 542 120 542 C70 542 40 528 40 500 Z',
  'M290 478 C300 440 370 424 430 430 C470 434 496 456 494 488 C490 520 450 532 410 534 L350 534 C310 530 288 510 290 478 Z',
];

/* ---------------- olives ---------------- */
const JAR = 'M35 22 C35 27 30 30 30 38 L30 108 Q30 117 39 117 L81 117 Q90 117 90 108 L90 38 C90 30 85 27 85 22 Z';
const LID = 'M30 5 Q30 2 34 2 L86 2 Q90 2 90 5 L90 15 Q90 18 86 18 L34 18 Q30 18 30 15 Z';
/** a slice of an olive, seen a little from the side */
const ring = (x: number, y: number, s: number, r: number) => (
  <g key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
    <ellipse cx="1.4" cy="1.6" rx="11" ry="9.4" fill="#0d0708" />
    <path d="M0 -9.4 A11 9.4 0 1 1 -0.1 -9.4 Z M0 -4.4 A5 4.2 0 1 0 0.1 -4.4 Z" fillRule="evenodd" fill="#3a2424" stroke="#0d0708" strokeWidth="1.5" />
    <path d="M-7.6 -3.4 C-6 -6.4 -3 -7.6 0 -7.5" fill="none" stroke="#a98a84" strokeWidth="1.7" {...R} />
    <path d="M5.6 5 C7.4 3.6 8.4 1.8 8.5 0" fill="none" stroke="#6d4d49" strokeWidth="1.4" {...R} />
  </g>
);

export const GUEST_ART: Partial<Record<StickerId, Art>> = {
  daukey: (g) => ({
    defs: (
      <>
        {lin(g('l'), [[0, '#d8ffff'], [0.2, '#8eeaff'], [0.42, '#3f86cf'], [0.66, '#16308c'], [1, '#0a1260']])}
        <clipPath id={g('a')}>
          <path d={LENS_LEFT} />
        </clipPath>
        <clipPath id={g('b')}>
          <path d={LENS_RIGHT} />
        </clipPath>
      </>
    ),
    edge: (
      <g transform={DUCK} strokeWidth="96">
        <path d={DUCK_HEAD} />
        <path d={DUCK_LEFT} />
        <path d={DUCK_RIGHT} />
        <path d={BEAK} />
      </g>
    ),
    art: (
      <g transform={DUCK} {...R}>
        <path d={DUCK_HEAD} fill="#ffec00" stroke="#0a0708" strokeWidth="19" strokeLinejoin="miter" />
        <g fill="#ff9300">
          <path d="M86 240 C80 180 94 135 130 110 C190 76 250 46 306 22 L256 84 C205 110 160 160 152 205 L152 244 Z" />
          <path d="M216 170 C226 138 244 112 262 92 C312 62 372 24 424 18 L442 27 C372 38 296 84 216 170 Z" />
          <path d="M328 152 C336 112 360 94 388 85 C368 106 350 126 328 152 Z" />
          <path d="M430 157 C450 130 475 120 500 122 L522 140 C485 134 455 140 430 157 Z" />
          <path d="M466 192 C490 155 540 145 580 155 L622 180 C590 185 565 200 552 216 L538 216 C550 200 570 188 590 179 C550 160 500 165 466 192 Z" />
          <path d="M674 322 C645 280 655 225 690 211 C712 202 735 205 750 211 C704 217 682 240 679 272 C676 292 676 305 680 324 Z" />
          <path d="M44 612 C36 650 64 696 118 716 C84 686 76 650 96 630 L60 606 Z" />
          <path d="M640 676 L716 672 C704 690 690 704 674 714 C672 694 660 682 640 676 Z" />
        </g>
        <path d="M780 556 C764 562 754 570 746 582 C758 560 762 552 764 540" fill="none" stroke="#0a0708" strokeWidth="9" />
        {/* the famous sunglasses */}
        <path d="M284 566 C300 540 334 536 358 582 L352 640 L262 610 Z" fill="#fff" stroke="#0a0708" strokeWidth="14" />
        <path d="M262 592 C276 570 290 562 304 560 L286 606 Z" fill="#6fb3cf" />
        <path d={DUCK_LEFT} fill="#fff" stroke="#0a0708" strokeWidth="18" />
        <path d={DUCK_RIGHT} fill="#fff" stroke="#0a0708" strokeWidth="18" />
        <path d="M92 604 C140 626 200 630 244 606 M392 668 C440 702 520 712 582 690" fill="none" stroke="#6fb3cf" strokeWidth="9" />
        {(
          [
            ['a', LENS_LEFT, 'M30 310 L66 312 L150 620 L120 640 L80 590 Z', 'M98 300 L62 300 L140 520 Z', 'M176 320 L210 340 L262 560 L262 610 Z'],
            ['b', LENS_RIGHT, 'M436 440 L470 396 L540 670 L510 690 Z', 'M430 450 L400 540 L500 660 L470 560 Z', 'M614 380 L700 410 L700 500 L644 590 Z'],
          ] as const
        ).map(([id, lens, one, two, three]) => (
          <g key={id}>
            <path d={lens} fill={url(g('l'))} />
            <g clipPath={url(g(id))} fill="#04044a">
              <path d={one} opacity="0.62" />
              <path d={two} opacity="0.72" />
              <path d={three} opacity="0.66" />
            </g>
            <path d={lens} fill="none" stroke="#0a0708" strokeWidth="9" />
          </g>
        ))}
        <path d="M37 322 C90 304 160 319 196 346 M464 400 C540 374 642 389 697 426" fill="none" stroke="#0a0708" strokeWidth="17" />
        <path d={BEAK} fill="#ff6400" stroke="#0a0708" strokeWidth="18" />
        <g fill="#9c2c02">
          <path d="M162 642 C180 656 210 650 258 622 C246 666 204 702 138 746 C174 786 204 798 236 810 C176 806 118 790 84 752 L154 708 L120 690 C120 666 138 646 162 642 Z" />
          <path d="M48 744 L104 740 L80 752 C92 790 112 814 120 850 C72 826 46 786 48 744 Z" />
          <path d="M424 792 C438 756 470 746 504 754 L502 764 L450 768 C434 776 428 786 424 792 Z" />
        </g>
        <path d="M78 750 C118 790 170 803 236 809" fill="none" stroke="#0a0708" strokeWidth="10" />
        <path d="M316 620 C322 632 330 640 337 651 C324 648 316 638 316 620 Z" fill="#0a0708" />
      </g>
    ),
  }),

  dudleyPixel: (g) => ({
    defs: lin(g('e'), [[0, '#ffcf2e'], [1, '#d99a00']]),
    edge: <path d={squares('*')} />,
    art: (
      <>
        <path d={squares('*')} fill="#0b070c" />
        <path d={squares('d')} fill="#43384a" />
        <path d={squares('n')} fill="#231d33" />
        <path d={squares('y')} fill={url(g('e'))} />
      </>
    ),
  }),

  blackOlives: (g) => ({
    defs: (
      <>
        {lin(g('g'), [[0, '#2c2426'], [0.18, '#0d090a'], [0.8, '#120c0d'], [1, '#3a3032']], 1, 0)}
        {lin(g('d'), [[0, '#55525a'], [0.25, '#2a282d'], [0.8, '#1c1a1e'], [1, '#3d3a42']], 1, 0)}
        {lin(g('p'), [[0, '#7d54b4'], [0.2, '#a67cda'], [0.75, '#9a6fd0'], [1, '#6f489f']], 1, 0)}
        <clipPath id={g('c')}>
          <path d="M30.6 43 L89.4 43 L89.4 98 L30.6 98 Z" />
        </clipPath>
      </>
    ),
    edge: (
      <>
        <path d={JAR} />
        <path d={LID} />
        <ellipse cx="22" cy="107" rx="12" ry="10" />
        <ellipse cx="99" cy="104" rx="13" ry="11" />
      </>
    ),
    art: (
      <>
        <path d={JAR} fill={url(g('g'))} stroke="#0a0506" strokeWidth="3.4" {...R} />
        <path d="M36 21 L84 21" stroke="#dfe3ea" strokeWidth="2" opacity="0.8" {...R} />
        {/* slices that lean against the glass */}
        <g fill="none" stroke="#4d3532" strokeWidth="2.6" opacity="0.8">
          <ellipse cx="48" cy="34" rx="6" ry="4.6" />
          <ellipse cx="70" cy="33" rx="6.6" ry="4.4" />
          <ellipse cx="56" cy="107" rx="6.6" ry="4.6" />
          <ellipse cx="76" cy="106" rx="5.6" ry="4.4" />
        </g>
        <path d="M35 39 L35 41 M34.6 101 L34.6 109" stroke="#fff" strokeWidth="3.2" opacity="0.75" {...R} />
        <path d="M84.6 32 C85.6 34 86 36 86 40" stroke="#fff" strokeWidth="2.4" opacity="0.5" fill="none" {...R} />
        <path d="M30.6 43 L89.4 43 L89.4 98 L30.6 98 Z" fill={url(g('p'))} />
        <g clipPath={url(g('c'))}>
          <path d="M30 52 L48 45 M62 47 L74 58 M34 90 L52 82 M44 97 L60 90" stroke="#c6a4ee" strokeWidth="1" opacity="0.6" {...R} />
          {ring(72, 42, 0.72, 0)}
          {ring(88, 51, 0.72, 70)}
          {ring(87, 69, 0.62, 80)}
          {ring(80, 77, 0.6, 60)}
          {ring(79, 94, 0.66, 50)}
          {ring(69, 90, 0.84, 10)}
        </g>
        <path d="M30.6 43 L89.4 43 M30.6 98 L89.4 98" stroke="#543181" strokeWidth="1.8" />
        <g fill="#fff" fontFamily="inherit">
          <text x="35" y="57.6" fontSize="10.4" fontWeight="500" textLength="31" lengthAdjust="spacingAndGlyphs">
            Zwarte
          </text>
          <text x="35" y="68.2" fontSize="11" fontWeight="800" textLength="33" lengthAdjust="spacingAndGlyphs">
            olijven
          </text>
          <text x="35" y="78" fontSize="9.6" fontWeight="600" textLength="32" lengthAdjust="spacingAndGlyphs">
            schijfjes
          </text>
          <text x="35" y="93" fontSize="11" fontWeight="600" textLength="21" lengthAdjust="spacingAndGlyphs">
            220g
          </text>
        </g>
        <path d={LID} fill={url(g('d'))} stroke="#0a0506" strokeWidth="3.4" {...R} />
        <path d="M35 6.4 L64 6.4" stroke="#a7a3b0" strokeWidth="2.2" {...R} />
        <path d="M34 14.6 L86 14.6" stroke="#0a0506" strokeWidth="1.4" opacity="0.7" />
        {ring(21, 106, 1, -14)}
        {ring(98, 103, 1.1, 12)}
      </>
    ),
  }),

  dudleyVariant: () => ({
    defs: null,
    edge: (
      <g transform={VAR} strokeWidth="60">
        {VAR_BODY.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
    ),
    art: (
      <g transform={VAR} {...R}>
        {VAR_BODY.map((d) => (
          <path key={d} d={d} fill="#0a0d12" stroke="#0a0d12" strokeWidth="6" />
        ))}
        <g fill="#ff0505">
          <path d="M162 44 C168 36 178 40 182 50 C192 66 210 80 208 96 C208 106 200 110 190 110 C178 112 172 110 172 100 C176 84 164 62 162 44 Z" />
          <path d="M420 118 C440 96 466 78 488 74 C496 74 496 82 492 90 C480 110 466 124 452 138 C444 144 430 140 424 132 C420 128 418 122 420 118 Z" />
          <path d="M252 270 L262 266 L270 268 L278 264 L282 276 L278 294 L268 304 L256 300 L250 286 Z" />
        </g>
        {[
          [190, 190],
          [388, 196],
        ].map(([x, y]) => (
          <g key={x}>
            <circle cx={x} cy={y} r="28" fill="#f7d500" />
            <path d={`M${x} ${y - 4} L${x + 6} ${y - 24} M${x + 4} ${y} L${x + 24} ${y - 8} M${x + 4} ${y + 4} L${x + 20} ${y + 16} M${x} ${y + 6} L${x - 4} ${y + 25} M${x - 4} ${y + 3} L${x - 22} ${y + 14} M${x - 4} ${y - 2} L${x - 24} ${y - 8} M${x - 3} ${y - 4} L${x - 12} ${y - 22}`} stroke="#e08a00" strokeWidth="4" fill="none" />
            <path d={`M${x - 6} ${y - 2} L${x + 4} ${y - 4} L${x + 4} ${y + 2} L${x - 2} ${y + 9} Z`} fill="#0a0d12" stroke="#0a0d12" strokeWidth="2" />
          </g>
        ))}
        <path d="M250 236 L270 239" stroke="#5a0d14" strokeWidth="5" />
        <path d="M242 222 L250 228 M236 236 L246 236 M238 250 L246 245 M280 236 L292 234 M284 244 L296 250 M284 254 L292 262" stroke="#8583a8" strokeWidth="5" />
        <circle cx="256" cy="430" r="7" fill="#c9c4ba" />
        {/* his claws, all in their own direction */}
        <path d="M30 318 L40 326 M14 330 L20 344 M6 350 L18 352 M484 322 L490 330 M492 338 L494 346 M486 356 L490 362 M56 524 L66 516 M86 534 L96 530 M114 544 L128 530 M440 516 L450 528 M462 508 L472 516 M478 496 L488 504" stroke="#b9b4a9" strokeWidth="15" />
      </g>
    ),
  }),
};
