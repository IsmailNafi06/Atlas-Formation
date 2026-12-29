import React from 'react'
import {
  Atom,
  Figma,
  ChartNoAxesCombined,
  Workflow,
  Search,
  BrainCircuit,
  BookOpen,
  Code2,
} from 'lucide-react'

function Book({ x, y, fill, side }) {
  return (
    <g
      transform={'translate(' + x + ' ' + y + ')'}
      stroke="#17224a"
      strokeWidth="3.4"
      strokeLinejoin="round"
    >
      <path fill={side} d="M0 0 155 55 294 -7V31L155 97 0 41Q-18 20 0 0" />
      <path fill={fill} d="M0 0 141 -65 294 -7 155 57Z" />
      <path fill="#fffcf4" d="M155 62 288 1Q281 16 288 28L155 90Q144 77 155 62Z" />
      <path d="M173 65 264 23 M200 61 245 40" stroke="#a5a3b5" strokeWidth="2" />
      <path d="M17 10Q8 20 18 41 M121 48Q112 59 122 79" fill="none" strokeWidth="5" />
      <path d="M44 34 95 52" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
    </g>
  )
}
export function Academy() {
  return (
    <svg className="academy" viewBox="0 0 520 340" aria-hidden="true">
      <defs>
        <pattern id="dots" width="14" height="14" patternUnits="userSpaceOnUse">
          <circle cx="3" cy="3" r="1.7" fill="#8393ff" />
        </pattern>
      </defs>
      <circle cx="277" cy="176" r="151" fill="#c9d2ff" />
      <circle cx="272" cy="165" r="158" fill="none" stroke="#f9fbff" strokeWidth="2" />
      <path
        d="M49 173q-14-87 105-116T406 86"
        stroke="#5b6ae3"
        strokeDasharray="5 7"
        strokeWidth="2"
        fill="none"
      />
      <circle cx="398" cy="208" r="78" fill="url(#dots)" />
      <ellipse cx="267" cy="294" rx="177" ry="22" fill="#acb8f1" opacity=".6" />
      <Book x={130} y={205} fill="#8797ff" side="#3d53ef" />
      <Book x={99} y={157} fill="#ffdc55" side="#ffb935" />
      <Book x={128} y={111} fill="#faf9ff" side="#ff846a" />
      <g stroke="#142146" strokeWidth="4" strokeLinejoin="round">
        <path d="M196 71V116Q260 164 337 112V65Z" fill="#394673" />
        <path d="M257 91V136Q304 143 337 112V65Z" fill="#17244b" />
        <path d="M124 58 275 9 413 63 253 111Z" fill="#212f61" />
        <path d="M144 58 275 16 391 61" fill="none" stroke="#6476ba" strokeWidth="3" />
        <path d="M266 58 361 87V146" fill="none" stroke="#ffbe36" strokeWidth="5" />
        <ellipse cx="266" cy="56" rx="12" ry="6" fill="#ffd456" />
        <path d="M360 129Q348 132 345 168L374 170Q374 134 360 129Z" fill="#ffd857" />
        <circle cx="360" cy="127" r="8" fill="#ffbd24" />
        <path
          d="M74 45q1 26 25 28-24 3-25 28-2-25-25-28 23-2 25-28M444 120q1 19 18 21-16 1-18 20-2-18-19-20 18-2 19-21"
          fill="#ffdf4c"
          strokeWidth="2.8"
        />
        <g transform="translate(36 191) rotate(-23)">
          <rect width="50" height="67" rx="6" fill="#fff" />
          <path d="M12 18H38M12 29H38M12 40H29" stroke="#536bf4" strokeWidth="4" />
        </g>
      </g>
    </svg>
  )
}
export function Cover({ m }) {
  const [Icon, color, ink] = {
    web: [m.id === 'js' ? Code2 : Atom, '#ccdeff', '#2047c4'],
    ux: [Figma, '#ffd9c5', '#a33b27'],
    data: [ChartNoAxesCombined, '#b9ecdb', '#006a58'],
    project: [Workflow, '#e4d9ff', '#6b43ba'],
    marketing: [Search, '#ffe99c', '#88531d'],
    ai: [BrainCircuit, '#d7e4fe', '#1a4d9c'],
  }[m.domain] || [BookOpen, '#dfe8ff', '#1c3695']
  return (
    <div className="cover" style={{ backgroundColor: color, color: ink }}>
      <div className="orbit" />
      <Icon size={78} strokeWidth={1.6} />
    </div>
  )
}
