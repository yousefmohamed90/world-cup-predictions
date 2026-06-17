/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { Match, Team } from "../types";
import { ShieldAlert, RotateCcw, HelpCircle, Trophy, Check, Share2 } from "lucide-react";
import { getTeamFlagUrl } from "../utils/prediction";

interface KnockoutStageProps {
  matches: Match[];
  onKnockoutMatchUpdate: (
    matchId: string,
    scoreHome: number | null,
    scoreAway: number | null,
    winnerId: string | null,
    penaltiesHome?: number | null,
    penaltiesAway?: number | null
  ) => void;
  onResetKnockouts: () => void;
  isGroupsCompletable: boolean; // True if all 48 group matches are played
  onShare?: () => void;
  onPlayAgain?: () => void;
}

export default function KnockoutStage({
  matches,
  onKnockoutMatchUpdate,
  onResetKnockouts,
  isGroupsCompletable,
  onShare,
  onPlayAgain,
}: KnockoutStageProps) {
  const [activeTab, setActiveTab] = React.useState<"ALL" | "R32" | "R16" | "QF" | "SF" | "FINAL">("ALL");

  // Group matches by round id
  const r32Matches = matches.filter((m) => m.id.startsWith("KO_R32_"));
  const r16Matches = matches.filter((m) => m.id.startsWith("KO_R16_"));
  const qfMatches = matches.filter((m) => m.id.startsWith("KO_QF_"));
  const sfMatches = matches.filter((m) => m.id.startsWith("KO_SF_"));
  const finalMatch = matches.find((m) => m.id === "KO_F");
  const tpMatch = matches.find((m) => m.id === "KO_TP");
  const champions = finalMatch?.winnerId
    ? finalMatch.winnerId === finalMatch.homeTeam?.id
      ? finalMatch.homeTeam
      : finalMatch.awayTeam
    : null;

  const renderTeamRow = (
    match: Match,
    team: Team | null,
    placeholderName: string,
    isHome: boolean
  ) => {
    if (!team) {
      return (
        <div className="flex items-center justify-between py-2.5 px-3.5 bg-slate-950/20 rounded-xl text-slate-500 italic text-xs font-mono border border-dashed border-slate-800/45">
          <span>{placeholderName}</span>
          <span className="text-[10px] opacity-60">Pending</span>
        </div>
      );
    }

    const isWinner = match.winnerId === team.id;
    const isLoser = match.winnerId !== null && match.winnerId !== team.id;
    const currentScore = isHome ? match.scoreHome : match.scoreAway;

    return (
      <div
        onClick={() => {
          // Simply click a team to select them as winner and advance them instantly!
          // We set scoreHome and scoreAway to 1-0 or 0-1 respectively to keep any downstream data/AI happy.
          const nextScoreHome = isHome ? 1 : 0;
          const nextScoreAway = isHome ? 0 : 1;
          onKnockoutMatchUpdate(match.id, nextScoreHome, nextScoreAway, team.id, null, null);
        }}
        className={`flex items-center justify-between p-3 rounded-xl cursor-pointer transition-all border ${
          isWinner
            ? "bg-amber-500/10 border-amber-500/40 text-amber-200 shadow-md shadow-amber-500/5 font-semibold"
            : isLoser
            ? "bg-slate-950/20 border-transparent opacity-40 text-slate-500"
            : "bg-slate-900/60 border-slate-800 hover:border-slate-700/60 text-slate-300 hover:bg-slate-850"
        }`}
      >
        <div className="flex items-center gap-3 truncate">
          <span className="w-6.5 h-4 flex items-center shrink-0 overflow-hidden rounded bg-slate-950/20 border border-slate-700/30 shadow-sm" role="img" aria-label={team.name}>
            <img
              src={getTeamFlagUrl(team.id)}
              alt={team.name}
              className="object-cover w-full h-full"
              referrerPolicy="no-referrer"
            />
          </span>
          <div className="flex flex-col truncate justify-center">
            <span className="truncate text-xs font-bold">{team.name}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Decorative score representation from simulation */}
          {currentScore !== null && (
            <span className={`px-2 py-0.5 rounded font-mono text-xs font-bold ${
              isWinner ? "bg-amber-950 text-amber-400 border border-amber-900/40" : "bg-slate-950 text-slate-500"
            }`}>
              {currentScore}
            </span>
          )}

          {/* Golden Checkmark indicating selection */}
          {isWinner ? (
            <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-amber-400 text-slate-900">
              <Check className="w-3.5 h-3.5 stroke-[3]" />
            </span>
          ) : (
            <span className="w-5 h-5 rounded-full border border-slate-700/50 hover:border-amber-400/40 transition-colors" />
          )}
        </div>
      </div>
    );
  };

  const renderMatchCard = (match: Match, pHomeName: string, pAwayName: string, title?: string) => {
    const isFilled = match.winnerId !== null;
    const bothTeamsReady = match.homeTeam !== null && match.awayTeam !== null;

    return (
      <div
        id={`ko-card-${match.id}`}
        className={`p-3 bg-slate-900/40 border rounded-2xl backdrop-blur-sm transition-all text-slate-200 shadow-xl space-y-2.5 ${
          isFilled ? "border-amber-500/25" : bothTeamsReady ? "border-slate-700/60" : "border-slate-800/80"
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="text-[9px] text-slate-400 font-mono font-bold tracking-wider uppercase">
            {title || match.id.replace("KO_", "").replace("_", " #")}
          </span>
          {match.winnerId && (
            <span className="text-[9px] font-bold text-amber-450 uppercase flex items-center gap-1 bg-amber-950/20 border border-amber-900/40 rounded-full px-2 py-0.5">
              Winner Selected
            </span>
          )}
        </div>

        <div className="space-y-1.5">
          {renderTeamRow(match, match.homeTeam, pHomeName, true)}
          {renderTeamRow(match, match.awayTeam, pAwayName, false)}
        </div>

        {/* Instructive call-to-action if match hasn't been predicted yet */}
        {bothTeamsReady && !isFilled && (
          <div className="text-center py-1 bg-slate-950/25 rounded-lg border border-slate-850/50">
            <span className="text-[9px] text-amber-400/80 font-mono font-bold flex items-center justify-center gap-1 animate-pulse">
              👈 Click a team to advance
            </span>
          </div>
        )}
      </div>
    );
  };

  return (
    <div id="knockout-stage-container" className="space-y-6">
      {/* Warning Banner if Group stage isn't completed */}
      {!isGroupsCompletable && (
        <div className="flex items-start gap-3 p-4 rounded-xl border border-dashed border-amber-500/25 bg-amber-500/5 text-amber-200">
          <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs space-y-1">
            <h4 className="font-bold text-amber-300">Group predictions incomplete</h4>
            <p className="text-slate-400 leading-relaxed">
              Knockout fixtures propagate directly from the Group standings. Complete predictions for all 48 group matches to unlock the full knockout tree.
            </p>
          </div>
        </div>
      )}

      {/* Control Actions bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 rounded-xl bg-[#1e293b]/70 border border-slate-700/60 backdrop-blur-sm">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
            <Trophy className="w-5 h-5 text-yellow-400" />
            Knockout Bracket Prediction
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Predict the knockout stages! Simply click on any national team row to select them as the winner and advance them to the next round.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            id="reset-knockouts-btn"
            onClick={onResetKnockouts}
            className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-300 bg-slate-800 border border-slate-700/80 rounded-lg hover:bg-slate-700 hover:text-white active:scale-95 transition-all"
          >
            <RotateCcw className="w-4 h-4" />
            Reset Tree
          </button>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex overflow-x-auto pb-2 scrollbar-none gap-2 border-b border-slate-800">
        <button
          onClick={() => setActiveTab("ALL")}
          className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all whitespace-nowrap shrink-0 ${
            activeTab === "ALL"
              ? "bg-slate-800 text-amber-400 border border-slate-700"
              : "text-slate-400 hover:text-white hover:bg-slate-900"
          }`}
        >
          Full Tree
        </button>
        <button
          onClick={() => setActiveTab("R32")}
          className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all whitespace-nowrap shrink-0 ${
            activeTab === "R32"
              ? "bg-slate-800 text-amber-400 border border-slate-700"
              : "text-slate-400 hover:text-white hover:bg-slate-900"
          }`}
        >
          Round of 32
        </button>
        <button
          onClick={() => setActiveTab("R16")}
          className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all whitespace-nowrap shrink-0 ${
            activeTab === "R16"
              ? "bg-slate-800 text-amber-400 border border-slate-700"
              : "text-slate-400 hover:text-white hover:bg-slate-900"
          }`}
        >
          Round of 16
        </button>
        <button
          onClick={() => setActiveTab("QF")}
          className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all whitespace-nowrap shrink-0 ${
            activeTab === "QF"
              ? "bg-slate-800 text-amber-400 border border-slate-700"
              : "text-slate-400 hover:text-white hover:bg-slate-900"
          }`}
        >
          Quarter-Finals
        </button>
        <button
          onClick={() => setActiveTab("SF")}
          className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all whitespace-nowrap shrink-0 ${
            activeTab === "SF"
              ? "bg-slate-800 text-amber-400 border border-slate-700"
              : "text-slate-400 hover:text-white hover:bg-slate-900"
          }`}
        >
          Semi-Finals
        </button>
        <button
          onClick={() => setActiveTab("FINAL")}
          className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all whitespace-nowrap shrink-0 ${
            activeTab === "FINAL"
              ? "bg-slate-800 text-amber-400 border border-slate-700"
              : "text-slate-400 hover:text-white hover:bg-slate-900"
          }`}
        >
          The Finals
        </button>
      </div>

      {/* Bracket Tree Layout renderer */}
      <div className="overflow-x-auto pb-4 scrollbar-thin">
        {activeTab === "ALL" ? (
          /* Multi-column grid connecting flow visualizer */
          <div className="flex gap-6 min-w-[1400px] justify-between p-4 bg-slate-950/20 rounded-2xl border border-slate-800/40">
            {/* Column 1: Round of 32 (16 games) */}
            <div className="flex-1 flex flex-col justify-around gap-2 py-2">
              <h3 className="text-center font-mono font-bold text-[10px] uppercase text-slate-500 mb-2 border-b border-slate-800/60 pb-1">
                Round of 32
              </h3>
              {renderMatchCard(r32Matches[0], "Runner-up Group A", "Runner-up Group B", "Match #1 (A2 vs B2)")}
              {renderMatchCard(r32Matches[1], "Leader Group C", "Runner-up Group F", "Match #2 (C1 vs F2)")}
              {renderMatchCard(r32Matches[2], "Leader Group E", "Best 3rd-placed Team", "Match #3 (E1 vs 3rd)")}
              {renderMatchCard(r32Matches[3], "Leader Group F", "Runner-up Group C", "Match #4 (F1 vs C2)")}
              {renderMatchCard(r32Matches[4], "Runner-up Group E", "Runner-up Group I", "Match #5 (E2 vs I2)")}
              {renderMatchCard(r32Matches[5], "Leader Group I", "Best 3rd-placed Team", "Match #6 (I1 vs 3rd)")}
              {renderMatchCard(r32Matches[6], "Leader Group A", "Best 3rd-placed Team", "Match #7 (A1 vs 3rd)")}
              {renderMatchCard(r32Matches[7], "Leader Group L", "Best 3rd-placed Team", "Match #8 (L1 vs 3rd)")}
              {renderMatchCard(r32Matches[8], "Leader Group G", "Best 3rd-placed Team", "Match #9 (G1 vs 3rd)")}
              {renderMatchCard(r32Matches[9], "Leader Group D", "Best 3rd-placed Team", "Match #10 (D1 vs 3rd)")}
              {renderMatchCard(r32Matches[10], "Leader Group H", "Runner-up Group J", "Match #11 (H1 vs J2)")}
              {renderMatchCard(r32Matches[11], "Runner-up Group K", "Runner-up Group L", "Match #12 (K2 vs L2)")}
              {renderMatchCard(r32Matches[12], "Leader Group B", "Best 3rd-placed Team", "Match #13 (B1 vs 3rd)")}
              {renderMatchCard(r32Matches[13], "Runner-up Group D", "Runner-up Group G", "Match #14 (D2 vs G2)")}
              {renderMatchCard(r32Matches[14], "Leader Group J", "Runner-up Group H", "Match #15 (J1 vs H2)")}
              {renderMatchCard(r32Matches[15], "Leader Group K", "Best 3rd-placed Team", "Match #16 (K1 vs 3rd)")}
            </div>

            <div className="w-4 flex flex-col justify-around text-slate-700 select-none text-center">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="text-sm font-semibold opacity-40">➔</div>
              ))}
            </div>

            {/* Column 2: Round of 16 (8 games) */}
            <div className="flex-1 flex flex-col justify-around gap-4 py-2">
              <h3 className="text-center font-mono font-bold text-[10px] uppercase text-slate-500 mb-2 border-b border-slate-800/60 pb-1">
                Round of 16
              </h3>
              {renderMatchCard(r16Matches[0], "Winner Match 1", "Winner Match 3", "Match #17")}
              {renderMatchCard(r16Matches[1], "Winner Match 2", "Winner Match 5", "Match #18")}
              {renderMatchCard(r16Matches[2], "Winner Match 4", "Winner Match 6", "Match #19")}
              {renderMatchCard(r16Matches[3], "Winner Match 7", "Winner Match 8", "Match #20")}
              {renderMatchCard(r16Matches[4], "Winner Match 11", "Winner Match 12", "Match #21")}
              {renderMatchCard(r16Matches[5], "Winner Match 9", "Winner Match 10", "Match #22")}
              {renderMatchCard(r16Matches[6], "Winner Match 13", "Winner Match 15", "Match #23")}
              {renderMatchCard(r16Matches[7], "Winner Match 14", "Winner Match 16", "Match #24")}
            </div>

            <div className="w-4 flex flex-col justify-around text-slate-700 select-none text-center">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="text-sm font-semibold opacity-40">➔</div>
              ))}
            </div>

            {/* Column 3: Quarter-finals (4 games) */}
            <div className="flex-1 flex flex-col justify-around gap-8 py-4">
              <h3 className="text-center font-mono font-bold text-[10px] uppercase text-slate-500 mb-2 border-b border-slate-800/60 pb-1">
                Quarter-Finals
              </h3>
              {renderMatchCard(qfMatches[0], "Winner Match 17", "Winner Match 18")}
              {renderMatchCard(qfMatches[1], "Winner Match 21", "Winner Match 22")}
              {renderMatchCard(qfMatches[2], "Winner Match 19", "Winner Match 20")}
              {renderMatchCard(qfMatches[3], "Winner Match 23", "Winner Match 24")}
            </div>

            <div className="w-4 flex flex-col justify-around text-slate-700 select-none text-center">
              {[...Array(2)].map((_, i) => (
                <div key={i} className="text-sm font-semibold opacity-40">➔</div>
              ))}
            </div>

            {/* Column 4: Semi-finals (2 games) */}
            <div className="flex-1 flex flex-col justify-around gap-12 py-8">
              <h3 className="text-center font-mono font-bold text-[10px] uppercase text-slate-500 mb-2 border-b border-slate-800/60 pb-1">
                Semi-Finals
              </h3>
              {renderMatchCard(sfMatches[0], "Winner QF 1", "Winner QF 2")}
              {renderMatchCard(sfMatches[1], "Winner QF 3", "Winner QF 4")}
            </div>

            <div className="w-4 flex flex-col justify-around text-slate-700 select-none text-center">
              <div className="text-sm font-semibold opacity-40">➔</div>
            </div>

            {/* Column 5: Third Place and World Cup Final */}
            <div className="flex-1 flex flex-col justify-center gap-16 py-12">
              <div className="space-y-12">
                <div>
                  <h3 className="text-center font-mono font-bold text-[10px] uppercase text-amber-500 border-b border-amber-950 pb-1 mb-2">
                    🏆 The Championship Final
                  </h3>
                  {finalMatch && renderMatchCard(finalMatch, "Winner Semi-Final 1", "Winner Semi-Final 2", "World Cup Final")}

                  {champions && (
                    <div className="mt-4 p-5 bg-gradient-to-b from-amber-500/15 via-[#181105] to-emerald-500/10 border border-amber-500/40 rounded-2xl text-center space-y-4 animate-fadeIn relative overflow-hidden shadow-2xl">
                      <div className="absolute inset-0 bg-gradient-to-t from-transparent via-amber-500/5 to-transparent pointer-events-none" />
                      
                      <div className="text-[10px] font-black text-amber-450 uppercase tracking-widest font-mono">
                        👑 Predicted Champion
                      </div>
                      
                      <div className="flex flex-col items-center justify-center gap-1.5 relative z-10 animate-pulse-subtle">
                        <span className="w-16 h-10.5 flex items-center justify-center overflow-hidden rounded-xl bg-slate-950/60 border-2 border-amber-500/30 shadow-lg">
                          <img
                            src={getTeamFlagUrl(champions.id)}
                            alt={champions.name}
                            className="object-cover w-full h-full"
                            referrerPolicy="no-referrer"
                          />
                        </span>
                        <span className="text-base font-black text-white uppercase tracking-wider mt-2 bg-gradient-to-b from-white to-slate-200 bg-clip-text text-transparent">
                          {champions.name}
                        </span>
                      </div>

                      <div className="space-y-2 relative z-10 mt-3 pt-1 border-t border-slate-800/60">
                        {onShare && (
                          <button
                            onClick={onShare}
                            className="w-full flex items-center justify-center gap-1.5 py-2.5 px-4 text-xs font-black tracking-wider uppercase text-slate-950 bg-gradient-to-r from-amber-400 to-yellow-450 hover:brightness-110 active:scale-95 transition-all shadow-md shadow-amber-500/10 rounded-xl cursor-pointer"
                          >
                            <Share2 className="w-3.5 h-3.5 text-slate-950 stroke-[2.5]" />
                            <span>Share Result</span>
                          </button>
                        )}
                        {onPlayAgain && (
                          <button
                            onClick={onPlayAgain}
                            className="w-full flex items-center justify-center gap-1.5 py-2.5 px-4 text-xs font-black tracking-wider uppercase text-slate-330 hover:text-white bg-slate-800/80 hover:bg-slate-750 border border-slate-700/60 rounded-xl active:scale-95 transition-all cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5 text-slate-400 stroke-[2.5]" />
                            <span>Play Again</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <h3 className="text-center font-mono font-bold text-[10px] uppercase text-slate-500 border-b border-slate-850 pb-1 mb-2">
                    🥉 Third-Place Playoff
                  </h3>
                  {tpMatch && renderMatchCard(tpMatch, "Loser Semi-Final 1", "Loser Semi-Final 2", "Third Place Playoff")}
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Single Panel Round Render View */
          <div className="p-4 bg-slate-950/20 rounded-2xl border border-slate-800/40">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {activeTab === "R32" &&
                r32Matches.map((m, i) =>
                  renderMatchCard(m, "Team 1", "Team 2", `Round of 32 #${i + 1}`)
                )}
              {activeTab === "R16" &&
                r16Matches.map((m, i) =>
                  renderMatchCard(m, "Winner Match", "Winner Match", `Round of 16 #${i + 1}`)
                )}
              {activeTab === "QF" &&
                qfMatches.map((m, i) =>
                  renderMatchCard(m, "Winner Match", "Winner Match", `Quarter-Final #${i + 1}`)
                )}
              {activeTab === "SF" &&
                sfMatches.map((m, i) =>
                  renderMatchCard(m, "Winner QF", "Winner QF", `Semi-Final #${i + 1}`)
                )}
              {activeTab === "FINAL" && (
                <>
                  {finalMatch && renderMatchCard(finalMatch, "Winner SF 1", "Winner SF 2", "The Grand Final")}
                  {tpMatch && renderMatchCard(tpMatch, "Loser SF 1", "Loser SF 2", "3rd Place Playoff")}
                  {champions && (
                    <div className="col-span-full mt-3 p-5 bg-gradient-to-br from-amber-500/15 via-[#181105]/95 to-emerald-500/10 border border-amber-500/45 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-5 shadow-2xl text-left animate-fadeIn">
                      <div className="space-y-1.5">
                        <span className="text-[10px] uppercase font-mono font-bold tracking-widest text-amber-400">
                          👑 Predicted Champion
                        </span>
                        <h3 className="text-lg font-black text-white flex items-center gap-3">
                          <span className="w-10 h-6.5 flex items-center shrink-0 overflow-hidden rounded bg-slate-950/40 border border-slate-700/40 shadow-md" role="img" aria-label={champions.name}>
                            <img
                              src={getTeamFlagUrl(champions.id)}
                              alt={champions.name}
                              className="object-cover w-full h-full"
                              referrerPolicy="no-referrer"
                            />
                          </span>
                          <span className="tracking-wide uppercase text-sm mt-0.5">{champions.name}</span>
                        </h3>
                        <p className="text-[11px] text-slate-400 font-medium leading-relaxed max-w-sm">
                          Your chosen predicted winner of the 2026 FIFA World Cup! Invite friends to challenge your score.
                        </p>
                      </div>
                      
                      <div className="flex flex-col sm:flex-row items-center gap-2.5 w-full sm:w-auto">
                        {onShare && (
                          <button
                            onClick={onShare}
                            className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-3 text-xs font-black tracking-wider uppercase text-slate-950 bg-gradient-to-r from-amber-400 to-yellow-450 hover:brightness-110 active:scale-95 transition-all shadow-lg shadow-amber-500/10 rounded-xl cursor-pointer"
                          >
                            <Share2 className="w-3.5 h-3.5 text-slate-950 stroke-[2.5]" />
                            Share Result
                          </button>
                        )}
                        {onPlayAgain && (
                          <button
                            onClick={onPlayAgain}
                            className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-3 text-xs font-black tracking-wider uppercase text-slate-330 hover:text-white bg-slate-800/80 hover:bg-slate-750 border border-slate-700/60 rounded-xl active:scale-95 transition-all cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5 text-slate-400 stroke-[2.5]" />
                            Play Again
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
