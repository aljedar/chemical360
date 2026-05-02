/* eslint-disable @typescript-eslint/no-explicit-any */
"use client"

import * as React from "react"
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip, Cell, Pie, PieChart, Area, AreaChart, CartesianGrid, Legend } from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"

const THEME_COLORS = ["#17686F", "#008F72", "#1D3534", "#64748B", "#F1F5F9"]

function ChartHeader({ title }: { title: string }) {
  return (
    <CardHeader className="border-b border-slate-50 bg-[#F8F9FA]/30 pb-4 px-10">
      <CardTitle className="text-[10px] font-black uppercase tracking-[0.2em] text-[#17686F]/40">{title}</CardTitle>
    </CardHeader>
  )
}

export function EnquiryStatsChart({ data }: { data: any[] }) {
  const [isMounted, setIsMounted] = React.useState(false)
  React.useEffect(() => setIsMounted(true), [])

  if (!isMounted) return <div className="h-[300px] w-full bg-slate-50 animate-pulse rounded-[2.5rem]" />

  return (
    <Card className="rounded-[2.5rem] border-0 shadow-xl shadow-slate-200/20 h-full bg-white overflow-hidden flex flex-col group">
      <ChartHeader title="Strategic Enquiry Volume" />
      <CardContent className="p-10 flex-1">
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 20, right: 0, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#17686F" stopOpacity={1} />
                  <stop offset="100%" stopColor="#008F72" stopOpacity={0.8} />
                </linearGradient>
                <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur in="SourceAlpha" stdDeviation="3" />
                  <feOffset dx="2" dy="4" result="offsetblur" />
                  <feComponentTransfer>
                    <feFuncA type="linear" slope="0.2" />
                  </feComponentTransfer>
                  <feMerge>
                    <feMergeNode />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              <XAxis 
                dataKey="name" 
                axisLine={false} 
                tickLine={false} 
                fontSize={10} 
                fontWeight="black"
                tick={{ fill: '#64748B' }}
                dy={10}
              />
              <YAxis 
                axisLine={false} 
                tickLine={false} 
                fontSize={10} 
                fontWeight="black"
                tick={{ fill: '#64748B' }}
                dx={-10}
              />
              <Tooltip 
                cursor={{ fill: 'rgba(23,104,111,0.05)' }}
                contentStyle={{ borderRadius: '1.5rem', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)', fontWeight: 'bold' }}
              />
              <Bar 
                dataKey="count" 
                fill="url(#barGradient)" 
                radius={[8, 8, 8, 8]} 
                barSize={32}
                filter="url(#shadow)"
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  )
}

export function QuotationStatsChart({ data }: { data: any[] }) {
  const [isMounted, setIsMounted] = React.useState(false)
  React.useEffect(() => setIsMounted(true), [])

  if (!isMounted) return <div className="h-[300px] w-full bg-slate-50 animate-pulse rounded-[2.5rem]" />

  return (
    <Card className="rounded-[2.5rem] border-0 shadow-xl shadow-slate-200/20 h-full bg-white overflow-hidden flex flex-col">
      <ChartHeader title="Sales Conversion Metrics" />
      <CardContent className="p-10 flex-1 flex flex-col items-center justify-center">
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <defs>
                {THEME_COLORS.map((color, i) => (
                  <linearGradient key={`grad-${i}`} id={`pieGrad-${i}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={color} stopOpacity={1} />
                    <stop offset="100%" stopColor={color} stopOpacity={0.7} />
                  </linearGradient>
                ))}
              </defs>
              <Pie
                data={data}
                cx="50%"
                cy="45%"
                innerRadius={70}
                outerRadius={95}
                paddingAngle={8}
                dataKey="value"
                stroke="none"
              >
                {data.map((_, index) => (
                  <Cell 
                    key={`cell-${index}`} 
                    fill={`url(#pieGrad-${index % THEME_COLORS.length})`}
                    className="hover:opacity-80 transition-opacity cursor-pointer drop-shadow-xl"
                  />
                ))}
              </Pie>
              <Tooltip 
                contentStyle={{ borderRadius: '1rem', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
              />
              <Legend 
                verticalAlign="bottom" 
                height={36} 
                iconType="circle"
                formatter={(value) => <span className="text-[10px] font-black uppercase tracking-widest text-[#1D3534] ml-2">{value}</span>} 
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  )
}

export function RevenueStatsChart({ data }: { data: any[] }) {
  const [isMounted, setIsMounted] = React.useState(false)
  React.useEffect(() => setIsMounted(true), [])

  if (!isMounted) return <div className="h-[350px] w-full bg-slate-50 animate-pulse rounded-[2.5rem]" />

  return (
    <Card className="rounded-[2.5rem] border-0 shadow-xl shadow-slate-200/20 h-full bg-white overflow-hidden flex flex-col group">
      <ChartHeader title="Financial Performance Analysis" />
      <CardContent className="p-10 flex-1">
        <div className="h-[350px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 20, right: 10, left: 10, bottom: 0 }}>
              <defs>
                <linearGradient id="revenueArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#17686F" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#17686F" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#17686F" opacity={0.05} />
              <XAxis 
                dataKey="name" 
                axisLine={false} 
                tickLine={false} 
                fontSize={10} 
                fontWeight="black"
                tick={{ fill: '#64748B' }}
                dy={10}
              />
              <YAxis 
                axisLine={false} 
                tickLine={false} 
                fontSize={10} 
                fontWeight="black"
                tick={{ fill: '#64748B' }}
                tickFormatter={(value) => `${value >= 1000 ? (value / 1000).toFixed(0) + 'k' : value}`}
                dx={-10}
              />
              <Tooltip 
                contentStyle={{ borderRadius: '1.5rem', border: 'none', boxShadow: '0 25px 50px -12px rgb(0 0 0 / 0.25)', fontWeight: 'bold' }}
                formatter={(value: any) => [`AED ${(value || 0).toLocaleString()}`, "Revenue"]}
              />
              <Area 
                type="monotone" 
                dataKey="revenue" 
                stroke="#17686F" 
                strokeWidth={4}
                fillOpacity={1} 
                fill="url(#revenueArea)" 
                dot={{ r: 6, fill: '#fff', stroke: '#17686F', strokeWidth: 3 }}
                activeDot={{ r: 8, strokeWidth: 0, fill: '#17686F' }}
                className="drop-shadow-[0_10px_10px_rgba(23,104,111,0.2)]"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  )
}
