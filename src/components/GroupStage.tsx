/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { Group, Team } from "../types";
import { Trophy, Sparkles, RotateCcw, BarChart2, ChevronDown } from "lucide-react";
import { getTeamFlagUrl, getThirdPlacedTeams, TEAM_WORLD_RANKINGS } from "../utils/prediction";

interface GroupStageProps {
  groups: Group[];
  groupOrders: { [groupId: string]: (string | null)[] };
  selectedThirds: string[];
  isGroupsCompletable: boolean;
  onToggleThirdTeam: (teamId: string) => void;
  onResetThirds: () => void;
  onAutoPickThirds: () => void;
  onGroupOrderChange: (groupId: string, newOrder: (string | null)[]) => void;
  onResetGroup: (groupId: string) => void;
  onNavigateTab?: (tab: "GROUPS" | "KNOCKOUTS") => void;
}

export default function GroupStage({
  groups,
  groupOrders,
  selectedThirds,
  isGroupsCompletable,
  onToggleThirdTeam,
  onResetThirds,
  onAutoPickThirds,
  onGroupOrderChange,
  onResetGroup,
  onNavigateTab,
}: GroupStageProps) {
  const [activeGroupTab, setActiveGroupTab] = React.useState<string>("ALL");

  // Handles placing a team directly into a numbered slot from the dropdown choice
  const handleSelectTeam = (groupId: string, positionIndex: number, selectedTeamId: string | null) => {
    const currentOrder = [...(groupOrders[groupId] || [null, null, null, null])];

    if (selectedTeamId === null) {
      // Clear this slot
      currentOrder[positionIndex] = null;
    } else {
      // If this team was already selected in another slot, clear that previous slot
      const prevIndex = currentOrder.indexOf(selectedTeamId);
      if (prevIndex !== -1) {
        currentOrder[prevIndex] = null;
      }
      currentOrder[positionIndex] = selectedTeamId;
    }

    onGroupOrderChange(groupId, currentOrder);
  };

  // Clicking on a team flag card at the top (shortcut: toggles / assigns to next empty slot)
  const handleFlagClick = (groupId: string, teamId: string) => {
    const currentOrder = [...(groupOrders[groupId] || [null, null, null, null])];
    const prevIndex = currentOrder.indexOf(teamId);

    if (prevIndex !== -1) {
      // Already selected in a slot -> deselect it (remove it)
      currentOrder[prevIndex] = null;
    } else {
      // Find the first empty slot (null) and assign it
      const firstEmptyIndex = currentOrder.indexOf(null);
      if (firstEmptyIndex !== -1) {
        currentOrder[firstEmptyIndex] = teamId;
      }
    }

    onGroupOrderChange(groupId, currentOrder);
  };

  return (
    <div id="group-stage-container" className="space-y-6">
      
      {/* Premium Header following the layout of the screenshot but with "colors as u made" */}
      <div className="flex flex-col md:flex-row md:items-end justify-between border-b-2 border-slate-800/80 pb-6 gap-4">
        <div className="space-y-1">
          {/* BRACKET CHALLENGE text in corner */}
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-4 bg-gradient-to-t from-orange-500 to-amber-400 rounded" />
            <h4 className="text-xs font-black tracking-widest text-slate-400 font-mono uppercase bg-gradient-to-r from-slate-200 to-slate-400 bg-clip-text">
              BRACKET CHALLENGE
            </h4>
          </div>
          <p className="text-[10px] text-amber-500/85 font-mono uppercase tracking-wider font-semibold">
            48 TEAMS
          </p>
        </div>
        
        {/* GROUP STAGE capital header */}
        <div className="text-left md:text-right font-sans">
          <h1 className="text-4xl md:text-5xl font-black tracking-tighter text-white uppercase bg-gradient-to-b from-slate-105 to-slate-350">
            GROUP STAGE
          </h1>
          <p className="text-[11px] text-slate-400 font-medium mt-1 max-w-md md:ml-auto">
            Tap a flag card on top to fill the next slot, or tap any assigned team item downstairs to clear it.
          </p>
        </div>
      </div>

      {/* Group Navigation Tabs */}
      <div className="flex overflow-x-auto pb-1.5 scrollbar-none gap-2 border-b border-slate-850">
        <button
          key="ALL"
          onClick={() => setActiveGroupTab("ALL")}
          className={`px-4 py-2 text-xs font-mono tracking-wider uppercase font-bold rounded-xl transition-all whitespace-nowrap cursor-pointer ${
            activeGroupTab === "ALL"
              ? "bg-amber-450/15 text-amber-400 border border-amber-500/25 shadow-md shadow-amber-500/5"
              : "text-slate-450 hover:text-slate-100 hover:bg-slate-800/40"
          }`}
        >
          All 12 Groups
        </button>
        {groups.map((g) => (
          <button
            key={g.id}
            onClick={() => setActiveGroupTab(g.id)}
            className={`px-3 py-2 text-xs font-mono uppercase font-bold rounded-xl transition-all cursor-pointer ${
              activeGroupTab === g.id
                ? "bg-amber-450/15 text-amber-400 border border-amber-500/25 shadow-md"
                : "text-slate-550 hover:text-slate-100 hover:bg-slate-800/40"
            }`}
          >
            Group {g.id}
          </button>
        ))}
      </div>

      {/* 12-Group Render Grid based perfectly on the screenshot */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {groups
          .filter((g) => activeGroupTab === "ALL" || activeGroupTab === g.id)
          .map((group) => {
            const currentOrder = groupOrders[group.id] || [null, null, null, null];

            return (
              <div
                key={group.id}
                id={`group-card-${group.id}`}
                className="flex flex-col bg-slate-900/40 border border-slate-800/80 rounded-2xl overflow-hidden shadow-xl hover:border-slate-700/60 transition-all group"
              >
                {/* Header (FIFA styled top banner with colors matches but premium dark style) */}
                <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-slate-950/45">
                  <span className="text-[11px] font-black tracking-widest text-slate-200 uppercase font-mono">
                    GROUP {group.id}
                  </span>
                  <BarChart2 className="w-3.5 h-3.5 text-slate-500 stroke-[2.5]" />
                </div>

                {/* Country Flags reference row from the screenshot */}
                <div className="grid grid-cols-4 gap-1.5 p-3.5 bg-slate-950/20 border-b border-slate-850/60">
                  {group.teams.map((t) => {
                    const isSelected = currentOrder.includes(t.id);
                    const orderIndex = currentOrder.indexOf(t.id);

                    return (
                      <button
                        key={t.id}
                        onClick={() => handleFlagClick(group.id, t.id)}
                        className={`flex flex-col items-center justify-center p-2 rounded-lg border transition-all cursor-pointer ${
                          isSelected
                            ? "bg-amber-500/10 border-amber-500/40 scale-[1.02] shadow-inner"
                            : "bg-slate-900/50 border-slate-800/45 hover:border-slate-700/80"
                        }`}
                        title={`${t.name} - Tap to toggle position`}
                      >
                        <span className="relative w-8 h-5.5 flex items-center justify-center overflow-hidden rounded bg-slate-950/30 shrink-0 shadow-sm border border-slate-800/40">
                          <img
                            src={getTeamFlagUrl(t.id)}
                            alt={t.name}
                            className="object-cover w-full h-full"
                            referrerPolicy="no-referrer"
                          />
                          {isSelected && (
                            <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-amber-500 rounded-full flex items-center justify-center text-[8px] text-slate-950 font-black shadow-sm">
                              {orderIndex + 1}
                            </span>
                          )}
                        </span>
                        <span className={`text-[9px] font-mono font-bold uppercase mt-1.5 tracking-wider ${
                          isSelected ? "text-amber-450" : "text-slate-400"
                        }`}>
                          {t.id}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Numbered Position Slots (1 to 4) */}
                <div className="bg-white flex-grow flex flex-col justify-start">
                  {[0, 1, 2, 3].map((index) => {
                    const selectedTeamId = currentOrder[index];
                    const selectedTeam = selectedTeamId ? group.teams.find((t) => t.id === selectedTeamId) : null;

                    if (selectedTeam) {
                      return (
                        <button
                          key={index}
                          onClick={() => handleSelectTeam(group.id, index, null)}
                          className="flex items-center w-full bg-white hover:bg-slate-50 border-b border-slate-100 last:border-0 px-3.5 py-2.5 text-left text-slate-900 font-sans cursor-pointer transition-all hover:scale-[1.01] active:scale-[0.99] select-none"
                          title="Click to remove from positions"
                        >
                          <span className="w-4 font-mono text-[11px] font-bold text-slate-500 mr-2.5 shrink-0">
                            {index + 1}
                          </span>
                          <span className="w-6 h-4 mr-2.5 flex items-center shrink-0 overflow-hidden rounded bg-slate-100 border border-slate-200 shadow-sm">
                            <img
                              src={getTeamFlagUrl(selectedTeam.id)}
                              alt={selectedTeam.name}
                              className="object-cover w-full h-full"
                              referrerPolicy="no-referrer"
                            />
                          </span>
                          <span className="text-[11px] font-black uppercase text-slate-800 tracking-wide truncate">
                            {selectedTeam.name.toUpperCase()}
                          </span>
                        </button>
                      );
                    } else {
                      return (
                        <div
                          key={index}
                          className="flex items-center w-full h-[38.5px] px-3.5 border-b border-slate-100 last:border-0 text-slate-400 font-mono text-xs"
                        >
                          -
                        </div>
                      );
                    }
                  })}
                </div>

                {/* Footer Controls matching the screenshot's circular reset and play buttons */}
                <div className="flex items-center justify-center py-2.5 bg-slate-950/35 border-t border-slate-850/60">
                  <button
                    onClick={() => onResetGroup(group.id)}
                    title="Reset Group positions"
                    className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-755 text-slate-400 hover:text-slate-200 flex items-center justify-center transition-all hover:scale-105 active:scale-95 cursor-pointer border border-slate-700/40 shadow-sm"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
      </div>

      {/* Custom Third Place Selection Card based perfectly on the screenshot */}
      {activeGroupTab === "ALL" && (
        isGroupsCompletable ? (
          <div className="flex flex-col bg-slate-900/40 border border-slate-800/85 rounded-2xl overflow-hidden shadow-2xl max-w-lg mx-auto w-full mt-10">
            {/* Section banner */}
            <div className="flex items-center justify-between px-5 py-4 bg-slate-950/65 border-b border-slate-800">
              <div className="space-y-1">
                <h3 className="text-[13px] font-black tracking-widest text-slate-150 uppercase font-sans">
                  PICK THE BEST THIRD-PLACED TEAMS
                </h3>
                <p className="text-[10px] text-slate-400 font-mono tracking-wide">
                  Select exactly 8 teams to qualify for knockouts
                </p>
              </div>
              <span className="text-xl font-black font-mono text-amber-400 bg-slate-950 border border-slate-800 px-3 py-1 rounded-xl shadow-inner shrink-0 leading-none">
                {selectedThirds.length} <span className="text-slate-500 text-xs font-semibold">/ 8</span>
              </span>
            </div>

            {/* Table column headers */}
            <div className="flex items-center px-4 py-2 bg-slate-950/25 border-b border-slate-850 text-[10px] font-mono uppercase tracking-wider text-slate-500 font-bold">
              <div className="w-12 text-center">WR</div>
              <div className="h-3 border-l border-slate-800 mx-2" />
              <div className="flex-grow pl-1">Team</div>
              <div className="w-12 text-right pr-2">Check</div>
            </div>

            {/* List items */}
            <div className="bg-white divide-y divide-slate-100 flex-grow">
              {(() => {
                const thirdsList = getThirdPlacedTeams(groupOrders).sort((a, b) => {
                  const rankA = TEAM_WORLD_RANKINGS[a.id] || 999;
                  const rankB = TEAM_WORLD_RANKINGS[b.id] || 999;
                  return rankA - rankB;
                });

                return thirdsList.map((team) => {
                  const isChecked = selectedThirds.includes(team.id);
                  const isLimitReached = selectedThirds.length >= 8 && !isChecked;

                  return (
                    <button
                      key={team.id}
                      onClick={() => onToggleThirdTeam(team.id)}
                      disabled={isLimitReached}
                      className={`flex items-center w-full px-4 py-2.5 text-left transition-all select-none cursor-pointer last:border-b-0 ${
                        isLimitReached 
                          ? "opacity-50 cursor-not-allowed bg-slate-50/50" 
                          : "hover:bg-slate-50 active:bg-slate-100"
                      }`}
                    >
                      {/* WR column label */}
                      <div className="w-12 text-center text-xs font-bold text-slate-500 font-mono">
                        {TEAM_WORLD_RANKINGS[team.id] || "--"}
                      </div>

                      {/* Column Separator line */}
                      <div className="h-6 border-l border-slate-200 mx-2" />

                      {/* Team Flag + capitalized name */}
                      <div className="flex items-center flex-grow pl-1">
                        <span className="w-6 h-4 mr-3 flex items-center shrink-0 overflow-hidden rounded bg-slate-150 border border-slate-200 shadow-sm">
                          <img
                            src={getTeamFlagUrl(team.id)}
                            alt={team.name}
                            className="object-cover w-full h-full"
                            referrerPolicy="no-referrer"
                          />
                        </span>
                        <span className="text-[11px] font-black uppercase text-slate-800 tracking-wide select-none">
                          {team.name.toUpperCase()}
                        </span>
                      </div>

                      {/* Large stylized Checked/Unchecked round circular indicator */}
                      <div className="w-12 flex justify-end pr-2 shrink-0">
                        <div
                          className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${
                            isChecked
                              ? "border-amber-500 bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-md shadow-orange-500/10"
                              : "border-slate-300 hover:border-slate-400 bg-white"
                          }`}
                        >
                          {isChecked && (
                            <svg className="w-3.5 h-3.5 stroke-current stroke-[3] fill-none" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                            </svg>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                });
              })()}
            </div>

            {/* Footer Controls matching the page style but localized to card */}
            <div className="flex items-center justify-center py-3 bg-slate-950/35 border-t border-slate-800/80 gap-3">
              <button
                onClick={onResetThirds}
                title="Deselect all third places"
                className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-305 hover:text-slate-100 flex items-center gap-1.5 text-xs font-bold transition-all hover:scale-[1.02] active:scale-95 cursor-pointer border border-slate-705/40 shadow-sm"
              >
                <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
                <span>Reset Selections</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center p-8 bg-slate-900/15 border border-dashed border-slate-800/70 rounded-2xl max-w-lg mx-auto w-full mt-10 text-center space-y-3">
            <div className="w-10 h-10 rounded-full bg-slate-950 border border-slate-850 flex items-center justify-center">
              <Trophy className="w-4 h-4 text-slate-500" />
            </div>
            <div className="space-y-1">
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-widest font-sans">
                Third-Place Qualifiers Selection Locked
              </h4>
              <p className="text-[11px] text-slate-400 max-w-xs font-mono leading-relaxed">
                Complete predictions for all 12 group stages to display and select the third-placed wildcards.
              </p>
            </div>
          </div>
        )
      )}



      {/* Go to Knockout CTA Button */}
      {isGroupsCompletable && selectedThirds.length === 8 && onNavigateTab && (
        <div className="flex justify-center items-center pt-2 pb-6 animate-bounce">
          <button
            onClick={() => onNavigateTab("KNOCKOUTS")}
            className="flex items-center gap-3 px-8 py-4 rounded-full text-xs font-bold tracking-widest uppercase text-slate-950 bg-gradient-to-r from-yellow-400 via-amber-450 to-orange-500 hover:brightness-110 active:scale-95 transition-all cursor-pointer shadow-xl shadow-amber-500/20 border border-amber-300"
          >
            <span>GO TO KNOCKOUTS</span>
            <span className="text-sm font-black text-slate-950 font-mono">🏆 ➔</span>
          </button>
        </div>
      )}

    </div>
  );
}
