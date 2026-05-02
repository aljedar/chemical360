"use client"

import * as React from "react"
import { 
  Dna, 
  Settings, 
  Wrench, 
  Cpu, 
  FlaskConical, 
  Truck 
} from "lucide-react"
import { motion } from "framer-motion"

export type ItemFamily = 'MAT' | 'MAP' | 'PSI' | 'CON' | 'SRV' | 'EQP'

const families = [
  { 
    id: 'MAT', 
    label: 'Material', 
    icon: Dna, 
    color: 'from-emerald-500 to-emerald-700',
    description: 'Raw materials, filler metals, and fasteners.'
  },
  { 
    id: 'MAP', 
    label: 'Manufactured Product', 
    icon: Settings, 
    color: 'from-indigo-500 to-indigo-700',
    description: 'Internal and commercial engineering products.'
  },
  { 
    id: 'PSI', 
    label: 'Purchased Standard Item', 
    icon: Cpu, 
    color: 'from-amber-500 to-amber-700',
    description: 'Mechanical, electrical, and pneumatic components.'
  },
  { 
    id: 'CON', 
    label: 'Consumable', 
    icon: FlaskConical, 
    color: 'from-rose-500 to-rose-700',
    description: 'Welding, chemicals, and workshop supplies.'
  },
  { 
    id: 'SRV', 
    label: 'Service', 
    icon: Wrench, 
    color: 'from-sky-500 to-sky-700',
    description: 'Internal activities and purchasable services.'
  },
  { 
    id: 'EQP', 
    label: 'Equipment', 
    icon: Truck, 
    color: 'from-slate-600 to-slate-800',
    description: 'Machinery, vehicles, and facility assets.'
  }
]

interface FamilySelectionHubProps {
  onSelect: (family: ItemFamily) => void
  activeFamily?: ItemFamily
}

export function FamilySelectionHub({ onSelect, activeFamily }: FamilySelectionHubProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
      {families.map((f) => {
        const Icon = f.icon
        const isActive = activeFamily === f.id
        
        return (
          <motion.div
            key={f.id}
            whileHover={{ y: -5, scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onSelect(f.id as ItemFamily)}
            className={`cursor-pointer group relative overflow-hidden rounded-3xl border-2 transition-all duration-300 ${
              isActive 
                ? 'border-[#17686F] shadow-xl shadow-[#17686F]/10 bg-white' 
                : 'border-slate-100 hover:border-slate-200 bg-white shadow-sm'
            }`}
          >
            {/* BACKGROUND ACCENT */}
            <div className={`absolute top-0 right-0 h-24 w-24 -mr-8 -mt-8 rounded-full bg-gradient-to-br ${f.color} opacity-[0.03] group-hover:opacity-[0.08] transition-opacity`} />
            
            <div className="p-6 flex flex-col h-full">
              <div className={`h-12 w-12 rounded-2xl flex items-center justify-center transition-all duration-300 ${
                isActive 
                  ? 'bg-[#17686F] text-white shadow-lg shadow-[#17686F]/30' 
                  : `bg-slate-50 text-slate-400 group-hover:bg-gradient-to-br ${f.color} group-hover:text-white group-hover:shadow-lg`
              }`}>
                <Icon className="h-6 w-6" />
              </div>
              
              <div className="mt-4">
                <h3 className={`text-sm font-black uppercase tracking-widest transition-colors ${
                    isActive ? 'text-[#1D3534]' : 'text-slate-600 group-hover:text-[#17686F]'
                }`}>
                  {f.label}
                </h3>
                <p className="mt-1 text-[10px] font-bold text-slate-400 leading-relaxed line-clamp-2">
                  {f.description}
                </p>
              </div>

              {isActive && (
                <div className="mt-4 h-1 w-12 bg-[#17686F] rounded-full" />
              )}
            </div>
          </motion.div>
        )
      })}
    </div>
  )
}
