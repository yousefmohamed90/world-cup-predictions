/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Team {
  id: string; // e.g. "ARG"
  name: string; // e.g. "Argentina"
  emoji: string; // flag emoji e.g. "🇦🇷"
  rating: number; // 60-95, represents team strength
  primaryColor: string; // Tailwind hex color, e.g. "#43A047"
  secondaryColor: string; // Optional accent color
}

export interface Group {
  id: string; // "A" | "B" | "C" | "D" | "E" | "F" | "G" | "H"
  name: string; // "Group A", etc.
  teams: Team[];
}

export interface Match {
  id: string; // e.g. "G_A_1" or "KO_R16_1"
  type: "group" | "knockout";
  group?: string; // "A".."H"
  homeTeam: Team | null; // null if knockout and not yet determined
  awayTeam: Team | null;
  scoreHome: number | null;
  scoreAway: number | null;
  extraTimeHome?: number | null;
  extraTimeAway?: number | null;
  penaltiesHome?: number | null;
  penaltiesAway?: number | null;
  winnerId?: string | null; // For knockouts, specifies which team goes through
}

export interface GroupStanding {
  team: Team;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
}

export interface KnockoutRound {
  id: "R16" | "QF" | "SF" | "TP" | "F";
  name: string;
  matches: Match[];
}

export interface TournamentState {
  groupOrders: { [groupId: string]: (string | null)[] }; // Array of team IDs in order: 1st, 2nd, 3rd, 4th (can be null if position empty)
  selectedThirds?: string[]; // Array of custom-selected 3rd-placed team IDs
  knockoutMatches: {
    [matchId: string]: {
      scoreHome: number | null;
      scoreAway: number | null;
      penaltiesHome?: number | null;
      penaltiesAway?: number | null;
      winnerId: string | null;
    };
  };
}

export type PunditId = "cynic" | "hype" | "tactician" | "oracle";

export interface Pundit {
  id: PunditId;
  name: string;
  avatar: string;
  role: string;
  description: string;
  quote: string;
}

export interface PunditResponse {
  punditId: PunditId;
  introduction: string;
  groupStageAnalysis: string;
  knockoutAnalysis: string;
  finalVerdict: string;
  surprises: string;
}
