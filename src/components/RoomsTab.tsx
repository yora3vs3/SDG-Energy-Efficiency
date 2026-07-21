/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Room, Appliance } from "../types";
import { Plus, Trash2, Edit2, Check, X, ShieldAlert, Zap, Layers, Sparkles, AlertCircle } from "lucide-react";
import { TEMPLATE_APPLIANCES } from "../data/initialData";
import { motion, AnimatePresence } from "motion/react";

interface RoomsTabProps {
  rooms: Room[];
  setRooms: (r: Room[]) => void;
  addSecurityLog: (action: string, status: "secure" | "info" | "warning", snippet?: string) => void;
}

export default function RoomsTab({ rooms, setRooms, addSecurityLog }: RoomsTabProps) {
  const [activeRoomId, setActiveRoomId] = useState<string>(rooms[0]?.id || "");
  const [newRoomName, setNewRoomName] = useState("");
  const [isAddingRoom, setIsAddingRoom] = useState(false);

  // Appliance forms state
  const [editingAppId, setEditingAppId] = useState<string | null>(null);
  const [appForm, setAppForm] = useState<Partial<Appliance>>({
    name: "",
    wattage: 100,
    hoursPerDay: 4,
    quantity: 1,
    isEnergyStar: false
  });

  // Selected preset index
  const [selectedPresetIndex, setSelectedPresetIndex] = useState<number>(-1);

  const activeRoom = rooms.find(r => r.id === activeRoomId) || rooms[0];

  const handleAddRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoomName.trim()) return;
    const newRoom: Room = {
      id: "r_" + Date.now(),
      name: newRoomName.trim(),
      appliances: []
    };
    setRooms([...rooms, newRoom]);
    setActiveRoomId(newRoom.id);
    setNewRoomName("");
    setIsAddingRoom(false);
    addSecurityLog(`Added new room profile: "${newRoom.name}"`, "secure");
  };

  const handleDeleteRoom = (roomId: string) => {
    if (rooms.length <= 1) {
      alert("You need to keep at least one room for load estimations.");
      return;
    }
    const targetRoom = rooms.find(r => r.id === roomId);
    const updated = rooms.filter(r => r.id !== roomId);
    setRooms(updated);
    if (activeRoomId === roomId) {
      setActiveRoomId(updated[0].id);
    }
    addSecurityLog(`Removed room profile: "${targetRoom?.name}"`, "warning");
  };

  const handleAddAppliance = (preset?: typeof TEMPLATE_APPLIANCES[0]) => {
    if (!activeRoom) return;

    let newApp: Appliance;
    if (preset) {
      newApp = {
        id: "a_" + Date.now(),
        name: preset.name,
        wattage: preset.wattage,
        hoursPerDay: preset.hoursPerDay,
        quantity: 1,
        isEnergyStar: preset.isEnergyStar
      };
    } else {
      if (!appForm.name?.trim()) return;
      newApp = {
        id: "a_" + Date.now(),
        name: appForm.name.trim(),
        wattage: Number(appForm.wattage || 0),
        hoursPerDay: Number(appForm.hoursPerDay || 0),
        quantity: Number(appForm.quantity || 1),
        isEnergyStar: !!appForm.isEnergyStar
      };
    }

    const updatedRooms = rooms.map(r => {
      if (r.id === activeRoom.id) {
        return {
          ...r,
          appliances: [...r.appliances, newApp]
        };
      }
      return r;
    });

    setRooms(updatedRooms);
    // Reset form
    setAppForm({ name: "", wattage: 100, hoursPerDay: 4, quantity: 1, isEnergyStar: false });
    setSelectedPresetIndex(-1);
    addSecurityLog(`Registered appliance "${newApp.name}" inside ${activeRoom.name}`, "secure", JSON.stringify(newApp));
  };

  const handlePresetSelect = (index: number) => {
    setSelectedPresetIndex(index);
    const preset = TEMPLATE_APPLIANCES[index];
    setAppForm({
      name: preset.name,
      wattage: preset.wattage,
      hoursPerDay: preset.hoursPerDay,
      quantity: 1,
      isEnergyStar: preset.isEnergyStar
    });
  };

  const handleDeleteAppliance = (appId: string) => {
    if (!activeRoom) return;
    const targetApp = activeRoom.appliances.find(a => a.id === appId);
    const updatedRooms = rooms.map(r => {
      if (r.id === activeRoom.id) {
        return {
          ...r,
          appliances: r.appliances.filter(a => a.id !== appId)
        };
      }
      return r;
    });
    setRooms(updatedRooms);
    addSecurityLog(`Deregistered appliance "${targetApp?.name}" from ${activeRoom.name}`, "warning");
  };

  const startEditAppliance = (app: Appliance) => {
    setEditingAppId(app.id);
    setAppForm(app);
  };

  const handleSaveEdit = (appId: string) => {
    if (!activeRoom) return;
    const updatedRooms = rooms.map(r => {
      if (r.id === activeRoom.id) {
        return {
          ...r,
          appliances: r.appliances.map(a => {
            if (a.id === appId) {
              return {
                ...a,
                name: appForm.name || a.name,
                wattage: Number(appForm.wattage),
                hoursPerDay: Number(appForm.hoursPerDay),
                quantity: Number(appForm.quantity),
                isEnergyStar: !!appForm.isEnergyStar
              };
            }
            return a;
          })
        };
      }
      return r;
    });
    setRooms(updatedRooms);
    setEditingAppId(null);
    setAppForm({ name: "", wattage: 100, hoursPerDay: 4, quantity: 1, isEnergyStar: false });
    addSecurityLog(`Modified appliance specifications in ${activeRoom.name}`, "secure");
  };

  // Summary figures for active room
  const activeRoomWatts = activeRoom?.appliances.reduce((sum, a) => sum + (a.wattage * a.hoursPerDay * a.quantity), 0) || 0;
  const activeRoomDailyKwh = activeRoomWatts / 1000;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6" id="rooms-tab-container">
      {/* Room Side rail selection */}
      <div className="space-y-4" id="rooms-side-rail">
        <div className="flex justify-between items-center bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wider">Room Profiles</h4>
          <button 
            onClick={() => setIsAddingRoom(!isAddingRoom)}
            className="p-1.5 bg-emerald-50 hover:bg-emerald-100 rounded-lg text-emerald-600 transition-colors"
            title="Create Room Zone"
            id="create-room-btn"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        {isAddingRoom && (
          <motion.form 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            onSubmit={handleAddRoom}
            className="p-4 bg-white border border-emerald-100 rounded-xl space-y-3 shadow-sm"
          >
            <input 
              type="text"
              placeholder="Room Name (e.g. Office, Kids Room)"
              value={newRoomName}
              onChange={(e) => setNewRoomName(e.target.value)}
              className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              autoFocus
            />
            <div className="flex space-x-2">
              <button 
                type="submit"
                className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg py-1.5 text-xs font-bold transition-colors"
              >
                Add Room
              </button>
              <button 
                type="button" 
                onClick={() => setIsAddingRoom(false)}
                className="px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-500 rounded-lg text-xs transition-colors"
              >
                Cancel
              </button>
            </div>
          </motion.form>
        )}

        <div className="space-y-2">
          {rooms.map(room => {
            const roomWatts = room.appliances.reduce((sum, a) => sum + (a.wattage * a.hoursPerDay * a.quantity), 0);
            const isSelected = room.id === activeRoomId;
            return (
              <div 
                key={room.id}
                className={`w-full group p-4 rounded-xl border flex justify-between items-center transition-all cursor-pointer ${
                  isSelected 
                    ? "bg-slate-900 text-white border-slate-950 shadow-xs" 
                    : "bg-white text-slate-700 border-slate-200 hover:border-slate-300 shadow-xs"
                }`}
                onClick={() => {
                  setActiveRoomId(room.id);
                  setEditingAppId(null);
                }}
              >
                <div className="flex items-center space-x-3">
                  <Layers className={`h-4 w-4 ${isSelected ? "text-emerald-400" : "text-slate-400"}`} />
                  <div>
                    <span className="text-sm font-semibold block">{room.name}</span>
                    <span className={`text-[10px] ${isSelected ? "text-slate-400" : "text-slate-500"} font-mono`}>
                      {(roomWatts / 1000).toFixed(2)} kWh/day
                    </span>
                  </div>
                </div>
                {rooms.length > 1 && (
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteRoom(room.id);
                    }}
                    className={`p-1 rounded-md opacity-0 group-hover:opacity-100 transition-opacity ${
                      isSelected ? "hover:bg-slate-800 text-slate-400 hover:text-red-400" : "hover:bg-slate-50 text-slate-400 hover:text-red-500"
                    }`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Room Appliances & Add Panel */}
      {activeRoom ? (
        <div className="lg:col-span-3 space-y-6" id="room-appliances-workspace">
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-6">
            {/* Active Room Title Banner */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pb-4 border-b border-slate-200">
              <div>
                <h3 className="text-xl font-bold text-slate-800">{activeRoom.name} Roster</h3>
                <p className="text-xs text-slate-500 mt-1">Isolate specific appliance loads. Power used: <span className="font-mono text-emerald-600 font-semibold">{activeRoomDailyKwh.toFixed(2)} kWh/day</span>.</p>
              </div>
              <div className="mt-3 sm:mt-0 px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-lg text-xs font-mono font-medium">
                {activeRoom.appliances.length} Appliances Configured
              </div>
            </div>

            {/* Appliances List */}
            {activeRoom.appliances.length === 0 ? (
              <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                <AlertCircle className="h-8 w-8 text-slate-400 mx-auto mb-2" />
                <h4 className="text-sm font-semibold text-slate-600">No appliances registered in this room.</h4>
                <p className="text-xs text-slate-400 mt-1">Use the quick presets below or the form to register custom appliances.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      <th className="pb-3">Appliance Name</th>
                      <th className="pb-3">Wattage</th>
                      <th className="pb-3 text-center">Daily Hours</th>
                      <th className="pb-3 text-center">Qty</th>
                      <th className="pb-3 text-center">Energy Star</th>
                      <th className="pb-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeRoom.appliances.map(app => {
                      const isEditing = editingAppId === app.id;
                      return (
                        <tr key={app.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                          <td className="py-3.5 pr-2">
                            {isEditing ? (
                              <input 
                                type="text"
                                value={appForm.name}
                                onChange={(e) => setAppForm({ ...appForm, name: e.target.value })}
                                className="px-2 py-1 text-xs border border-slate-200 rounded-md w-full focus:outline-none focus:ring-1 focus:ring-emerald-500"
                              />
                            ) : (
                              <div className="flex items-center space-x-2">
                                <span className="text-sm font-semibold text-slate-700">{app.name}</span>
                                {app.isEnergyStar && (
                                  <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-100 uppercase tracking-widest">★ Star</span>
                                )}
                              </div>
                            )}
                          </td>
                          <td className="py-3.5">
                            {isEditing ? (
                              <div className="flex items-center space-x-1">
                                <input 
                                  type="number"
                                  value={appForm.wattage}
                                  onChange={(e) => setAppForm({ ...appForm, wattage: Number(e.target.value) })}
                                  className="px-2 py-1 text-xs border border-slate-200 rounded-md w-20 focus:outline-none"
                                />
                                <span className="text-[10px] text-slate-400 font-mono">W</span>
                              </div>
                            ) : (
                              <span className="text-sm text-slate-600 font-mono">{app.wattage}W</span>
                            )}
                          </td>
                          <td className="py-3.5 text-center">
                            {isEditing ? (
                              <div className="inline-flex items-center space-x-1 justify-center">
                                <input 
                                  type="number"
                                  step="0.1"
                                  value={appForm.hoursPerDay}
                                  onChange={(e) => setAppForm({ ...appForm, hoursPerDay: Number(e.target.value) })}
                                  className="px-2 py-1 text-xs border border-slate-200 rounded-md w-14 text-center focus:outline-none"
                                />
                                <span className="text-[10px] text-slate-400">h</span>
                              </div>
                            ) : (
                              <span className="text-sm text-slate-600 font-mono">{app.hoursPerDay} hrs</span>
                            )}
                          </td>
                          <td className="py-3.5 text-center">
                            {isEditing ? (
                              <input 
                                type="number"
                                value={appForm.quantity}
                                onChange={(e) => setAppForm({ ...appForm, quantity: Number(e.target.value) })}
                                className="px-2 py-1 text-xs border border-slate-200 rounded-md w-12 text-center focus:outline-none"
                              />
                            ) : (
                              <span className="text-sm text-slate-600 font-mono">x{app.quantity}</span>
                            )}
                          </td>
                          <td className="py-3.5 text-center">
                            {isEditing ? (
                              <input 
                                type="checkbox"
                                checked={appForm.isEnergyStar}
                                onChange={(e) => setAppForm({ ...appForm, isEnergyStar: e.target.checked })}
                                className="rounded text-emerald-600 focus:ring-emerald-500"
                              />
                            ) : (
                              <span className="text-sm text-slate-400">{app.isEnergyStar ? "Yes" : "No"}</span>
                            )}
                          </td>
                          <td className="py-3.5 text-right space-x-2">
                            {isEditing ? (
                              <div className="inline-flex space-x-1">
                                <button 
                                  onClick={() => handleSaveEdit(app.id)}
                                  className="p-1 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 rounded-lg transition-colors"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                </button>
                                <button 
                                  onClick={() => setEditingAppId(null)}
                                  className="p-1 bg-slate-50 text-slate-400 hover:bg-slate-100 rounded-lg transition-colors"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            ) : (
                              <div className="inline-flex space-x-1">
                                <button 
                                  onClick={() => startEditAppliance(app)}
                                  className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-slate-50 rounded-lg transition-all"
                                  title="Edit Specifications"
                                >
                                  <Edit2 className="h-3.5 w-3.5" />
                                </button>
                                <button 
                                  onClick={() => handleDeleteAppliance(app.id)}
                                  className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-slate-50 rounded-lg transition-all"
                                  title="Deregister"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* New Custom Appliance Entry Form */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wider">Register Custom Appliance</h4>
            
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
              <div className="md:col-span-2">
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Device Name</label>
                <input 
                  type="text" 
                  placeholder="e.g. Incandescent Lamp, Space Heater"
                  value={appForm.name}
                  onChange={(e) => setAppForm({ ...appForm, name: e.target.value })}
                  className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Wattage (W)</label>
                <input 
                  type="number" 
                  min={1}
                  value={appForm.wattage || ""}
                  onChange={(e) => setAppForm({ ...appForm, wattage: Number(e.target.value) })}
                  className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Hours / Day</label>
                <input 
                  type="number" 
                  min={0.1} 
                  max={24} 
                  step={0.1}
                  value={appForm.hoursPerDay || ""}
                  onChange={(e) => setAppForm({ ...appForm, hoursPerDay: Number(e.target.value) })}
                  className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Quantity</label>
                <input 
                  type="number" 
                  min={1}
                  value={appForm.quantity || ""}
                  onChange={(e) => setAppForm({ ...appForm, quantity: Number(e.target.value) })}
                  className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pt-2 gap-4">
              <label className="inline-flex items-center space-x-2 text-xs text-slate-600 select-none cursor-pointer">
                <input 
                  type="checkbox"
                  checked={appForm.isEnergyStar || false}
                  onChange={(e) => setAppForm({ ...appForm, isEnergyStar: e.target.checked })}
                  className="rounded text-emerald-600 focus:ring-emerald-500"
                />
                <span className="font-medium">Device is Energy Star certified (high-efficiency rating)</span>
              </label>

              <button
                type="button"
                onClick={() => handleAddAppliance()}
                disabled={!appForm.name?.trim()}
                className="w-full sm:w-auto px-5 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 font-semibold text-xs transition-colors flex items-center justify-center space-x-2 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed"
                id="submit-appliance-btn"
              >
                <Plus className="h-4 w-4" />
                <span>Register Appliance</span>
              </button>
            </div>
          </div>

          {/* Quick Insert Preset Grid */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center space-x-2">
              <Sparkles className="h-4 w-4 text-emerald-600" />
              <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wider">Quick Appliance Presets</h4>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Don't know your exact wattages? Instantly register standard residential devices using these pre-calibrated baseline templates.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              {TEMPLATE_APPLIANCES.map((preset, index) => (
                <button
                  key={index}
                  onClick={() => handleAddAppliance(preset)}
                  className="p-3 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-200 rounded-xl border border-slate-200 text-left transition-all space-y-1 group"
                >
                  <span className="text-xs font-semibold text-slate-700 group-hover:text-emerald-800 block truncate">{preset.name}</span>
                  <div className="flex justify-between items-center text-[10px] text-slate-500">
                    <span className="font-mono">{preset.wattage}W</span>
                    <span className="px-1 py-0.5 bg-white text-slate-400 rounded-md scale-90 group-hover:bg-emerald-100 group-hover:text-emerald-700 transition-all font-bold">+ Add</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="lg:col-span-3 text-center py-20 bg-white rounded-xl border border-slate-200 shadow-xs flex flex-col items-center justify-center">
          <Layers className="h-10 w-10 text-slate-300 animate-pulse mb-3" />
          <h3 className="text-lg font-bold text-slate-600">Please select or configure a room zone.</h3>
        </div>
      )}
    </div>
  );
}
