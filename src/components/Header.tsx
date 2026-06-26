import { useState, useRef, useEffect } from "react";
import { Leaf, RotateCcw, Sun, Moon, User } from "lucide-react";
import { useAppContext } from "../context/AppContext";
import { useTheme } from "../context/ThemeContext";
import { useAuth } from "../context/AuthContext";

export default function Header() {
  const { screen, setScreen, handleReset } = useAppContext();
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();
  
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header
      id="app_header"
      className="sticky top-0 z-40 bg-[#070d10]/80 backdrop-blur-md border-b border-[#121f24] px-6 py-4 flex items-center justify-between"
    >
      <button 
        onClick={async () => {
          await logout();
          handleReset();
        }}
        className="flex items-center gap-2.5 text-left hover:opacity-80 transition-opacity"
      >
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 p-[2px] shadow-lg shadow-emerald-500/10 flex items-center justify-center">
          <div className="w-full h-full bg-[#070d10] rounded-[10px] flex items-center justify-center">
            <Leaf className="w-5 h-5 text-emerald-400 fill-emerald-500/10" />
          </div>
        </div>
        <div>
          <span className="font-display font-semibold text-lg tracking-tight text-white block">
            Carbon<span className="text-emerald-400">Ledger</span>
          </span>
          <span className="text-[10px] font-mono tracking-wider uppercase text-emerald-500/60 block">
            Phase 1 • Carbon Banker Interview
          </span>
        </div>
      </button>

      <div className="flex items-center gap-4">
        <button
          onClick={toggleTheme}
          className="p-2 rounded-full bg-[#0d1c21] border border-[#1b343d] text-[#96aeb5] hover:text-white hover:bg-[#122830] transition no-invert"
          title="Toggle Light/Dark Mode"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
        
        <div className="relative" ref={dropdownRef}>
          <div 
            onClick={() => {
              if (!user) {
                if (screen === "landing" || screen === "auth") {
                  setScreen("auth");
                } else {
                  setShowDropdown(!showDropdown);
                }
              }
            }}
            className={`flex items-center justify-center w-8 h-8 rounded-full bg-[#1b343d] border border-[#2a454f] overflow-hidden ${!user ? "cursor-pointer hover:bg-[#2a454f] transition" : ""}`}
          >
            {user?.photoURL ? (
              <img src={user.photoURL} alt="Profile" className="w-full h-full object-cover" />
            ) : (!user && screen !== "landing" && screen !== "auth") ? (
              <span className="text-[#96aeb5] font-medium text-sm">D</span>
            ) : (
              <User className="w-4 h-4 text-[#96aeb5]" />
            )}
          </div>
          
          {showDropdown && !user && screen !== "landing" && screen !== "auth" && (
            <div className="absolute top-full right-0 mt-2 w-32 bg-[#0d1c21] border border-[#1b343d] rounded-lg shadow-xl py-2 z-50">
              <div className="px-3 py-1 text-sm text-[#e0e7e9] font-medium text-center">
                Demo User
              </div>
            </div>
          )}
        </div>

        {(screen === "reveal" || screen === "dashboard") && (
          <button
            id="reset_btn_header"
            onClick={handleReset}
            className="px-3.5 py-1.5 rounded-lg border border-[#1b343d] bg-[#0d1c21] hover:bg-[#122830] transition text-xs flex items-center gap-1.5 text-white"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Setup</span>
          </button>
        )}
      </div>
    </header>
  );
}
