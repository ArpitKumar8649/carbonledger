import React, { useState } from "react";
import { motion } from "motion/react";
import { MapPin, Users, ArrowRight } from "lucide-react";
import { UserCarbonProfile } from "../types";
import { useAppContext } from "../context/AppContext";

export default function TraditionalForm() {
  const { processOnboardingCompletion, isRevealing } = useAppContext();

  const [formData, setFormData] = useState<UserCarbonProfile>({
    city: "",
    householdSize: 2,
    transport: "Public Transit",
    homeEnergy: "Electricity & Gas combo",
    diet: "Balanced Flexitarian",
    shopping: "Monthly offline & online",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    processOnboardingCompletion(formData);
  };

  return (
    <motion.div
      key="traditional-mode-form"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 flex flex-col justify-between"
    >
      <div className="px-6 py-5 border-b border-[#122229]">
        <h3 className="font-display font-semibold text-white text-lg">
          Express Green Setup
        </h3>
        <p className="text-xs text-[#96aeb5]">
          Complete all questions manually to obtain calculations immediately.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-2 gap-6"
      >
        {/* Location */}
        <div className="space-y-2">
          <label className="text-xs font-mono text-emerald-400 uppercase tracking-wider block">
            1. Location (City, Country)
          </label>
          <div className="relative">
            <MapPin className="absolute left-3.5 top-3 w-4 h-4 text-[#5b7881]" />
            <input
              type="text"
              required
              value={formData.city}
              onChange={(e) =>
                setFormData({ ...formData, city: e.target.value })
              }
              placeholder="e.g. San Francisco, USA"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#213841] bg-[#0e1a1e] text-sm focus:border-emerald-500 outline-none"
            />
          </div>
        </div>

        {/* Household size */}
        <div className="space-y-2">
          <label className="text-xs font-mono text-emerald-400 uppercase tracking-wider block">
            2. Household Size (Co-living)
          </label>
          <div className="relative">
            <Users className="absolute left-3.5 top-3 w-4 h-4 text-[#5b7881]" />
            <input
              type="number"
              min="1"
              max="15"
              required
              value={formData.householdSize}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  householdSize: parseInt(e.target.value) || 1,
                })
              }
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#213841] bg-[#0e1a1e] text-sm focus:border-emerald-500 outline-none"
            />
          </div>
        </div>

        {/* Transport */}
        <div className="space-y-2">
          <label className="text-xs font-mono text-emerald-400 uppercase tracking-wider block">
            3. Transportation Habitat
          </label>
          <select
            value={formData.transport}
            onChange={(e) =>
              setFormData({ ...formData, transport: e.target.value })
            }
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#213841] bg-[#0e1a1e] text-sm focus:border-emerald-500 outline-none text-[#e0e7e9]"
          >
            <option value="I drive a Gas/Diesel car">
              🚘 Personal Petrol/Gas Car (Moderate km)
            </option>
            <option value="I drive an electric EV">
              ⚡ Modern Electric EV (Tesla/Electric Drive)
            </option>
            <option value="I walk and bike everywhere">
              🚲 Urban Active transit (Walking, Cyclist)
            </option>
            <option value="I take public train and bus commute">
              🚇 Collective Transit (Train, Subway, Bus)
            </option>
          </select>
        </div>

        {/* Home Energy */}
        <div className="space-y-2">
          <label className="text-xs font-mono text-emerald-400 uppercase tracking-wider block">
            4. Heating & Home Utility Source
          </label>
          <select
            value={formData.homeEnergy}
            onChange={(e) =>
              setFormData({ ...formData, homeEnergy: e.target.value })
            }
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#213841] bg-[#0e1a1e] text-sm focus:border-emerald-500 outline-none text-[#e0e7e9]"
          >
            <option value="Solar powered or green energy subscription">
              🌞 100% Home Solar / Renewable Power
            </option>
            <option value="Standard electric grid + heating combo">
              🔌 Combined Electrical Power (Fossil mix)
            </option>
            <option value="Coal energy and heavy natural gas usage">
              🔥 Fossil utility pipeline (Natural Gas/Coal)
            </option>
          </select>
        </div>

        {/* Diet habits */}
        <div className="space-y-2">
          <label className="text-xs font-mono text-emerald-400 uppercase tracking-wider block">
            5. Food & Diet Cycle
          </label>
          <select
            value={formData.diet}
            onChange={(e) =>
              setFormData({ ...formData, diet: e.target.value })
            }
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#213841] bg-[#0e1a1e] text-sm focus:border-emerald-500 outline-none text-[#e0e7e9]"
          >
            <option value="Strict vegan diets">
              🌱 Vegan (Zero animal protein)
            </option>
            <option value="Mostly Vegetarian">
              🥦 Vegetarian (Dairy/Egg only)
            </option>
            <option value="Balanced flexitarian meat once in a while">
              🥩 Balanced flexitarian (Rare beef or chicken)
            </option>
            <option value="Carnivore high meat diet">
              🍗 High meat diets (Daily red bovine/birds)
            </option>
          </select>
        </div>

        {/* Shopping */}
        <div className="space-y-2">
          <label className="text-xs font-mono text-emerald-400 uppercase tracking-wider block">
            6. Shopping Frequency
          </label>
          <select
            value={formData.shopping}
            onChange={(e) =>
              setFormData({ ...formData, shopping: e.target.value })
            }
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#213841] bg-[#0e1a1e] text-sm focus:border-emerald-500 outline-none text-[#e0e7e9]"
          >
            <option value="Rare minimals online orders">
              🛍️ Minimal shopper (Rarely buy new items)
            </option>
            <option value="Monthly standard delivery items">
              📦 Average consumer (Monthly packages)
            </option>
            <option value="Frequent weekly amazon or courier boxes">
              📦 Active delivery enthusiast (Weekly package deliveries)
            </option>
          </select>
        </div>

        <div className="md:col-span-2 pt-4">
          <button
            type="submit"
            disabled={isRevealing}
            className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed text-[#070d10] font-semibold py-3.5 px-6 rounded-xl flex items-center justify-center gap-2 transition shadow-lg shadow-emerald-500/10 cursor-pointer text-base"
          >
            <span>
              {isRevealing
                ? "Opening Account..."
                : "Open Account & Reveal Carbon Profile"}
            </span>
            {!isRevealing && <ArrowRight className="w-5 h-5" />}
          </button>
        </div>
      </form>

      <div className="p-4 bg-[#080f12]/30 border-t border-[#122229] text-center">
        <span className="text-xs text-[#527079]">
          Choosing Traditional Setup grants immediate average estimates.
        </span>
      </div>
    </motion.div>
  );
}
