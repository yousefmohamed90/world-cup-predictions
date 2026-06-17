/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Team, Group, Pundit } from "./types";

export const TEAMS: { [id: string]: Team } = {
  // Group A
  MEX: { id: "MEX", name: "Mexico", emoji: "🇲🇽", rating: 83, primaryColor: "#006847", secondaryColor: "#C8102E" },
  RSA: { id: "RSA", name: "South Africa", emoji: "🇿🇦", rating: 74, primaryColor: "#007A4B", secondaryColor: "#DE3831" },
  KOR: { id: "KOR", name: "South Korea", emoji: "🇰🇷", rating: 81, primaryColor: "#CD2E3A", secondaryColor: "#0047A0" },
  CZE: { id: "CZE", name: "Czech Republic", emoji: "🇨🇿", rating: 78, primaryColor: "#11457E", secondaryColor: "#D71426" },

  // Group B
  CAN: { id: "CAN", name: "Canada", emoji: "🇨🇦", rating: 77, primaryColor: "#FF0000", secondaryColor: "#FFFFFF" },
  BIH: { id: "BIH", name: "Bosnia", emoji: "🇧🇦", rating: 75, primaryColor: "#002F6C", secondaryColor: "#FED141" },
  QAT: { id: "QAT", name: "Qatar", emoji: "🇶🇦", rating: 71, primaryColor: "#7F1332", secondaryColor: "#FFFFFF" },
  SUI: { id: "SUI", name: "Switzerland", emoji: "🇨🇭", rating: 82, primaryColor: "#DA291C", secondaryColor: "#FFFFFF" },

  // Group C
  BRA: { id: "BRA", name: "Brazil", emoji: "🇧🇷", rating: 90, primaryColor: "#009739", secondaryColor: "#FEDD00" },
  MAR: { id: "MAR", name: "Morocco", emoji: "🇲🇦", rating: 84, primaryColor: "#C1272D", secondaryColor: "#006233" },
  HAI: { id: "HAI", name: "Haiti", emoji: "🇭🇹", rating: 68, primaryColor: "#00209F", secondaryColor: "#D21034" },
  SCO: { id: "SCO", name: "Scotland", emoji: "🏴󠁧󠁢󠁳󠁣󠁴󠁿", rating: 76, primaryColor: "#005EB8", secondaryColor: "#FFFFFF" },

  // Group D
  USA: { id: "USA", name: "USA", emoji: "🇺🇸", rating: 82, primaryColor: "#0A3161", secondaryColor: "#B22234" },
  PAR: { id: "PAR", name: "Paraguay", emoji: "🇵🇾", rating: 76, primaryColor: "#D52B1E", secondaryColor: "#0038A8" },
  AUS: { id: "AUS", name: "Australia", emoji: "🇦🇺", rating: 77, primaryColor: "#00008B", secondaryColor: "#FFCD00" },
  TUR: { id: "TUR", name: "Turkey", emoji: "🇹🇷", rating: 80, primaryColor: "#E30A17", secondaryColor: "#FFFFFF" },

  // Group E
  GER: { id: "GER", name: "Germany", emoji: "🇩🇪", rating: 88, primaryColor: "#000000", secondaryColor: "#FFCC00" },
  CUW: { id: "CUW", name: "Curaçao", emoji: "🇨🇼", rating: 69, primaryColor: "#002B7F", secondaryColor: "#F9E814" },
  CIV: { id: "CIV", name: "Ivory Coast", emoji: "🇨🇮", rating: 79, primaryColor: "#FF8200", secondaryColor: "#009E60" },
  ECU: { id: "ECU", name: "Ecuador", emoji: "🇪🇨", rating: 77, primaryColor: "#FFCC00", secondaryColor: "#003087" },

  // Group F
  NED: { id: "NED", name: "Netherlands", emoji: "🇳🇱", rating: 87, primaryColor: "#FF4500", secondaryColor: "#002366" },
  JPN: { id: "JPN", name: "Japan", emoji: "🇯🇵", rating: 83, primaryColor: "#00008B", secondaryColor: "#FFFFFF" },
  SWE: { id: "SWE", name: "Sweden", emoji: "🇸🇪", rating: 80, primaryColor: "#006AA7", secondaryColor: "#FECC00" },
  TUN: { id: "TUN", name: "Tunisia", emoji: "🇹🇳", rating: 74, primaryColor: "#E20114", secondaryColor: "#FFFFFF" },

  // Group G
  BEL: { id: "BEL", name: "Belgium", emoji: "🇧🇪", rating: 83, primaryColor: "#000000", secondaryColor: "#FFCC00" },
  EGY: { id: "EGY", name: "Egypt", emoji: "🇪🇬", rating: 79, primaryColor: "#C09307", secondaryColor: "#C8102E" },
  IRN: { id: "IRN", name: "Iran", emoji: "🇮🇷", rating: 76, primaryColor: "#239B56", secondaryColor: "#DAF7A6" },
  NZL: { id: "NZL", name: "New Zealand", emoji: "🇳🇿", rating: 66, primaryColor: "#00247D", secondaryColor: "#FFFFFF" },

  // Group H
  ESP: { id: "ESP", name: "Spain", emoji: "🇪🇸", rating: 90, primaryColor: "#C60B1E", secondaryColor: "#FFC400" },
  CPV: { id: "CPV", name: "Cape Verde", emoji: "🇨🇻", rating: 72, primaryColor: "#002A8F", secondaryColor: "#FFFFFF" },
  KSA: { id: "KSA", name: "Saudi Arabia", emoji: "🇸🇦", rating: 73, primaryColor: "#006C35", secondaryColor: "#FFFFFF" },
  URU: { id: "URU", name: "Uruguay", emoji: "🇺🇾", rating: 82, primaryColor: "#00A6EF", secondaryColor: "#FFFFFF" },

  // Group I
  FRA: { id: "FRA", name: "France", emoji: "🇫🇷", rating: 91, primaryColor: "#002395", secondaryColor: "#ED2939" },
  SEN: { id: "SEN", name: "Senegal", emoji: "🇸🇳", rating: 80, primaryColor: "#008751", secondaryColor: "#FCD116" },
  IRQ: { id: "IRQ", name: "Iraq", emoji: "🇮🇶", rating: 71, primaryColor: "#007A3D", secondaryColor: "#FFFFFF" },
  NOR: { id: "NOR", name: "Norway", emoji: "🇳🇴", rating: 81, primaryColor: "#EF2B2D", secondaryColor: "#00205B" },

  // Group J
  ARG: { id: "ARG", name: "Argentina", emoji: "🇦🇷", rating: 91, primaryColor: "#75AADB", secondaryColor: "#FFFFFF" },
  ALG: { id: "ALG", name: "Algeria", emoji: "🇩🇿", rating: 78, primaryColor: "#006633", secondaryColor: "#D21034" },
  AUT: { id: "AUT", name: "Austria", emoji: "🇦🇹", rating: 80, primaryColor: "#ED2939", secondaryColor: "#FFFFFF" },
  JOR: { id: "JOR", name: "Jordan", emoji: "🇯🇴", rating: 70, primaryColor: "#007A3D", secondaryColor: "#ED2939" },

  // Group K
  POR: { id: "POR", name: "Portugal", emoji: "🇵🇹", rating: 88, primaryColor: "#BC141A", secondaryColor: "#046A38" },
  COD: { id: "COD", name: "DR Congo", emoji: "🇨🇩", rating: 74, primaryColor: "#007FFF", secondaryColor: "#FCD116" },
  UZB: { id: "UZB", name: "Uzbekistan", emoji: "🇺🇿", rating: 73, primaryColor: "#00C5FF", secondaryColor: "#FFFFFF" },
  COL: { id: "COL", name: "Colombia", emoji: "🇨🇴", rating: 83, primaryColor: "#FCD116", secondaryColor: "#003893" },

  // Group L
  ENG: { id: "ENG", name: "England", emoji: "🏴󠁧󠁢󠁥󠁮󠁧󠁿", rating: 89, primaryColor: "#FFFFFF", secondaryColor: "#CE1126" },
  CRO: { id: "CRO", name: "Croatia", emoji: "🇭🇷", rating: 84, primaryColor: "#FF0000", secondaryColor: "#171796" },
  GHA: { id: "GHA", name: "Ghana", emoji: "🇬🇭", rating: 73, primaryColor: "#EC1C24", secondaryColor: "#006B3F" },
  PAN: { id: "PAN", name: "Panama", emoji: "🇵🇦", rating: 70, primaryColor: "#DA121A", secondaryColor: "#072357" }
};

export const GROUPS: Group[] = [
  { id: "A", name: "Group A", teams: [TEAMS.MEX, TEAMS.RSA, TEAMS.KOR, TEAMS.CZE] },
  { id: "B", name: "Group B", teams: [TEAMS.CAN, TEAMS.BIH, TEAMS.QAT, TEAMS.SUI] },
  { id: "C", name: "Group C", teams: [TEAMS.BRA, TEAMS.MAR, TEAMS.HAI, TEAMS.SCO] },
  { id: "D", name: "Group D", teams: [TEAMS.USA, TEAMS.PAR, TEAMS.AUS, TEAMS.TUR] },
  { id: "E", name: "Group E", teams: [TEAMS.GER, TEAMS.CUW, TEAMS.CIV, TEAMS.ECU] },
  { id: "F", name: "Group F", teams: [TEAMS.NED, TEAMS.JPN, TEAMS.SWE, TEAMS.TUN] },
  { id: "G", name: "Group G", teams: [TEAMS.BEL, TEAMS.EGY, TEAMS.IRN, TEAMS.NZL] },
  { id: "H", name: "Group H", teams: [TEAMS.ESP, TEAMS.CPV, TEAMS.KSA, TEAMS.URU] },
  { id: "I", name: "Group I", teams: [TEAMS.FRA, TEAMS.SEN, TEAMS.IRQ, TEAMS.NOR] },
  { id: "J", name: "Group J", teams: [TEAMS.ARG, TEAMS.ALG, TEAMS.AUT, TEAMS.JOR] },
  { id: "K", name: "Group K", teams: [TEAMS.POR, TEAMS.COD, TEAMS.UZB, TEAMS.COL] },
  { id: "L", name: "Group L", teams: [TEAMS.ENG, TEAMS.CRO, TEAMS.GHA, TEAMS.PAN] }
];

// Dynamically generate the 6 group stage matches for each group to prevent massive redundant file data
export const INITIAL_GROUP_MATCHES = GROUPS.flatMap((g) => {
  const t = g.teams;
  return [
    { id: `G_${g.id}_1`, type: "group", group: g.id, homeTeam: t[0], awayTeam: t[1], scoreHome: null, scoreAway: null },
    { id: `G_${g.id}_2`, type: "group", group: g.id, homeTeam: t[2], awayTeam: t[3], scoreHome: null, scoreAway: null },
    { id: `G_${g.id}_3`, type: "group", group: g.id, homeTeam: t[0], awayTeam: t[2], scoreHome: null, scoreAway: null },
    { id: `G_${g.id}_4`, type: "group", group: g.id, homeTeam: t[3], awayTeam: t[1], scoreHome: null, scoreAway: null },
    { id: `G_${g.id}_5`, type: "group", group: g.id, homeTeam: t[3], awayTeam: t[0], scoreHome: null, scoreAway: null },
    { id: `G_${g.id}_6`, type: "group", group: g.id, homeTeam: t[1], awayTeam: t[2], scoreHome: null, scoreAway: null }
  ];
});

export const PUNDITS: Pundit[] = [
  {
    id: "cynic",
    name: "Sir Roy Sterling",
    role: "Former Captain & Grumpy Pundit",
    avatar: "🎙️",
    description: "Sardonic, hard to please, misses 'real football', loves clean sheets, and detests elaborate setups. Thinks most young modern stars are 'extremely fragile.'",
    quote: "In my day, of course we didn't play in these high-tech space shuttles. If you conceded a goal from a defensive mistake, you'd find your bags packed by morning."
  },
  {
    id: "hype",
    name: "Zack 'The Volcano' Spark",
    role: "Influencer & Global Super-Fan",
    avatar: "🔥",
    description: "Full-intensity, uses 10 exclamation marks per sentence, obsesses over fancy dynamic nutmegs, and streams everything. Thinks your bracket is 'absolute cinema.'",
    quote: "LET'S GOOOOO! This is absolutely historic! I'm seeing unreal technical masterclasses and pure adrenaline. My heart is pounding, bro!"
  },
  {
    id: "tactician",
    name: "Professor Rafael Gegenpress",
    role: "Elite Technical Analyst",
    avatar: "📋",
    description: "Cold, clinical, obsessive about halfspaces, resting defense structures, expected goals (xG), inverted fullbacks, and mid-block zonal shifting patterns.",
    quote: "Mathematically, the qualitative parameters indicate that your bracket over-optimizes for vertical transitions. Let's analyze the structural resting defense."
  },
  {
    id: "oracle",
    name: "Madame Celeste",
    role: "Cosmic Astral Football Seer",
    avatar: "🔮",
    description: "Reads predictions off high-frequency star alignments, astrological movements, and karmic pressure of the beautiful game.",
    quote: "The cards do not lie. I see an unexpected retrograded lunar dynamic in the defensive lines, leading to an incredibly dramatic penalty shootout."
  }
];
