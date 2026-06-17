/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState, useRef } from "react";
import { Match, Team, PunditId, PunditResponse } from "./types";
import { GROUPS, PUNDITS } from "./data";
import {
  calculateStandings,
  simulateMatch,
  encodeBracketState,
  decodeBracketState,
  reconstructKnockoutBaseMatches,
  getAutoThirdPlacedTeamIds,
  getTeamFlagUrl,
} from "./utils/prediction";

import GroupStage from "./components/GroupStage";
import KnockoutStage from "./components/KnockoutStage";
import AIPundit from "./components/AIPundit";

import {
  Trophy,
  Share2,
  ListTodo,
  RefreshCw,
  GitBranch,
  Sparkles,
  Clipboard,
  CheckCircle,
  Info,
  X,
  RotateCcw,
} from "lucide-react";

export default function App() {
  const [activeTab, setActiveTab] = useState<"GROUPS" | "KNOCKOUTS">("GROUPS");

  // Group Positions State: { [groupId]: (string | null)[] (ordered team IDs) }
  const [groupOrders, setGroupOrders] = useState<{ [groupId: string]: (string | null)[] }>(() => {
    const initialOrders: { [groupId: string]: (string | null)[] } = {};
    GROUPS.forEach((g) => {
      initialOrders[g.id] = [null, null, null, null];
    });
    return initialOrders;
  });

  // Custom Selected Third-placed Teams: string[]
  const [selectedThirds, setSelectedThirds] = useState<string[]>([]);

  // Knockout Matches State
  const [knockoutMatches, setKnockoutMatches] = useState<Match[]>(() => {
    const koIds = [
      ...Array.from({ length: 16 }, (_, i) => `KO_R32_${i + 1}`),
      ...Array.from({ length: 8 }, (_, i) => `KO_R16_${i + 1}`),
      ...Array.from({ length: 4 }, (_, i) => `KO_QF_${i + 1}`),
      ...Array.from({ length: 2 }, (_, i) => `KO_SF_${i + 1}`),
      "KO_TP",
      "KO_F",
    ];
    return koIds.map((id) => ({
      id,
      type: "knockout",
      homeTeam: null,
      awayTeam: null,
      scoreHome: null,
      scoreAway: null,
    }));
  });

  const [punditResponse, setPunditResponse] = useState<PunditResponse | null>(null);
  const [loadingPundit, setLoadingPundit] = useState(false);
  const [punditError, setPunditError] = useState<string | null>(null);

  // Sharing states
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [shareUrl, setShareUrl] = useState("");
  const [copiedNotification, setCopiedNotification] = useState(false);
  const [loadedFromShare, setLoadedFromShare] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const hasLoadedRef = useRef(false);

  // Determine completeness of predictions:
  const isGroupsCompletable = GROUPS.every((g) => {
    const order = groupOrders[g.id];
    return order && order[0] !== null && order[1] !== null && order[2] !== null && order[3] !== null;
  });

  // Determine current predicted gold medal champion
  const finalMatch = knockoutMatches.find((m) => m.id === "KO_F");
  const champions = finalMatch?.winnerId
    ? finalMatch.winnerId === finalMatch.homeTeam?.id
      ? finalMatch.homeTeam
      : finalMatch.awayTeam
    : null;

  // Sync and Propagate Knockout Bracket tree as group stages and knockout scores shift
  const propagateTree = (
    gOrders: { [groupId: string]: (string | null)[] }, 
    kMatches: Match[],
    thirds?: string[]
  ): Match[] => {
    const nextKO = JSON.parse(JSON.stringify(kMatches)) as Match[];

    // Helper: get winner of a specific match index in nextKO
    const getWinnerOfMatch = (idx: number): Team | null => {
      const match = nextKO[idx];
      if (!match || !match.winnerId) return null;
      let realWinnerId = match.winnerId;
      if (realWinnerId === "HOME") realWinnerId = match.homeTeam?.id || "HOME";
      if (realWinnerId === "AWAY") realWinnerId = match.awayTeam?.id || "AWAY";
      return realWinnerId === match.homeTeam?.id ? match.homeTeam : match.awayTeam;
    };

    // Helper: get loser of a specific match index in nextKO
    const getLoserOfMatch = (idx: number): Team | null => {
      const match = nextKO[idx];
      if (!match || !match.winnerId) return null;
      let realWinnerId = match.winnerId;
      if (realWinnerId === "HOME") realWinnerId = match.homeTeam?.id || "HOME";
      if (realWinnerId === "AWAY") realWinnerId = match.awayTeam?.id || "AWAY";
      return realWinnerId === match.homeTeam?.id ? match.awayTeam : match.homeTeam;
    };

    // Helper: update team and clear scores on difference
    const updateGameTeams = (
      targetIdx: number,
      newHome: Team | null,
      newAway: Team | null
    ) => {
      const matchObj = nextKO[targetIdx];
      if (!matchObj) return;

      const homeChange = matchObj.homeTeam?.id !== newHome?.id;
      const awayChange = matchObj.awayTeam?.id !== newAway?.id;

      matchObj.homeTeam = newHome;
      matchObj.awayTeam = newAway;

      if (homeChange || awayChange) {
        matchObj.scoreHome = null;
        matchObj.scoreAway = null;
        matchObj.winnerId = null;
        matchObj.penaltiesHome = null;
        matchObj.penaltiesAway = null;
      } else {
        if (matchObj.winnerId === "HOME" && matchObj.homeTeam) {
          matchObj.winnerId = matchObj.homeTeam.id;
        } else if (matchObj.winnerId === "AWAY" && matchObj.awayTeam) {
          matchObj.winnerId = matchObj.awayTeam.id;
        }
      }
    };

    // 1. Resolve R32 from groups
    const standingsList = reconstructKnockoutBaseMatches(gOrders, thirds !== undefined ? thirds : selectedThirds);
    if (standingsList) {
      for (let i = 0; i < 16; i++) {
        const oldHome = nextKO[i].homeTeam;
        const oldAway = nextKO[i].awayTeam;

        nextKO[i].homeTeam = standingsList[i]?.homeTeam || null;
        nextKO[i].awayTeam = standingsList[i]?.awayTeam || null;

        // Reset scores if teams changed
        if (oldHome?.id !== nextKO[i].homeTeam?.id || oldAway?.id !== nextKO[i].awayTeam?.id) {
          nextKO[i].scoreHome = null;
          nextKO[i].scoreAway = null;
          nextKO[i].winnerId = null;
          nextKO[i].penaltiesHome = null;
          nextKO[i].penaltiesAway = null;
        }
      }
    } else {
      // Clear all teams if groups incomplete
      for (let i = 0; i < nextKO.length; i++) {
        nextKO[i].homeTeam = null;
        nextKO[i].awayTeam = null;
        nextKO[i].scoreHome = null;
        nextKO[i].scoreAway = null;
        nextKO[i].winnerId = null;
        nextKO[i].penaltiesHome = null;
        nextKO[i].penaltiesAway = null;
      }
      return nextKO;
    }

    // 2. Propagate R16 (indexes 16 to 23)
    // KO_R16_1: Winner Match 1 (idx 0) vs Winner Match 3 (idx 2)
    updateGameTeams(16, getWinnerOfMatch(0), getWinnerOfMatch(2));
    // KO_R16_2: Winner Match 2 (idx 1) vs Winner Match 5 (idx 4)
    updateGameTeams(17, getWinnerOfMatch(1), getWinnerOfMatch(4));
    // KO_R16_3: Winner Match 4 (idx 3) vs Winner Match 6 (idx 5)
    updateGameTeams(18, getWinnerOfMatch(3), getWinnerOfMatch(5));
    // KO_R16_4: Winner Match 7 (idx 6) vs Winner Match 8 (idx 7)
    updateGameTeams(19, getWinnerOfMatch(6), getWinnerOfMatch(7));
    // KO_R16_5: Winner Match 11 (idx 10) vs Winner Match 12 (idx 11)
    updateGameTeams(20, getWinnerOfMatch(10), getWinnerOfMatch(11));
    // KO_R16_6: Winner Match 9 (idx 8) vs Winner Match 10 (idx 9)
    updateGameTeams(21, getWinnerOfMatch(8), getWinnerOfMatch(9));
    // KO_R16_7: Winner Match 13 (idx 12) vs Winner Match 15 (idx 14)
    updateGameTeams(22, getWinnerOfMatch(12), getWinnerOfMatch(14));
    // KO_R16_8: Winner Match 14 (idx 13) vs Winner Match 16 (idx 15)
    updateGameTeams(23, getWinnerOfMatch(13), getWinnerOfMatch(15));

    // 3. Propagate QF (indexes 24 to 27)
    // KO_QF_1: Winner R16_1 (idx 16) vs Winner R16_2 (idx 17)
    updateGameTeams(24, getWinnerOfMatch(16), getWinnerOfMatch(17));
    // KO_QF_2: Winner R16_5 (idx 20) vs Winner R16_6 (idx 21)
    updateGameTeams(25, getWinnerOfMatch(20), getWinnerOfMatch(21));
    // KO_QF_3: Winner R16_3 (idx 18) vs Winner R16_4 (idx 19)
    updateGameTeams(26, getWinnerOfMatch(18), getWinnerOfMatch(19));
    // KO_QF_4: Winner R16_7 (idx 22) vs Winner R16_8 (idx 23)
    updateGameTeams(27, getWinnerOfMatch(22), getWinnerOfMatch(23));

    // 4. Propagate SF (indexes 28 and 29)
    // KO_SF_1 (idx 28): Winner QF_1 (idx 24) vs Winner QF_2 (idx 25)
    updateGameTeams(28, getWinnerOfMatch(24), getWinnerOfMatch(25));
    // KO_SF_2 (idx 29): Winner QF_3 (idx 26) vs Winner QF_4 (idx 27)
    updateGameTeams(29, getWinnerOfMatch(26), getWinnerOfMatch(27));

    // 5. Propagate Final & Third Place Playoff
    const fIdx = nextKO.findIndex((m) => m.id === "KO_F");
    const tpIdx = nextKO.findIndex((m) => m.id === "KO_TP");

    if (fIdx !== -1) updateGameTeams(fIdx, getWinnerOfMatch(28), getWinnerOfMatch(29));
    if (tpIdx !== -1) updateGameTeams(tpIdx, getLoserOfMatch(28), getLoserOfMatch(29));

    return nextKO;
  };

  // Load from URL share link if present, or initial loading from localStorage
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const pCode = params.get("p") || params.get("share");

    if (pCode) {
      const decoded = decodeBracketState(pCode);
      if (decoded) {
        // Restore group placement orders
        setGroupOrders(decoded.groupOrders);

        // Restore selected third teams
        const t3 = decoded.selectedThirds || [];
        setSelectedThirds(t3);

        // First propagate with empty scores to populate correct home/away teams
        const basePropagated = propagateTree(decoded.groupOrders, knockoutMatches, t3);

        // Restore knockout stats
        const restoredKnockouts = basePropagated.map((match) => {
          const matched = decoded.knockoutMatches[match.id];
          if (matched) {
            let winId = matched.winnerId;
            if (winId === "HOME") {
              winId = match.homeTeam?.id || null;
            } else if (winId === "AWAY") {
              winId = match.awayTeam?.id || null;
            }
            return {
              ...match,
              scoreHome: matched.scoreHome,
              scoreAway: matched.scoreAway,
              penaltiesHome: matched.penaltiesHome,
              penaltiesAway: matched.penaltiesAway,
              winnerId: winId,
            };
          }
          return match;
        });

        // Reconnect and propagate trees
        const propagated = propagateTree(decoded.groupOrders, restoredKnockouts, t3);
        setKnockoutMatches(propagated);
        setLoadedFromShare(true);
        setActiveTab("KNOCKOUTS");
      }
    } else {
      // Prioritize active state autosave restore
      const savedActive = localStorage.getItem("wc_predictor_active_state");
      if (savedActive) {
        try {
          const decoded = JSON.parse(savedActive);
          if (decoded && decoded.groupOrders) {
            setGroupOrders(decoded.groupOrders);
            const t3 = decoded.selectedThirds || [];
            setSelectedThirds(t3);

            // First propagate with empty scores to populate correct home/away teams
            const basePropagated = propagateTree(decoded.groupOrders, knockoutMatches, t3);

            const restoredKnockouts = basePropagated.map((match) => {
              const matched = decoded.knockoutMatches?.[match.id];
              if (matched) {
                let winId = matched.winnerId;
                if (winId === "HOME") {
                  winId = match.homeTeam?.id || null;
                } else if (winId === "AWAY") {
                  winId = match.awayTeam?.id || null;
                }
                return {
                  ...match,
                  scoreHome: matched.scoreHome,
                  scoreAway: matched.scoreAway,
                  penaltiesHome: matched.penaltiesHome,
                  penaltiesAway: matched.penaltiesAway,
                  winnerId: winId,
                };
              }
              return match;
            });

            const propagated = propagateTree(decoded.groupOrders, restoredKnockouts, t3);
            setKnockoutMatches(propagated);
          }
        } catch (e) {
          console.error("Failed to parse active state autosave:", e);
        }
      }
    }

    hasLoadedRef.current = true;
  }, []);

  // Autosave active state on modification
  useEffect(() => {
    if (!hasLoadedRef.current) return;

    const activeState = {
      groupOrders,
      selectedThirds,
      knockoutMatches: knockoutMatches.reduce((acc, m) => {
        acc[m.id] = {
          scoreHome: m.scoreHome,
          scoreAway: m.scoreAway,
          penaltiesHome: m.penaltiesHome ?? undefined,
          penaltiesAway: m.penaltiesAway ?? undefined,
          winnerId: m.winnerId,
        };
        return acc;
      }, {} as any),
    };
    localStorage.setItem("wc_predictor_active_state", JSON.stringify(activeState));
  }, [groupOrders, selectedThirds, knockoutMatches]);

  // Handler: group order rank changes
  const handleGroupOrderChange = (groupId: string, newOrder: string[]) => {
    const nextOrders = {
      ...groupOrders,
      [groupId]: newOrder,
    };
    setGroupOrders(nextOrders);
    
    // Auto propagate changes downstream to knockouts
    const nextKO = propagateTree(nextOrders, knockoutMatches);
    setKnockoutMatches(nextKO);
    setPunditResponse(null); // Reset current analysis commentary
  };

  // Handler: Group simulation of rank based on strength (Technical power ratings)
  const handleAutoSimulateGroup = (groupId: string) => {
    const nextOrders = { ...groupOrders };

    GROUPS.forEach((g) => {
      if (groupId === "ALL" || g.id === groupId) {
        // High to low sort by Rating with a small random variation factor
        const sorted = [...g.teams]
          .map((t) => ({ team: t, score: t.rating + (Math.random() * 20 - 10) }))
          .sort((a, b) => b.score - a.score)
          .map((item) => item.team.id);
        nextOrders[g.id] = sorted;
      }
    });

    setGroupOrders(nextOrders);
    const nextKO = propagateTree(nextOrders, knockoutMatches);
    setKnockoutMatches(nextKO);
    setPunditResponse(null);
  };

  // Handler: Reset group ranks to unselected slots
  const handleResetGroup = (groupId: string) => {
    const nextOrders = { ...groupOrders };

    GROUPS.forEach((g) => {
      if (groupId === "ALL" || g.id === groupId) {
        nextOrders[g.id] = [null, null, null, null];
      }
    });

    setGroupOrders(nextOrders);

    let nextThirds = [...selectedThirds];
    if (groupId === "ALL") {
      nextThirds = [];
      setSelectedThirds([]);
    }

    const nextKO = propagateTree(nextOrders, knockoutMatches, nextThirds);
    setKnockoutMatches(nextKO);
    setPunditResponse(null);
    setLoadedFromShare(false);
  };

  // Handler: Toggle single third placed team manual selection
  const handleToggleThirdTeam = (teamId: string) => {
    let nextThirds = [...selectedThirds];
    if (nextThirds.includes(teamId)) {
      nextThirds = nextThirds.filter((id) => id !== teamId);
    } else {
      if (nextThirds.length >= 8) {
        return; // exactly 8 maximum limit
      }
      nextThirds.push(teamId);
    }
    setSelectedThirds(nextThirds);

    const nextKO = propagateTree(groupOrders, knockoutMatches, nextThirds);
    setKnockoutMatches(nextKO);
    setPunditResponse(null);
  };

  // Handler: Clear custom selections (defaults back to auto top 8)
  const handleResetThirds = () => {
    setSelectedThirds([]);
    const nextKO = propagateTree(groupOrders, knockoutMatches, []);
    setKnockoutMatches(nextKO);
    setPunditResponse(null);
  };

  // Handler: Auto-fill custom choices with mathematically best actual top 8
  const handleAutoPickThirds = () => {
    const autoIds = getAutoThirdPlacedTeamIds(groupOrders);
    setSelectedThirds(autoIds);
    const nextKO = propagateTree(groupOrders, knockoutMatches, autoIds);
    setKnockoutMatches(nextKO);
    setPunditResponse(null);
  };

  // Handler: knockout matches result scores modification
  const handleKnockoutMatchUpdate = (
    matchId: string,
    scoreHome: number | null,
    scoreAway: number | null,
    winnerId: string | null,
    penaltiesHome?: number | null,
    penaltiesAway?: number | null
  ) => {
    const updated = knockoutMatches.map((m) => {
      if (m.id === matchId) {
        return {
          ...m,
          scoreHome,
          scoreAway,
          winnerId,
          penaltiesHome: penaltiesHome ?? null,
          penaltiesAway: penaltiesAway ?? null,
        };
      }
      return m;
    });

    const propagated = propagateTree(groupOrders, updated);
    setKnockoutMatches(propagated);
    setPunditResponse(null); // reset analysis
  };

  // Handler: Auto-Sim tree from group predictions
  const handleAutoSimulateKnockouts = () => {
    let tempKO = JSON.parse(JSON.stringify(knockoutMatches)) as Match[];
    tempKO = propagateTree(groupOrders, tempKO);

    // Simulate sequentially of stages R16 -> QF -> SF -> Finals to correctly cascade winners
    const processSimulationRound = (startIdx: number, endIdx: number) => {
      for (let i = startIdx; i <= endIdx; i++) {
        const m = tempKO[i];
        if (m.homeTeam && m.awayTeam) {
          const sim = simulateMatch(m.homeTeam, m.awayTeam, true);
          m.scoreHome = sim.scoreHome;
          m.scoreAway = sim.scoreAway;
          m.winnerId = sim.winnerId ?? null;
          m.penaltiesHome = sim.penaltiesHome ?? null;
          m.penaltiesAway = sim.penaltiesAway ?? null;
          // Refresh pairings downstream after each single output
          tempKO = propagateTree(groupOrders, tempKO);
        }
      }
    };

    // R16
    processSimulationRound(0, 7);
    // QF
    processSimulationRound(8, 11);
    // SF
    processSimulationRound(12, 13);
    // Third place & Final
    const fIdx = tempKO.findIndex((m) => m.id === "KO_F");
    const tpIdx = tempKO.findIndex((m) => m.id === "KO_TP");
    if (tpIdx !== -1) processSimulationRound(tpIdx, tpIdx);
    if (fIdx !== -1) processSimulationRound(fIdx, fIdx);

    setKnockoutMatches(tempKO);
    setPunditResponse(null);
  };

  // Handler: Reset knockout matches
  const handleResetKnockouts = () => {
    const resetKO = knockoutMatches.map((m) => ({
      ...m,
      scoreHome: null,
      scoreAway: null,
      winnerId: null,
      penaltiesHome: null,
      penaltiesAway: null,
    }));
    const propagated = propagateTree(groupOrders, resetKO);
    setKnockoutMatches(propagated);
    setPunditResponse(null);
  };

  // Handler: Reset everything to default and clean state to play again from start
  const handlePlayAgain = () => {
    // 1. Reset groupOrders to empty slots
    const defaultOrders: { [groupId: string]: (string | null)[] } = {};
    GROUPS.forEach((g) => {
      defaultOrders[g.id] = [null, null, null, null];
    });
    setGroupOrders(defaultOrders);

    // 2. Clear selected thirds
    setSelectedThirds([]);

    // 3. Reset knockout matches
    const initialKO = knockoutMatches.map((m) => ({
      ...m,
      homeTeam: null,
      awayTeam: null,
      scoreHome: null,
      scoreAway: null,
      winnerId: null,
      penaltiesHome: null,
      penaltiesAway: null,
    }));
    
    const defaultKO = propagateTree(defaultOrders, initialKO, []);
    setKnockoutMatches(defaultKO);

    // 4. Force active tab to GROUPS
    setActiveTab("GROUPS");

    // 5. Reset pundit report
    setPunditResponse(null);

    // 6. Delete autosave
    localStorage.removeItem("wc_predictor_active_state");
    
    // Clean query parameter if URL loaded from share, so they are not reloading it
    if (window.history && window.history.pushState) {
      const newurl = window.location.protocol + "//" + window.location.host + window.location.pathname;
      window.history.pushState({ path: newurl }, '', newurl);
      setLoadedFromShare(false);
    }

    // Close modern confirm overlay
    setShowResetConfirm(false);
  };

  const handlePlayAgainWithConfirm = () => {
    setShowResetConfirm(true);
  };

  // Trigger server-side Pundit API
  const handleGenerateAIReport = async (punditId: PunditId) => {
    setLoadingPundit(true);
    setPunditError(null);

    // Structure inputs safely
    const groupData: { [groupId: string]: any } = {};
    GROUPS.forEach((g) => {
      const order = groupOrders[g.id] || g.teams.map((t) => t.id);
      const standings = calculateStandings(g, order);
      groupData[g.id] = standings.map((s, index) => ({
        rank: index + 1,
        teamId: s.team.id,
        teamName: s.team.name,
        pts: s.points,
        gd: s.goalDifference,
      }));
    });

    const bracketData = knockoutMatches.map((m) => ({
      matchId: m.id,
      home: m.homeTeam?.name || "Pending",
      away: m.awayTeam?.name || "Pending",
      scoreHome: m.scoreHome,
      scoreAway: m.scoreAway,
      winnerName: m.winnerId
        ? m.winnerId === m.homeTeam?.id
          ? m.homeTeam?.name
          : m.awayTeam?.name
        : "Pending",
    }));

    try {
      const res = await fetch("/api/pundit-commentary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          punditId,
          groupStandings: groupData,
          bracketResults: bracketData,
        }),
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || "Failed to contact Pundit Server.");
      }

      const out = await res.json();
      setPunditResponse(out);
    } catch (e: any) {
      console.error(e);
      setPunditError(e.message || "An unexpected error occurred contacting the AI.");
    } finally {
      setLoadingPundit(false);
    }
  };

  // Open Share model and encode url
  const handleTriggerShare = () => {
    const encoded = encodeBracketState({
      groupOrders,
      selectedThirds,
      knockoutMatches: knockoutMatches.reduce((acc, m) => {
        acc[m.id] = {
          scoreHome: m.scoreHome,
          scoreAway: m.scoreAway,
          penaltiesHome: m.penaltiesHome ?? undefined,
          penaltiesAway: m.penaltiesAway ?? undefined,
          winnerId: m.winnerId,
        };
        return acc;
      }, {} as any),
    });

    const targetUrl = `${window.location.origin}${window.location.pathname}?p=${encoded}`;
    setShareUrl(targetUrl);
    setIsShareModalOpen(true);
  };

  // Copy share url to clipboard
  const handleCopyClipboard = () => {
    try {
      if (navigator.clipboard) {
        navigator.clipboard.writeText(shareUrl);
        setCopiedNotification(true);
        setTimeout(() => setCopiedNotification(false), 3000);
      } else {
        throw new Error("No navigator clipboard access");
      }
    } catch (e) {
      const inputEl = document.getElementById("share-url-input") as HTMLInputElement;
      if (inputEl) {
        inputEl.select();
        document.execCommand("copy");
        setCopiedNotification(true);
        setTimeout(() => setCopiedNotification(false), 3000);
      }
    }
  };

  return (
    <div className="min-h-screen pb-16 flex flex-col justify-between bg-[#0b0f19] text-slate-105">
      {/* Upper Navigation Header */}
      <header className="sticky top-0 z-40 bg-slate-950/80 border-b border-slate-900 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="text-3xl animate-pulse" role="img" aria-label="trophy bg pb-0">
              ⚽
            </span>
            <div>
              <h1 className="text-base font-black tracking-tight uppercase font-sans bg-gradient-to-r from-amber-400 via-yellow-350 to-emerald-400 bg-clip-text text-transparent flex items-center gap-2">
                World Cup 2026 Prediction Simulator
              </h1>
              <p className="text-[10px] uppercase font-mono tracking-widest text-slate-500">
                Play & Predict Bracket Standings
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePlayAgainWithConfirm}
              title="Reset all predictions to start fresh"
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-slate-400 hover:text-slate-200 bg-slate-900 hover:bg-slate-850 rounded-lg active:scale-95 transition-all border border-slate-800 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Play Again</span>
            </button>
            <button
              id="top-share-btn"
              onClick={handleTriggerShare}
              className="flex items-center gap-2 px-4 py-2 text-xs font-bold text-slate-950 bg-gradient-to-r from-amber-450 to-yellow-400 hover:brightness-110 rounded-lg active:scale-95 transition-all shadow-md shadow-amber-500/10 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              Share Bracket
            </button>
          </div>
        </div>
      </header>

      {/* Main Container body spacer */}
      <main className="max-w-7xl mx-auto px-4 pt-6 flex-grow w-full space-y-6">
        {/* URL Load Banner message */}
        {loadedFromShare && (
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center justify-between text-xs text-emerald-350">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4.5 h-4.5 text-emerald-455 shrink-0" />
              <span>
                <strong>Shared Bracket Loaded!</strong> Demonstrating shared predictions. You can customize them or reset.
              </span>
            </div>
            <button
              onClick={() => setLoadedFromShare(false)}
              className="p-1 hover:bg-slate-800 rounded transition-all cursor-pointer"
            >
              <X className="w-4 h-4 text-slate-400" />
            </button>
          </div>
        )}        {/* 🏆 Champion Celebration Banner */}
        {champions && (
          <div className="p-6 bg-gradient-to-r from-amber-500/15 via-slate-900/50 to-emerald-500/15 border border-amber-500/35 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-6 shadow-2xl relative overflow-hidden backdrop-blur-md animate-fadeIn">
            {/* Ambient Background Glows */}
            <div className="absolute -left-12 -top-12 w-48 h-48 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -right-12 -bottom-12 w-48 h-48 bg-emerald-500/15 rounded-full blur-3xl pointer-events-none" />

            <div className="flex flex-col sm:flex-row items-center gap-4 relative z-10 w-full md:w-auto text-center sm:text-left">
              <div className="w-14 h-14 rounded-full bg-gradient-to-tr from-amber-500 to-yellow-400 flex items-center justify-center shadow-lg shadow-amber-500/30 shrink-0 text-3xl animate-bounce">
                🏆
              </div>
              <div className="flex flex-col items-center sm:items-start">
                <h2 className="text-xs font-bold tracking-widest text-amber-400 uppercase font-mono">
                  🏆Predicted 2026 Champion
                </h2>
                <div className="flex flex-col sm:flex-row items-center gap-2.5 mt-1">
                  <span className="w-9 h-6 flex items-center shrink-0 overflow-hidden rounded bg-slate-950/40 border border-slate-700/50 shadow-md transform hover:scale-105 transition-transform" role="img" aria-label={champions.name}>
                    <img
                      src={getTeamFlagUrl(champions.id)}
                      alt={champions.name}
                      className="object-cover w-full h-full"
                      referrerPolicy="no-referrer"
                    />
                  </span>
                  <span className="font-black text-white tracking-wide text-lg uppercase">
                    {champions.name}
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-1 leading-snug">
                  Your predicted winner of the 2026 World Cup!
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0 w-full md:w-auto relative z-10 sm:justify-end">
              <button
                onClick={handleTriggerShare}
                className="w-full sm:w-auto flex items-center justify-center gap-2.5 px-6 py-3.5 text-xs font-black tracking-wider uppercase text-slate-950 bg-gradient-to-r from-amber-400 to-yellow-450 hover:from-amber-350 hover:to-yellow-400 active:scale-95 transition-all shadow-lg shadow-amber-500/20 rounded-xl cursor-pointer"
              >
                <Share2 className="w-4 h-4 text-slate-950 stroke-[2.5]" />
                Share Your Result
              </button>
              <button
                onClick={handlePlayAgainWithConfirm}
                className="w-full sm:w-auto flex items-center justify-center gap-2.5 px-6 py-3.5 text-xs font-black tracking-wider uppercase text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-750 border border-slate-700/80 rounded-xl active:scale-95 transition-all cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 text-slate-400 stroke-[2.5]" />
                Play Again
              </button>
            </div>
          </div>
        )}

        {/* Tab Selection controller */}
        <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-900 max-w-full overflow-x-auto gap-0.5">
          <button
            onClick={() => setActiveTab("GROUPS")}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-xs font-bold transition-all whitespace-nowrap min-w-[130px] cursor-pointer ${
              activeTab === "GROUPS"
                ? "bg-[#131a2c] text-amber-400 border border-slate-800 shadow-inner"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <ListTodo className="w-4 h-4" />
            Group Positions
          </button>
          <button
            onClick={() => setActiveTab("KNOCKOUTS")}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-xs font-bold transition-all whitespace-nowrap min-w-[130px] cursor-pointer ${
              activeTab === "KNOCKOUTS"
                ? "bg-[#131a2c] text-amber-400 border border-slate-800 shadow-inner"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <GitBranch className="w-4 h-4" />
            Knockout Bracket
          </button>
        </div>

        {/* Tab View Container */}
        <div className="w-full">
          {activeTab === "GROUPS" && (
            <GroupStage
              groups={GROUPS}
              groupOrders={groupOrders}
              selectedThirds={selectedThirds}
              isGroupsCompletable={isGroupsCompletable}
              onToggleThirdTeam={handleToggleThirdTeam}
              onResetThirds={handleResetThirds}
              onAutoPickThirds={handleAutoPickThirds}
              onGroupOrderChange={handleGroupOrderChange}
              onResetGroup={handleResetGroup}
              onNavigateTab={setActiveTab}
            />
          )}

          {activeTab === "KNOCKOUTS" && (
            <KnockoutStage
              matches={knockoutMatches}
              onKnockoutMatchUpdate={handleKnockoutMatchUpdate}
              onResetKnockouts={handleResetKnockouts}
              isGroupsCompletable={isGroupsCompletable}
              onShare={handleTriggerShare}
              onPlayAgain={handlePlayAgainWithConfirm}
            />
          )}
        </div>
      </main>

      {/* Share Dialog Modal overlay */}
      {isShareModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
          <div
            id="share-modal-body"
            className="w-full max-w-lg bg-slate-900 border border-slate-800 p-6 rounded-2xl relative space-y-6 shadow-2xl"
          >
            <button
              onClick={() => setIsShareModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded transition-all cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="space-y-1 border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Share2 className="w-4.5 h-4.5 text-amber-400 animate-pulse" />
                Share World Cup predictions
              </h3>
            </div>

            <div className="space-y-2">
              <div className="flex gap-2 bg-slate-950 p-2 border border-slate-850 rounded-xl items-center">
                <input
                  id="share-url-input"
                  type="text"
                  readOnly
                  value={shareUrl}
                  className="bg-transparent text-xs text-amber-300 font-mono flex-grow focus:outline-none overflow-x-auto truncate select-all px-2 border-0"
                />
                <button
                  onClick={handleCopyClipboard}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 hover:text-white active:bg-slate-755 text-xs text-slate-205 font-bold rounded-lg transition-all border border-slate-800 cursor-pointer"
                >
                  <Clipboard className="w-3.5 h-3.5" />
                  Copy URL
                </button>
              </div>
              {copiedNotification && (
                <p className="text-[10px] text-emerald-400 font-extrabold animate-pulse">
                  ✓ Share link Copied to clipboard! Send it to your friends.
                </p>
              )}
            </div>

            <div className="space-y-2 border-t border-slate-800/40 pt-4">
              <div className="flex flex-wrap gap-2 pt-1 font-bold text-xs">
                <a
                  href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(
                    `Check out my custom World Cup predictions ! Winner predicted: ${
                      champions ? champions.name : "Unpredicted Champion"
                    }. Play yours here:`
                  )}&url=${encodeURIComponent(shareUrl)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 bg-sky-955/20 text-sky-400 hover:bg-sky-900/15 border border-sky-900/50 rounded-lg flex items-center gap-1.5 cursor-pointer hover:border-sky-750"
                >
                  Post to X/Twitter
                </a>
                <a
                  href={`https://api.whatsapp.com/send?text=${encodeURIComponent(
                    `Check out my World Cup predicted standings and knockout final champion! Here is my simulated board: ${shareUrl}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 bg-emerald-955/25 text-emerald-450 hover:bg-emerald-900/15 border border-emerald-900/50 rounded-lg flex items-center gap-1.5 cursor-pointer hover:border-emerald-750"
                >
                  WhatsApp
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ⚠️ Play Again Confirm Custom Modal Overlay (Bypasses iframe prompt blocking) */}
      {showResetConfirm && (
        <div
          id="reset-confirm-overlay"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md animate-fadeIn"
          onClick={() => setShowResetConfirm(false)}
        >
          <div
            id="reset-confirm-modal"
            className="w-full max-w-md bg-slate-900 border border-slate-800 p-6 rounded-2xl relative space-y-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setShowResetConfirm(false)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-rose-450 hover:bg-slate-800 rounded transition-all cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="space-y-2">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <RotateCcw className="w-5 h-5 text-amber-400 animate-spin-slow" />
                Reset Predictions & Play Again?
              </h3>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setShowResetConfirm(false)}
                className="flex-1 py-3 text-xs font-black tracking-wider uppercase text-slate-300 hover:text-white bg-slate-850 hover:bg-slate-800 border border-slate-800 rounded-xl active:scale-95 transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handlePlayAgain}
                className="flex-1 py-3 text-xs font-black tracking-wider uppercase text-slate-950 bg-gradient-to-r from-amber-400 to-yellow-450 hover:brightness-110 active:scale-95 transition-all shadow-md shadow-amber-500/20 rounded-xl cursor-pointer"
              >
                Yes, Reset Everything
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
