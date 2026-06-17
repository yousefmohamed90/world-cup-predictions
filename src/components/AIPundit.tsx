/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { Pundit, PunditId, PunditResponse, Match } from "../types";
import { PUNDITS } from "../data";
import { Sparkles, MessageSquare, ShieldAlert, Cpu, CheckCircle } from "lucide-react";

interface AIPunditProps {
  matches: Match[];
  onGenerateReport: (punditId: PunditId) => Promise<void>;
  punditResponse: PunditResponse | null;
  loading: boolean;
}

export default function AIPundit({
  matches,
  onGenerateReport,
  punditResponse,
  loading,
}: AIPunditProps) {
  const [selectedPunditId, setSelectedPunditId] = React.useState<PunditId>("cynic");

  // Determine if tournament has a predicted winner in the bracket
  const finalMatch = matches.find((m) => m.id === "KO_F");
  const tournamentWinnerId = finalMatch?.winnerId;
  const tournamentWinner = tournamentWinnerId
    ? tournamentWinnerId === finalMatch?.homeTeam?.id
      ? finalMatch?.homeTeam
      : finalMatch?.awayTeam
    : null;

  const isBracketComplete = tournamentWinner !== null;

  const activePundit = PUNDITS.find((p) => p.id === selectedPunditId) || PUNDITS[0];

  // Funny loader messages specific to selected pundit
  const getLoaderMessage = (): string => {
    switch (selectedPunditId) {
      case "cynic":
        return "Sir Roy Sterling is clearing his throat, pouring a warm tea, and muttering about modern haircuts...";
      case "hype":
        return "Zack Spark is setting up 4 cameras, screaming into his mic, and editing thumbnails for absolute cinema...";
      case "tactician":
        return "Professor Gegenpress is compiling statistical grids, mapping zonal overlays, and auditing low-block xG metrics...";
      case "oracle":
        return "Madame Celeste is aligning the high-vibrational tarot, lighting incense, and channeling spiritual football energies...";
      default:
        return "Summoning your expert football analyst from the AI booth...";
    }
  };

  return (
    <div id="ai-pundit-container" className="space-y-8 animate-fadeIn">
      {/* Introduction text */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-2xl bg-slate-900/40 border border-slate-800/80 backdrop-blur-md">
        <div className="space-y-1">
          <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-400 animate-pulse" />
            AI Expert Pundit Booth
          </h2>
          <p className="text-xs text-slate-400">
            Submit your full simulation to our studio panel of legendary pundits. They'll study your predictions and deliver a custom review!
          </p>
        </div>
        <div className="text-[11px] font-mono p-2 rounded-lg bg-slate-950/40 text-slate-400 border border-slate-850">
          POWERED BY <span className="text-emerald-400 font-bold">gemini-3.5-flash</span>
        </div>
      </div>

      {/* Select Pundit section */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono">
          Choose Your Pundit Analyst
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {PUNDITS.map((pundit) => {
            const isSelected = selectedPunditId === pundit.id;
            return (
              <div
                key={pundit.id}
                onClick={() => setSelectedPunditId(pundit.id)}
                className={`p-4 rounded-xl border text-left cursor-pointer transition-all flex flex-col justify-between space-y-4 ${
                  isSelected
                    ? "bg-[#1e293b]/80 border-amber-500/40 shadow-xl shadow-amber-500/5 ring-1 ring-amber-500/20"
                    : "bg-slate-900/30 border-slate-800 hover:border-slate-700/60"
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-2.5">
                    <span className="text-3xl p-1 bg-slate-950/40 rounded-lg">{pundit.avatar}</span>
                    <div>
                      <h4 className="text-xs font-bold text-white tracking-tight">{pundit.name}</h4>
                      <p className="text-[10px] text-amber-500 font-medium">{pundit.role}</p>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug line-clamp-3">
                    {pundit.description}
                  </p>
                </div>
                <div className="pt-2 border-t border-slate-800/40 italic text-[10px] text-slate-500">
                  "{pundit.quote}"
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Action Zone: Trigger analysis or block if incomplete */}
      <div className="p-6 bg-slate-950/45 border border-slate-800/50 rounded-2xl flex flex-col items-center justify-center text-center space-y-4 shadow-inner">
        {isBracketComplete ? (
          <>
            <div className="p-3 bg-emerald-500/10 rounded-full border border-emerald-500/20 text-emerald-400 animate-bounce">
              <CheckCircle className="w-6 h-6" />
            </div>
            <div className="space-y-1 max-w-lg">
              <h4 className="text-sm font-bold text-slate-150">Bracket predictions complete!</h4>
              <p className="text-xs text-slate-400">
                You have predicted a full tournament up to the champion (
                <span className="font-bold text-emerald-400">
                  {tournamentWinner?.emoji} {tournamentWinner?.name}
                </span>
                ). The panel is ready to weigh in.
              </p>
            </div>
            <button
              id="get-pundit-report-btn"
              disabled={loading}
              onClick={() => onGenerateReport(selectedPunditId)}
              className="flex items-center gap-2.5 px-6 py-3 font-semibold text-xs text-[#0f172a] bg-gradient-to-r from-amber-400 via-yellow-400 to-emerald-400 rounded-xl hover:brightness-110 disabled:opacity-40 select-none active:scale-95 transition-all cursor-pointer shadow-lg shadow-amber-500/10 font-bold uppercase tracking-wider"
            >
              <Cpu className="w-4 h-4" />
              {loading ? "Generating Report..." : `Get ${activePundit.name}'s Report`}
            </button>
          </>
        ) : (
          <>
            <div className="p-3 bg-amber-500/10 rounded-full border border-amber-500/20 text-amber-500">
              <ShieldAlert className="w-6 h-6 animate-pulse" />
            </div>
            <div className="space-y-1 max-w-md">
              <h4 className="text-sm font-bold text-amber-400">Prediction Bracket incomplete</h4>
              <p className="text-xs text-slate-400 leading-normal">
                You must complete your predictions all the way to the Grand Finals before calling the Pundits. Fill in all group and bracket scores first!
              </p>
            </div>
          </>
        )}
      </div>

      {/* Loading overlay / response visual */}
      {loading && (
        <div id="ai-loading-screen" className="p-8 rounded-2xl bg-slate-900/20 border border-slate-800/60 flex flex-col items-center justify-center space-y-4">
          <div className="relative w-16 h-16">
            {/* Spinning loading ball */}
            <div className="absolute inset-0 border-4 border-slate-800 rounded-full"></div>
            <div className="absolute inset-0 border-4 border-t-amber-400 rounded-full animate-spin"></div>
            <div className="absolute inset-4 bg-slate-950 rounded-full flex items-center justify-center text-xl">
              ⚽
            </div>
          </div>
          <div className="max-w-md text-center space-y-2">
            <h4 className="text-xs font-mono font-bold tracking-widest text-[#00ff88] uppercase">
              STUDIO FEED LIVE
            </h4>
            <p className="text-xs text-slate-300 font-medium animate-pulse leading-relaxed">
              {getLoaderMessage()}
            </p>
          </div>
        </div>
      )}

      {/* Generated Report output */}
      {punditResponse && !loading && punditResponse.punditId === selectedPunditId && (
        <div
          id="pundit-report-card"
          className="p-6 md:p-8 rounded-2xl bg-[#0f172a]/80 border border-amber-500/20 shadow-xl space-y-6 relative overflow-hidden"
        >
          {/* Subtle ambient accent background glow */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />

          {/* Report Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-800 pb-4 gap-4">
            <div className="flex items-center gap-3">
              <span className="text-4xl p-2 bg-slate-950/70 rounded-xl border border-slate-800">
                {activePundit.avatar}
              </span>
              <div>
                <h3 className="text-lg font-bold text-white">{activePundit.name}'s Official Verdict</h3>
                <p className="text-xs text-amber-500">{activePundit.role}</p>
              </div>
            </div>
            <span className="self-start sm:self-center px-3 py-1 font-mono text-[9px] font-bold text-[#00ffcc] tracking-wider uppercase bg-[#163a3c] border border-emerald-900 rounded-full">
              Commentary Stream Connected
            </span>
          </div>

          {/* Report Sections */}
          <div className="space-y-6 text-slate-300 text-sm leading-relaxed font-sans">
            {/* Personal Introduction */}
            <div className="space-y-1 bg-slate-950/20 p-4 rounded-xl border border-slate-900">
              <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                <MessageSquare className="w-3.5 h-3.5 text-amber-450" /> Introductory Remarks
              </h4>
              <p className="italic text-slate-200">"{punditResponse.introduction}"</p>
            </div>

            {/* Group Stage Breakdown */}
            <div className="space-y-1.5">
              <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400">
                Group Stage Audit
              </h4>
              <p className="text-slate-300">{punditResponse.groupStageAnalysis}</p>
            </div>

            {/* Knockout Brackets detail */}
            <div className="space-y-1.5">
              <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400">
                Bracket Progressions Analysis
              </h4>
              <p className="text-slate-300">{punditResponse.knockoutAnalysis}</p>
            </div>

            {/* Final Verdict highlight */}
            <div className="space-y-2 bg-gradient-to-r from-amber-950/15 to-slate-900/20 border-l-4 border-amber-500 p-4 rounded-r-xl">
              <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-amber-400">
                The Trophy Verdict
              </h4>
              <p className="text-slate-100 font-medium">{punditResponse.finalVerdict}</p>
            </div>

            {/* Shockers and flops */}
            <div className="space-y-1 border-t border-slate-800/50 pt-4">
              <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400">
                Surprise Packages & Flops
              </h4>
              <p className="text-slate-300">{punditResponse.surprises}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
