import React, { useMemo, useState } from "react";
import { Check, Plus, Users } from "lucide-react";
import { IMPACT_ACTIONS } from "../lib/airEngine";
import { CommunityPledge, ImpactActionId, UserProfile } from "../types/airnest";

interface CommunityTabProps {
  profile: UserProfile;
  selectedActions: ImpactActionId[];
  onToggleAction: (id: ImpactActionId) => void;
  pledges: CommunityPledge[];
  onAddPledge: (pledge: CommunityPledge) => void;
}

const COMMUNITY_IDEAS = [
  {
    id: "carpool-circle",
    title: "Carpool circle",
    impact: "Cuts morning gate & commute tailpipe load by 50–70% per shared car",
    how: "Group 3–4 neighbors heading toward the same metro hub or school drop-off into a rotating WhatsApp carpool.",
  },
  {
    id: "no-burn-drive",
    title: "No-burn winter drive for the block",
    impact: "Removes nighttime leaf & guard-fire benzene/PM2.5 blankets",
    how: "Provide night security staff with electric kettles, wool blankets, or radiant heaters and set up a leaf-compost corner.",
  },
  {
    id: "school-mask-drive",
    title: "School mask drive",
    impact: "Protects developing lungs across 30+ classrooms during inversion weeks",
    how: "Pool bulk kid-sized N95/KF94 packs for bus staff and students who arrive without masks on high-AQI mornings.",
  },
];

export const CommunityTab: React.FC<CommunityTabProps> = ({
  profile,
  selectedActions,
  onToggleAction,
  pledges,
  onAddPledge,
}) => {
  const [neighborName, setNeighborName] = useState("");
  const [blockArea, setBlockArea] = useState(profile.city || "Block A");
  const [neighborActions, setNeighborActions] = useState<ImpactActionId[]>([
    "no_biomass_burn",
    "carpool_metro",
  ]);

  const ownCo2PerDay = useMemo(() => {
    return Number(
      IMPACT_ACTIONS.filter((a) => selectedActions.includes(a.id))
        .reduce((sum, a) => sum + a.co2AvoidedKgPerDay, 0)
        .toFixed(1)
    );
  }, [selectedActions]);

  // Combine user's live household commitment + session neighbor pledges
  const totalPledges =
    (selectedActions.length > 0 ? 1 : 0) + pledges.length;

  const totalCo2AvoidedKgPerDay = useMemo(() => {
    const neighborTotal = pledges.reduce(
      (sum, p) => sum + p.co2AvoidedKgPerDay,
      0
    );
    return Number((ownCo2PerDay + neighborTotal).toFixed(1));
  }, [ownCo2PerDay, pledges]);

  const totalActionsCount =
    selectedActions.length +
    pledges.reduce((sum, p) => sum + p.actions.length, 0);

  const toggleNeighborAction = (id: ImpactActionId) => {
    setNeighborActions((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleAddNeighborPledge = (e: React.FormEvent) => {
    e.preventDefault();
    if (!neighborName.trim() || neighborActions.length === 0) return;

    const co2 = Number(
      IMPACT_ACTIONS.filter((a) => neighborActions.includes(a.id))
        .reduce((sum, a) => sum + a.co2AvoidedKgPerDay, 0)
        .toFixed(1)
    );

    onAddPledge({
      id: `p-${Date.now()}`,
      neighborName: neighborName.trim(),
      blockArea: blockArea.trim() || profile.city || "Neighborhood",
      actions: neighborActions,
      co2AvoidedKgPerDay: co2,
      createdAt: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    });

    setNeighborName("");
  };

  return (
    <div className="space-y-6">
      {/* Shared Session Counters */}
      <section className="mini-surface rounded-3xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              Neighborhood Clean-Air Scale
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Individual choices from the Impact simulator roll up into session-wide neighborhood totals.
            </p>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Session total · {profile.city}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="mini-inset rounded-2xl p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Active pledges (this session)
            </p>
            <p className="text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
              {totalPledges}
            </p>
          </div>
          <div className="mini-inset rounded-2xl p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Emissions avoided / day
            </p>
            <p className="text-3xl font-bold font-mono tabular-nums text-sky-700 dark:text-sky-300 mt-1">
              {totalCo2AvoidedKgPerDay} <span className="text-sm font-normal">kg CO₂</span>
            </p>
          </div>
          <div className="mini-inset rounded-2xl p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Committed actions
            </p>
            <p className="text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
              {totalActionsCount}
            </p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Your Household Pledge (synced with Impact Simulator) */}
        <section className="lg:col-span-6 mini-surface rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Your Household Pledge
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Synced directly with your Impact Simulator selections ({ownCo2PerDay} kg CO₂/day).
              </p>
            </div>
          </div>

          <div className="space-y-2">
            {IMPACT_ACTIONS.map((action) => {
              const active = selectedActions.includes(action.id);
              return (
                <button
                  key={action.id}
                  type="button"
                  onClick={() => onToggleAction(action.id)}
                  className={`w-full min-h-[48px] px-4 py-3 rounded-xl text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                    active
                      ? "bg-sky-600/10 dark:bg-sky-400/12 border border-sky-500/45"
                      : "mini-inset hover:bg-sky-500/5"
                  }`}
                >
                  <span className="flex items-center gap-3 text-sm font-medium text-slate-900 dark:text-slate-100">
                    <span
                      className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${
                        active
                          ? "bg-sky-600 dark:bg-sky-400 text-white dark:text-slate-950"
                          : "border border-slate-400/60 dark:border-slate-600"
                      }`}
                    >
                      {active && <Check className="w-3.5 h-3.5" />}
                    </span>
                    {action.shortLabel}
                  </span>
                  <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                    {action.co2AvoidedKgPerDay > 0
                      ? `${action.co2AvoidedKgPerDay} kg CO₂/d`
                      : "Exposure cut"}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Log a Neighbor / Block Pledge for this session */}
        <section className="lg:col-span-6 mini-surface rounded-3xl p-6 space-y-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Record a Neighbor or Apartment Pledge
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Track pledges gathered during your apartment or street drive this session.
            </p>
          </div>

          <form onSubmit={handleAddNeighborPledge} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={neighborName}
                onChange={(e) => setNeighborName(e.target.value)}
                placeholder="Household or neighbor name"
                aria-label="Household or neighbor name"
                className="min-h-[44px] px-3.5 rounded-xl mini-inset text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              />
              <input
                type="text"
                value={blockArea}
                onChange={(e) => setBlockArea(e.target.value)}
                placeholder="Block / lane"
                aria-label="Block or lane"
                className="min-h-[44px] px-3.5 rounded-xl mini-inset text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {IMPACT_ACTIONS.map((a) => {
                const picked = neighborActions.includes(a.id);
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => toggleNeighborAction(a.id)}
                    className={`min-h-[36px] px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      picked
                        ? "bg-sky-600 text-white dark:bg-sky-500 dark:text-slate-950"
                        : "mini-inset text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    {a.shortLabel}
                  </button>
                );
              })}
            </div>

            <button
              type="submit"
              disabled={!neighborName.trim() || neighborActions.length === 0}
              className="w-full min-h-[44px] rounded-xl bg-sky-600 hover:bg-sky-700 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-medium text-sm inline-flex items-center justify-center gap-2 disabled:opacity-45 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Add Pledge to Session Total
            </button>
          </form>

          {pledges.length > 0 && (
            <div className="pt-3 border-t border-slate-200/70 dark:border-slate-700/50 space-y-2 max-h-48 overflow-y-auto">
              {pledges.map((p) => (
                <div
                  key={p.id}
                  className="mini-inset rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <p className="font-medium text-slate-900 dark:text-slate-100">
                      {p.neighborName} · {p.blockArea}
                    </p>
                    <p className="text-slate-500 dark:text-slate-400">
                      {p.actions.length} actions · {p.createdAt}
                    </p>
                  </div>
                  <span className="font-mono tabular-nums font-medium text-sky-700 dark:text-sky-300 shrink-0">
                    {p.co2AvoidedKgPerDay} kg/d
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Neighborhood Drive Ideas */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-sky-600 dark:text-sky-400" aria-hidden="true" />
          <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Neighborhood Action Drives
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {COMMUNITY_IDEAS.map((idea) => (
            <article
              key={idea.id}
              className="mini-surface rounded-2xl p-5 flex flex-col justify-between gap-3"
            >
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {idea.title}
                </h3>
                <p className="text-xs font-medium text-sky-700 dark:text-sky-300 mt-1.5">
                  {idea.impact}
                </p>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed pt-3 border-t border-slate-200/70 dark:border-slate-700/50">
                {idea.how}
              </p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
