/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Team, Group, Match, GroupStanding, TournamentState } from "../types";
import { GROUPS } from "../data";

export const ISO2_MAP: { [key: string]: string } = {
  MEX: "mx",
  RSA: "za",
  KOR: "kr",
  CZE: "cz",
  CAN: "ca",
  BIH: "ba",
  QAT: "qa",
  SUI: "ch",
  BRA: "br",
  MAR: "ma",
  HAI: "ht",
  SCO: "gb-sct",
  USA: "us",
  PAR: "py",
  AUS: "au",
  TUR: "tr",
  GER: "de",
  CUW: "cw",
  CIV: "ci",
  ECU: "ec",
  NED: "nl",
  JPN: "jp",
  SWE: "se",
  TUN: "tn",
  BEL: "be",
  EGY: "eg",
  IRN: "ir",
  NZL: "nz",
  ESP: "es",
  CPV: "cv",
  KSA: "sa",
  URU: "uy",
  FRA: "fr",
  SEN: "sn",
  IRQ: "iq",
  NOR: "no",
  ARG: "ar",
  ALG: "dz",
  AUT: "at",
  JOR: "jo",
  POR: "pt",
  COD: "cd",
  UZB: "uz",
  COL: "co",
  ENG: "gb-eng",
  CRO: "hr",
  GHA: "gh",
  PAN: "pa"
};

export const TEAM_WORLD_RANKINGS: { [key: string]: number } = {
  ARG: 1,
  FRA: 2,
  ENG: 3,
  BEL: 4,
  BRA: 5,
  POR: 8,
  ESP: 9,
  CRO: 11,
  GER: 12,
  USA: 13,
  SUI: 14,
  JPN: 15,
  URU: 16,
  MAR: 17,
  COL: 18,
  MEX: 19,
  SEN: 20,
  IRN: 21,
  KOR: 22,
  AUT: 23,
  AUS: 27,
  ALG: 28,
  TUN: 29,
  TUR: 30,
  NOR: 31,
  ECU: 33,
  CIV: 34,
  SWE: 38,
  CZE: 41,
  EGY: 42,
  SCO: 43,
  PAR: 45,
  COD: 46,
  CAN: 47,
  IRQ: 50,
  RSA: 55,
  BIH: 65,
  CPV: 69,
  QAT: 70,
  JOR: 71,
  UZB: 72,
  GHA: 74,
  PAN: 75,
  KSA: 53,
  HAI: 85,
  CUW: 88,
  NZL: 95
};

export function getTeamFlagUrl(teamId: string): string {
  const iso = ISO2_MAP[teamId] || "un";
  return `https://flagcdn.com/w80/${iso.toLowerCase()}.png`;
}

/**
 * Generates group standings based directly on the sorted list of team IDs.
 * Generates realistic wins/points purely based on their predicted indices.
 */
export function calculateStandings(group: Group, groupOrder: (string | null)[]): GroupStanding[] {
  // Find all teams in the group that are already selected
  const selectedIds = (groupOrder || []).filter((id): id is string => id !== null);
  // Find the remaining unselected teams in the group
  const unselectedTeams = group.teams.filter((t) => !selectedIds.includes(t.id));
  
  // Build a full 4-team order
  const order: string[] = [];
  let unselectedIdx = 0;
  for (let i = 0; i < 4; i++) {
    const val = groupOrder ? groupOrder[i] : null;
    if (val) {
      order.push(val);
    } else {
      if (unselectedIdx < unselectedTeams.length) {
        order.push(unselectedTeams[unselectedIdx].id);
        unselectedIdx++;
      }
    }
  }

  // Ensure 4 items
  const finalOrder = order.filter(Boolean);
  const validatedOrder = finalOrder.length === 4 ? finalOrder : group.teams.map((t) => t.id);

  return validatedOrder.map((teamId, index) => {
    const team = group.teams.find((t) => t.id === teamId) || group.teams[0];
    
    // Create proportional soccer metrics based on predicted rank:
    // 1st (Index 0): 3 wins, 9 pts, +5 GD
    // 2nd (Index 1): 2 wins, 1 loss, 6 pts, +2 GD
    // 3rd (Index 2): 1 win, 2 losses, 3 pts, -2 GD
    // 4th (Index 3): 0 wins, 3 losses, 0 pts, -5 GD
    const wins = 3 - index;
    const losses = index;
    const points = wins * 3;
    const goalDifference = index === 0 ? 5 : index === 1 ? 2 : index === 2 ? -2 : -5;
    const goalsFor = index === 0 ? 7 : index === 1 ? 5 : index === 2 ? 3 : 1;
    const goalsAgainst = goalsFor - goalDifference;

    return {
      team,
      played: 3,
      won: index === 0 ? 3 : index === 1 ? 2 : index === 2 ? 1 : 0,
      drawn: 0,
      lost: index === 0 ? 0 : index === 1 ? 1 : index === 2 ? 2 : 3,
      goalsFor,
      goalsAgainst,
      goalDifference,
      points,
    };
  });
}

/**
 * Simulates a knockout matchup based on technical ratings if predicted automatically.
 */
export function simulateMatch(teamHome: Team, teamAway: Team, isKnockout = true): {
  scoreHome: number;
  scoreAway: number;
  penaltiesHome?: number;
  penaltiesAway?: number;
  winnerId?: string;
} {
  const ratingDiff = teamHome.rating - teamAway.rating;
  const adjustedHomeRating = teamHome.rating + 1; // subtle home advantage
  const adjustedDiff = adjustedHomeRating - teamAway.rating;

  const expHome = Math.max(0.4, 1.3 + adjustedDiff * 0.05);
  const expAway = Math.max(0.4, 1.2 - adjustedDiff * 0.05);

  const drawPoisson = (lambda: number): number => {
    let L = Math.exp(-lambda);
    let k = 0;
    let p = 1.0;
    do {
      k++;
      p *= Math.random();
    } while (p > L && k < 10);
    return k - 1;
  };

  let scoreHome = drawPoisson(expHome);
  let scoreAway = drawPoisson(expAway);

  // Spectacle booster
  if (teamHome.rating > 86 && teamAway.rating > 86 && scoreHome === 0 && scoreAway === 0 && Math.random() < 0.4) {
    scoreHome = Math.random() > 0.5 ? 1 : 2;
    scoreAway = Math.random() > 0.5 ? scoreHome : scoreHome - 1;
  }

  const result: {
    scoreHome: number;
    scoreAway: number;
    penaltiesHome?: number;
    penaltiesAway?: number;
    winnerId?: string;
  } = { scoreHome, scoreAway };

  if (isKnockout) {
    if (scoreHome > scoreAway) {
      result.winnerId = teamHome.id;
    } else if (scoreAway > scoreHome) {
      result.winnerId = teamAway.id;
    } else {
      // Draw in final stages -> simulate penalties shootout
      const pHome = Math.floor(Math.random() * 3) + 3; // 3-5 pens
      let pAway = pHome;
      while (pAway === pHome) {
        pAway = Math.floor(Math.random() * 3) + 3;
      }
      if (Math.random() > 0.5) {
        result.penaltiesHome = Math.max(pHome, pAway) + 1;
        result.penaltiesAway = Math.min(pHome, pAway);
        result.winnerId = teamHome.id;
      } else {
        result.penaltiesHome = Math.min(pHome, pAway);
        result.penaltiesAway = Math.max(pHome, pAway) + 1;
        result.winnerId = teamAway.id;
      }
    }
  }

  return result;
}

/**
 * Encodes the current list-sorted group rank state and knockout predictions to a base64 string.
 */
/**
 * Encodes the current list-sorted group rank state and knockout predictions to a super compact query string.
 * Format: `<groupOrdersStr>-<selectedThirdsStr>-<knockoutMatchesCommaSeparated>`
 * Matches order follows: KO_R32_1..16, KO_R16_1..8, KO_QF_1..4, KO_SF_1..2, KO_TP, KO_F
 */
const COMPRESS_ALPHA = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

function compressBase5(str: string): string {
  let result = "";
  for (let i = 0; i < str.length; i += 2) {
    const c1 = str[i];
    const c2 = str[i + 1] || 'x';
    const v1 = c1 === 'x' ? 4 : (parseInt(c1, 10) || 0);
    const v2 = c2 === 'x' ? 4 : (parseInt(c2, 10) || 0);
    const val = v1 * 5 + v2;
    result += COMPRESS_ALPHA[val];
  }
  return result;
}

function decompressBase5(compressed: string): string {
  let result = "";
  for (let i = 0; i < compressed.length; i++) {
    const char = compressed[i];
    const val = COMPRESS_ALPHA.indexOf(char);
    if (val === -1) {
      result += "xx";
      continue;
    }
    const v1 = Math.floor(val / 5);
    const v2 = val % 5;
    result += (v1 === 4 ? 'x' : v1.toString()) + (v2 === 4 ? 'x' : v2.toString());
  }
  return result;
}

function compressBinary12(str: string): string {
  const first6 = str.slice(0, 6);
  const last6 = str.slice(6, 12);
  const v1 = parseInt(first6, 2) || 0;
  const v2 = parseInt(last6, 2) || 0;
  return COMPRESS_ALPHA[v1] + COMPRESS_ALPHA[v2];
}

function decompressBinary12(compressed: string): string {
  if (compressed.length < 2) return "000000000000";
  const v1 = COMPRESS_ALPHA.indexOf(compressed[0]);
  const v2 = COMPRESS_ALPHA.indexOf(compressed[1]);
  const b1 = (v1 === -1 ? 0 : v1).toString(2).padStart(6, "0");
  const b2 = (v2 === -1 ? 0 : v2).toString(2).padStart(6, "0");
  return b1 + b2;
}

function encodeKnockouts(koParts: string[]): string {
  let result = "";
  for (const part of koParts) {
    if (part === "_") {
      result += "_";
    } else {
      const winnerLetter = part.slice(-1); // 'H' or 'A'
      const numbersPart = part.slice(0, -1);
      const [shStr, saStr] = numbersPart.split("v");
      const sh = Math.min(15, parseInt(shStr, 10) || 0);
      const sa = Math.min(15, parseInt(saStr, 10) || 0);
      result += sh.toString(16) + sa.toString(16) + (winnerLetter === "H" ? "h" : "a");
    }
  }

  // Now perform run-length compression on consecutive "_"
  let compressed = "";
  let i = 0;
  while (i < result.length) {
    if (result[i] === "_") {
      let count = 0;
      while (i < result.length && result[i] === "_") {
        count++;
        i++;
      }
      if (count > 1) {
        compressed += `_${count}`;
      } else {
        compressed += "_";
      }
    } else {
      compressed += result[i];
      i++;
    }
  }
  return compressed;
}

function decodeKnockouts(compressed: string): string[] {
  let expanded = "";
  let i = 0;
  while (i < compressed.length) {
    if (compressed[i] === "_") {
      let j = i + 1;
      let countStr = "";
      while (j < compressed.length && compressed[j] >= "0" && compressed[j] <= "9") {
        countStr += compressed[j];
        j++;
      }
      if (countStr) {
        const count = parseInt(countStr, 10);
        expanded += "_".repeat(count);
        i = j;
      } else {
        expanded += "_";
        i++;
      }
    } else {
      expanded += compressed[i];
      i++;
    }
  }

  const parts: string[] = [];
  let idx = 0;
  while (idx < expanded.length) {
    const char = expanded[idx];
    if (char === "_") {
      parts.push("_");
      idx++;
    } else {
      const shHex = expanded[idx];
      const saHex = expanded[idx + 1];
      const wLetter = expanded[idx + 2];
      idx += 3;

      if (!shHex || !saHex || !wLetter) {
        break;
      }

      const sh = parseInt(shHex, 16);
      const sa = parseInt(saHex, 16);
      const winnerLetter = wLetter === "h" ? "H" : "A";
      parts.push(`${sh}v${sa}${winnerLetter}`);
    }
  }
  return parts;
}

/**
 * Encodes the current list-sorted group rank state and knockout predictions to a super compact query string.
 * Format: `<groupOrdersStr>-<selectedThirdsStr>-<knockoutMatchesCommaSeparated>`
 * Matches order follows: KO_R32_1..16, KO_R16_1..8, KO_QF_1..4, KO_SF_1..2, KO_TP, KO_F
 */
const PERMUTATIONS = [
  [0, 1, 2, 3], [0, 1, 3, 2], [0, 2, 1, 3], [0, 2, 3, 1], [0, 3, 1, 2], [0, 3, 2, 1],
  [1, 0, 2, 3], [1, 0, 3, 2], [1, 2, 0, 3], [1, 2, 3, 0], [1, 3, 0, 2], [1, 3, 2, 0],
  [2, 0, 1, 3], [2, 0, 3, 1], [2, 1, 0, 3], [2, 1, 3, 0], [2, 3, 0, 1], [2, 3, 1, 0],
  [3, 0, 1, 2], [3, 0, 2, 1], [3, 1, 0, 2], [3, 1, 2, 0], [3, 2, 0, 1], [3, 2, 1, 0]
];

class BitWriter {
  private bits: string = "";

  write(val: number, length: number) {
    const bin = val.toString(2).padStart(length, "0");
    this.bits += bin;
  }

  writeBit(bit: number) {
    this.bits += bit ? "1" : "0";
  }

  toBase64(): string {
    let padded = this.bits;
    const rem = padded.length % 6;
    if (rem > 0) {
      padded += "0".repeat(6 - rem);
    }
    
    let result = "";
    for (let i = 0; i < padded.length; i += 6) {
      const chunk = padded.slice(i, i + 6);
      const val = parseInt(chunk, 2);
      result += COMPRESS_ALPHA[val];
    }
    return result;
  }
}

class BitReader {
  private bits: string = "";
  private pos: number = 0;

  constructor(base64: string) {
    for (let i = 0; i < base64.length; i++) {
      const val = COMPRESS_ALPHA.indexOf(base64[i]);
      if (val !== -1) {
        this.bits += val.toString(2).padStart(6, "0");
      }
    }
  }

  read(length: number): number {
    if (this.pos + length > this.bits.length) {
      return 0;
    }
    const chunk = this.bits.slice(this.pos, this.pos + length);
    this.pos += length;
    return parseInt(chunk, 2);
  }

  readBit(): number {
    if (this.pos >= this.bits.length) {
      return 0;
    }
    const bit = this.bits[this.pos] === "1" ? 1 : 0;
    this.pos++;
    return bit;
  }
}

/**
 * Encodes the current list-sorted group rank state and knockout predictions to a super compact query string.
 * Format: `<groupOrdersStr>-<selectedThirdsStr>-<knockoutMatchesCommaSeparated>`
 * Matches order follows: KO_R32_1..16, KO_R16_1..8, KO_QF_1..4, KO_SF_1..2, KO_TP, KO_F
 */
export function encodeBracketState(state: TournamentState): string {
  try {
    const writer = new BitWriter();

    // 1. Group Orders (5 bits per group * 12 = 60 bits)
    const groupList = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L"];
    for (const gid of groupList) {
      const groupData = GROUPS.find((g) => g.id === gid);
      const order = state.groupOrders[gid] || [];
      if (!groupData || order.some(o => o === null)) {
        // State 0: Unranked / empty
        writer.write(0, 5);
      } else {
        const indices = order.map(teamId => groupData.teams.findIndex(t => t.id === teamId));
        if (indices.some(idx => idx === -1)) {
          writer.write(0, 5);
        } else {
          const permIdx = PERMUTATIONS.findIndex(p => p.every((val, idx) => val === indices[idx]));
          if (permIdx === -1) {
            writer.write(0, 5);
          } else {
            writer.write(permIdx + 1, 5);
          }
        }
      }
    }

    // 2. Selected Thirds (12 bits represent groups A to L choice)
    const thirdsList = getThirdPlacedTeams(state.groupOrders);
    for (const gid of groupList) {
      const groupThird = thirdsList.find((t) => {
        const g = GROUPS.find((gr) => gr.teams.some((te) => te.id === t.id));
        return g?.id === gid;
      });
      if (groupThird && state.selectedThirds?.includes(groupThird.id)) {
        writer.writeBit(1);
      } else {
        writer.writeBit(0);
      }
    }

    // 3. Encode knockoutMatches
    const koMap: { [key: string]: any } = {};
    if (Array.isArray(state.knockoutMatches)) {
      state.knockoutMatches.forEach((m) => {
        koMap[m.id] = m;
      });
    } else if (state.knockoutMatches) {
      Object.entries(state.knockoutMatches).forEach(([id, m]) => {
        koMap[id] = m;
      });
    }

    const koIds = [
      ...Array.from({ length: 16 }, (_, i) => `KO_R32_${i + 1}`),
      ...Array.from({ length: 8 }, (_, i) => `KO_R16_${i + 1}`),
      ...Array.from({ length: 4 }, (_, i) => `KO_QF_${i + 1}`),
      ...Array.from({ length: 2 }, (_, i) => `KO_SF_${i + 1}`),
      "KO_TP",
      "KO_F",
    ];

    for (const id of koIds) {
      const m = koMap[id];
      if (!m || m.winnerId === null || m.scoreHome === null || m.scoreAway === null) {
        writer.writeBit(0); // Not predicted
      } else {
        writer.writeBit(1); // Predicted
        const sh = Math.min(15, parseInt(m.scoreHome, 10) || 0);
        const sa = Math.min(15, parseInt(m.scoreAway, 10) || 0);
        writer.write(sh, 4);
        writer.write(sa, 4);
        const winnerLetter = m.winnerId === m.homeTeam?.id ? 0 : 1;
        writer.writeBit(winnerLetter);
      }
    }

    return writer.toBase64();
  } catch (error) {
    console.error("Failed to encode bracket state:", error);
    return "";
  }
}

/**
 * Decodes compressed url or old base64 code back into TournamentState.
 */
export function decodeBracketState(code: string): TournamentState | null {
  try {
    if (!code) return null;

    const groupList = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L"];

    // Support legacy and newer formats with hyphens
    if (code.includes("-")) {
      const parts = code.split("-");
      if (parts.length < 3) return null;

      let groupOrdersStr = parts[0];
      let selectedThirdsStr = parts[1];
      let knockoutStr = parts[2];

      const isNewPacked = groupOrdersStr.length === 24 && selectedThirdsStr.length === 2;

      if (isNewPacked) {
        groupOrdersStr = decompressBase5(groupOrdersStr);
        selectedThirdsStr = decompressBinary12(selectedThirdsStr);
      }

      // 1. Decode groupOrders
      const groupOrders: { [groupId: string]: (string | null)[] } = {};
      for (let gIdx = 0; gIdx < groupList.length; gIdx++) {
        const gid = groupList[gIdx];
        const groupData = GROUPS.find((g) => g.id === gid);
        const slice = groupOrdersStr.slice(gIdx * 4, gIdx * 4 + 4);

        const order: (string | null)[] = [];
        if (!groupData) {
          groupOrders[gid] = [null, null, null, null];
          continue;
        }
        for (let i = 0; i < 4; i++) {
          const char = slice[i];
          if (char === "x" || !char) {
            order.push(null);
          } else {
            const teamIdx = parseInt(char, 10);
            const team = groupData.teams[teamIdx];
            order.push(team ? team.id : null);
          }
        }
        groupOrders[gid] = order;
      }

      // 2. Decode selectedThirds
      const selectedThirds: string[] = [];
      const thirdsList = getThirdPlacedTeams(groupOrders);
      for (let gIdx = 0; gIdx < groupList.length; gIdx++) {
        const char = selectedThirdsStr[gIdx];
        if (char === "1" && thirdsList[gIdx]) {
          selectedThirds.push(thirdsList[gIdx].id);
        }
      }

      // 3. Decode knockoutMatches
      const knockoutMatches: TournamentState["knockoutMatches"] = {};
      const koIds = [
        ...Array.from({ length: 16 }, (_, i) => `KO_R32_${i + 1}`),
        ...Array.from({ length: 8 }, (_, i) => `KO_R16_${i + 1}`),
        ...Array.from({ length: 4 }, (_, i) => `KO_QF_${i + 1}`),
        ...Array.from({ length: 2 }, (_, i) => `KO_SF_${i + 1}`),
        "KO_TP",
        "KO_F",
      ];

      let matchParts: string[] = [];
      if (isNewPacked) {
        matchParts = decodeKnockouts(knockoutStr);
      } else {
        const rawParts = knockoutStr.split(",");
        for (const part of rawParts) {
          if (part.startsWith("_") && part.length > 1) {
            const count = parseInt(part.slice(1), 10);
            for (let j = 0; j < count; j++) {
              matchParts.push("_");
            }
          } else {
            matchParts.push(part);
          }
        }
      }

      koIds.forEach((id, idx) => {
        const part = matchParts[idx] || "_";
        if (part === "_") {
          knockoutMatches[id] = {
            scoreHome: null,
            scoreAway: null,
            winnerId: null,
          };
        } else {
          const winnerLetter = part.slice(-1); // "H" or "A"
          const numbersPart = part.slice(0, -1);
          const [shStr, saStr] = numbersPart.split("v");
          const sh = parseInt(shStr, 10);
          const sa = parseInt(saStr, 10);

          knockoutMatches[id] = {
            scoreHome: isNaN(sh) ? null : sh,
            scoreAway: isNaN(sa) ? null : sa,
            penaltiesHome: (winnerLetter === "H" && sh === sa) ? 5 : (winnerLetter === "A" && sh === sa) ? 4 : undefined,
            penaltiesAway: (winnerLetter === "H" && sh === sa) ? 4 : (winnerLetter === "A" && sh === sa) ? 5 : undefined,
            winnerId: winnerLetter === "H" ? "HOME" : "AWAY",
          };
        }
      });

      return { groupOrders, selectedThirds, knockoutMatches };
    }

    // Checking if it is the legacy JSON Base64 format
    try {
      const rawUnicodeStr = atob(code);
      if (rawUnicodeStr.trim().startsWith("{")) {
        const jsonStr = decodeURIComponent(rawUnicodeStr);
        const parsed = JSON.parse(jsonStr);

        const groupOrders: { [groupId: string]: string[] } = parsed.g || {};
        const selectedThirds: string[] = parsed.t3 || [];
        const knockoutMatches: TournamentState["knockoutMatches"] = {};

        if (parsed.k) {
          Object.entries(parsed.k).forEach(([matchId, match]: [string, any]) => {
            knockoutMatches[matchId] = {
              scoreHome: match.sh ?? null,
              scoreAway: match.sa ?? null,
              penaltiesHome: match.ph ?? undefined,
              penaltiesAway: match.pa ?? undefined,
              winnerId: match.w ?? null,
            };
          });
        }

        return { groupOrders, selectedThirds, knockoutMatches };
      }
    } catch (e) {
      // Not legacy JSON base64 format, proceed to new packed parsing
    }

    // New unified high-density packed binary format!
    const reader = new BitReader(code);

    // 1. Decode groupOrders (5 bits per group * 12 = 60 bits)
    const groupOrders: { [groupId: string]: (string | null)[] } = {};
    for (const gid of groupList) {
      const groupData = GROUPS.find((g) => g.id === gid);
      const stateIdx = reader.read(5);
      if (stateIdx === 0 || !groupData) {
        groupOrders[gid] = [null, null, null, null];
      } else {
        const perm = PERMUTATIONS[stateIdx - 1] || [0, 1, 2, 3];
        const order = perm.map((idx) => groupData.teams[idx]?.id || null);
        groupOrders[gid] = order;
      }
    }

    // 2. Decode selectedThirds (12 bits)
    const selectedThirds: string[] = [];
    const thirdsList = getThirdPlacedTeams(groupOrders);
    for (let gIdx = 0; gIdx < groupList.length; gIdx++) {
      const isSelected = reader.readBit();
      if (isSelected && thirdsList[gIdx]) {
        selectedThirds.push(thirdsList[gIdx].id);
      }
    }

    // 3. Decode knockoutMatches
    const knockoutMatches: TournamentState["knockoutMatches"] = {};
    const koIds = [
      ...Array.from({ length: 16 }, (_, i) => `KO_R32_${i + 1}`),
      ...Array.from({ length: 8 }, (_, i) => `KO_R16_${i + 1}`),
      ...Array.from({ length: 4 }, (_, i) => `KO_QF_${i + 1}`),
      ...Array.from({ length: 2 }, (_, i) => `KO_SF_${i + 1}`),
      "KO_TP",
      "KO_F",
    ];

    for (const id of koIds) {
      const isPredicted = reader.readBit();
      if (!isPredicted) {
        knockoutMatches[id] = {
          scoreHome: null,
          scoreAway: null,
          winnerId: null,
        };
      } else {
        const sh = reader.read(4);
        const sa = reader.read(4);
        const winnerSide = reader.readBit(); // 0 for Home, 1 for Away

        knockoutMatches[id] = {
          scoreHome: sh,
          scoreAway: sa,
          penaltiesHome: (winnerSide === 0 && sh === sa) ? 5 : (winnerSide === 1 && sh === sa) ? 4 : undefined,
          penaltiesAway: (winnerSide === 0 && sh === sa) ? 4 : (winnerSide === 1 && sh === sa) ? 5 : undefined,
          winnerId: winnerSide === 0 ? "HOME" : "AWAY",
        };
      }
    }

    return { groupOrders, selectedThirds, knockoutMatches };
  } catch (error) {
    console.error("Failed to decode bracket state:", error);
    return null;
  }
}

/**
 * Solves the backtracking constraint puzzle to assign the best 8 third-placed team qualifiers
 * to the 8 group winners (A, B, D, E, G, I, K, L) according to valid 3rd place guidelines.
 */
export function assignThirdPlacedMatchups(
  top8Thirds: { team: Team; groupId: string }[]
): { [winnerGroup: string]: Team } {
  const winners = ["A", "B", "D", "E", "G", "I", "K", "L"];
  const allowedGroups: { [winner: string]: string[] } = {
    A: ["C", "E", "F", "H", "I"],
    B: ["E", "F", "G", "I", "J"],
    D: ["B", "E", "F", "I", "J"],
    E: ["A", "B", "C", "D", "F"],
    G: ["A", "E", "H", "I", "J"],
    I: ["C", "D", "F", "G", "H"],
    K: ["D", "E", "I", "J", "L"],
    L: ["E", "H", "I", "J", "K"],
  };

  const result: { [winnerGroup: string]: Team } = {};
  const usedTeamIds = new Set<string>();

  function dfs(index: number): boolean {
    if (index === winners.length) return true;
    const w = winners[index];
    const allowed = allowedGroups[w];

    for (const entry of top8Thirds) {
      if (usedTeamIds.has(entry.team.id)) continue;
      if (allowed.includes(entry.groupId)) {
        result[w] = entry.team;
        usedTeamIds.add(entry.team.id);
        if (dfs(index + 1)) return true;
        usedTeamIds.delete(entry.team.id);
        delete result[w];
      }
    }
    return false;
  }

  if (dfs(0)) {
    return result;
  }

  // Backup fallback picker to make sure it NEVER fails or creates duplicates:
  const backupResult: { [winnerGroup: string]: Team } = {};
  const assignedIds = new Set<string>();
  
  for (const w of winners) {
    let candidate = top8Thirds.find(
      (e) => !assignedIds.has(e.team.id) && e.groupId !== w && allowedGroups[w].includes(e.groupId)
    );
    if (!candidate) {
      candidate = top8Thirds.find(
        (e) => !assignedIds.has(e.team.id) && e.groupId !== w
      );
    }
    if (!candidate) {
      candidate = top8Thirds.find(
        (e) => !assignedIds.has(e.team.id)
      );
    }
    if (candidate) {
      backupResult[w] = candidate.team;
      assignedIds.add(candidate.team.id);
    }
  }
  return backupResult;
}

/**
 * Pairs Round of 32 matches from top 2 and best 8 third-place spots of each of the 12 groups.
 */
export function reconstructKnockoutBaseMatches(
  groupOrders: { [groupId: string]: (string | null)[] },
  customThirds?: string[]
): { homeTeam: Team | null; awayTeam: Team | null }[] {
  // Check if every group has been fully decided (all 4 slots are non-null)
  const allGroupsComplete = GROUPS.every((g) => {
    const order = groupOrders[g.id];
    return order && order[0] !== null && order[1] !== null && order[2] !== null && order[3] !== null;
  });

  if (!allGroupsComplete) {
    // Return 16 empty matches
    return Array.from({ length: 16 }, () => ({ homeTeam: null, awayTeam: null }));
  }

  const standings: { [groupId: string]: GroupStanding[] } = {};

  // 1. Calculate standings for all groups
  for (const group of GROUPS) {
    standings[group.id] = calculateStandings(group, groupOrders[group.id]);
  }

  // 2. Identify top 2 and candidate 3rds for each group
  const topTeams: { [groupId: string]: { first: Team | null; second: Team | null; third: Team | null } } = {};
  for (const group of GROUPS) {
    const s = standings[group.id];
    const order = groupOrders[group.id] || [];
    const firstId = order[0];
    const secondId = order[1];
    const thirdId = order[2];
    
    const first = firstId ? group.teams.find((t) => t.id === firstId) || null : null;
    const second = secondId ? group.teams.find((t) => t.id === secondId) || null : null;
    const third = thirdId ? group.teams.find((t) => t.id === thirdId) || null : null;

    topTeams[group.id] = { first, second, third };
  }

  // 3. Extract the 12 candidate third-place teams and evaluate their standing parameters
  const thirdPlaceStandingList: { team: Team; groupId: string; standing: GroupStanding }[] = [];
  for (const group of GROUPS) {
    const s = standings[group.id];
    const thirdStanding = s[2];
    if (thirdStanding) {
      thirdPlaceStandingList.push({
        team: thirdStanding.team,
        groupId: group.id,
        standing: thirdStanding,
      });
    }
  }

  // Sort candidates by World Cup tiebreak rules (Points, Goal Diff, Goals For, Alphabetical name fallback)
  thirdPlaceStandingList.sort((a, b) => {
    if (b.standing.points !== a.standing.points) {
      return b.standing.points - a.standing.points;
    }
    if (b.standing.goalDifference !== a.standing.goalDifference) {
      return b.standing.goalDifference - a.standing.goalDifference;
    }
    if (b.standing.goalsFor !== a.standing.goalsFor) {
      return b.standing.goalsFor - a.standing.goalsFor;
    }
    return a.team.name.localeCompare(b.team.name);
  });

  let top8Thirds: { team: Team; groupId: string; standing: GroupStanding }[] = [];

  if (customThirds && customThirds.length === 8) {
    const customSet = new Set(customThirds);
    top8Thirds = thirdPlaceStandingList.filter((item) => customSet.has(item.team.id));
  } else {
    // Elegant fallback to top 8 candidates sorted by group criteria, avoiding blank bracket states
    top8Thirds = thirdPlaceStandingList.slice(0, 8);
  }

  // 4. Run the matching backtracking algorithm for the 8 qualifying third-placed teams
  const thirdsMatchups = assignThirdPlacedMatchups(top8Thirds);

  // 5. Construct the 16 base matches of the Round of 32
  const r32Matches: { homeTeam: Team | null; awayTeam: Team | null }[] = [
    { homeTeam: topTeams["A"].second, awayTeam: topTeams["B"].second }, // Match 1 (A2 vs B2)
    { homeTeam: topTeams["C"].first, awayTeam: topTeams["F"].second },  // Match 2 (C1 vs F2)
    { homeTeam: topTeams["E"].first, awayTeam: thirdsMatchups["E"] || null }, // Match 3 (E1 vs 3rd)
    { homeTeam: topTeams["F"].first, awayTeam: topTeams["C"].second },  // Match 4 (F1 vs C2)
    { homeTeam: topTeams["E"].second, awayTeam: topTeams["I"].second }, // Match 5 (E2 vs I2)
    { homeTeam: topTeams["I"].first, awayTeam: thirdsMatchups["I"] || null }, // Match 6 (I1 vs 3rd)
    { homeTeam: topTeams["A"].first, awayTeam: thirdsMatchups["A"] || null }, // Match 7 (A1 vs 3rd)
    { homeTeam: topTeams["L"].first, awayTeam: thirdsMatchups["L"] || null }, // Match 8 (L1 vs 3rd)
    { homeTeam: topTeams["G"].first, awayTeam: thirdsMatchups["G"] || null }, // Match 9 (G1 vs 3rd)
    { homeTeam: topTeams["D"].first, awayTeam: thirdsMatchups["D"] || null }, // Match 10 (D1 vs 3rd)
    { homeTeam: topTeams["H"].first, awayTeam: topTeams["J"].second },  // Match 11 (H1 vs J2)
    { homeTeam: topTeams["K"].second, awayTeam: topTeams["L"].second }, // Match 12 (K2 vs L2)
    { homeTeam: topTeams["B"].first, awayTeam: thirdsMatchups["B"] || null }, // Match 13 (B1 vs 3rd)
    { homeTeam: topTeams["D"].second, awayTeam: topTeams["G"].second }, // Match 14 (D2 vs G2)
    { homeTeam: topTeams["J"].first, awayTeam: topTeams["H"].second },  // Match 15 (J1 vs H2)
    { homeTeam: topTeams["K"].first, awayTeam: thirdsMatchups["K"] || null }, // Match 16 (K1 vs 3rd)
  ];

  return r32Matches;
}

/**
 * Gets all 12 current third-place teams from the 12 groups in their current state.
 */
export function getThirdPlacedTeams(groupOrders: { [groupId: string]: (string | null)[] }): Team[] {
  const thirds: Team[] = [];
  for (const group of GROUPS) {
    const standings = calculateStandings(group, groupOrders[group.id]);
    if (standings[2]) {
      thirds.push(standings[2].team);
    }
  }
  return thirds;
}

/**
 * Calculates current automatic qualifying top 8 third-place team IDs.
 */
export function getAutoThirdPlacedTeamIds(groupOrders: { [groupId: string]: (string | null)[] }): string[] {
  const standings: { [groupId: string]: GroupStanding[] } = {};
  for (const group of GROUPS) {
    standings[group.id] = calculateStandings(group, groupOrders[group.id]);
  }
  const thirdPlaceStandingList: { team: Team; standing: GroupStanding }[] = [];
  for (const group of GROUPS) {
    const s = standings[group.id];
    const thirdStanding = s[2];
    if (thirdStanding) {
      thirdPlaceStandingList.push({
        team: thirdStanding.team,
        standing: thirdStanding,
      });
    }
  }
  // Sort candidates by World Cup tiebreak rules
  thirdPlaceStandingList.sort((a, b) => {
    if (b.standing.points !== a.standing.points) {
      return b.standing.points - a.standing.points;
    }
    if (b.standing.goalDifference !== a.standing.goalDifference) {
      return b.standing.goalDifference - a.standing.goalDifference;
    }
    if (b.standing.goalsFor !== a.standing.goalsFor) {
      return b.standing.goalsFor - a.standing.goalsFor;
    }
    return a.team.name.localeCompare(b.team.name);
  });

  return thirdPlaceStandingList.slice(0, 8).map((item) => item.team.id);
}
